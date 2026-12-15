-- Aislamiento entre las cuentas A y B (masterplan/seguridad.md › Pruebas de aislamiento).
-- Crea sus propios datos y los deshace con rollback: no depende de la semilla.
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- Datos de A (a...) y B (b...)
insert into auth.users (id, instance_id, aud, role, email)
select id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', correo
from (values
  ('a0000000-0000-4000-8000-000000000001'::uuid, 'aislamiento-a@example.com'),
  ('b0000000-0000-4000-8000-000000000001'::uuid, 'aislamiento-b@example.com')
) as u (id, correo);

do $$
declare
  x text;
  u uuid;
  p uuid;
  a uuid;
  e uuid;
  ap uuid;
begin
  foreach x in array array['a', 'b'] loop
    u := (x || '0000000-0000-4000-8000-000000000001')::uuid;
    p := (x || '0000000-0000-4000-8000-000000000002')::uuid;
    a := (x || '0000000-0000-4000-8000-000000000003')::uuid;
    e := (x || '0000000-0000-4000-8000-000000000004')::uuid;
    ap := (x || '0000000-0000-4000-8000-000000000005')::uuid;
    insert into public.producto (id, usuario_id, nombre, precio, moneda, pais, oferta, fotos)
    values (p, u, 'Producto ' || x, 10, 'COP', 'CO', 'Oferta', array[u || '/' || p || '/1.jpg']);
    insert into public.anuncio (id, usuario_id, producto_id, estilo) values (a, u, p, 'ugc');
    insert into public.escena (id, usuario_id, anuncio_id, orden, prompt, texto_voz)
    values (e, u, a, 1, 'prompt', 'texto');
    insert into public.version (usuario_id, anuncio_id, numero, gancho, duracion_s)
    values (u, a, 1, 'gancho', 30);
    insert into public.aprobacion (id, usuario_id, anuncio_id, motivo, costo_estimado_microusd,
      incremento_microusd, desglose, hook_token)
    values (ap, u, a, 'generacion_inicial', 1000, 1000, '{}', 'secreto-' || x);
    insert into public.gasto (usuario_id, anuncio_id, escena_id, aprobacion_id, proveedor,
      concepto, modelo, clave_paso, monto_reservado_microusd)
    values (u, a, e, ap, 'apimart', 'imagen', 'm', 'aislamiento-' || x, 10);
    insert into public.tarea_apimart (usuario_id, task_id, anuncio_id, escena_id, tipo, modelo,
      clave_paso, url_resultado)
    values (u, 'tarea-aislamiento-' || x, a, e, 'imagen', 'm', 'aislamiento-' || x,
      'https://example.com/x');
    insert into storage.objects (bucket_id, name)
    select b, u || '/aislamiento/1' from unnest(array['fotos', 'clips', 'audios', 'videos']) as b;
  end loop;
end $$;

-- 6. Toda tabla de public tiene RLS
select is(
  (select count(*) from pg_tables where schemaname = 'public' and not rowsecurity),
  0::bigint, 'toda tabla de public tiene RLS activo');
select bag_has(
  $$select tablename::text collate "default" from pg_tables where schemaname = 'public'$$,
  $$values ('producto'), ('anuncio'), ('escena'), ('version'), ('aprobacion'), ('gasto'), ('tarea_apimart')$$,
  'existen las 7 tablas');

-- 4. Nadie del navegador ejecuta funciones
select is(
  (select count(*) from pg_proc where pronamespace = 'public'::regnamespace
     and (has_function_privilege('anon', oid, 'execute')
       or has_function_privilege('authenticated', oid, 'execute'))),
  0::bigint, 'anon y authenticated no ejecutan ninguna función de public');

-- Buckets privados con tipo y tamaño
select results_eq(
  $$select id::text collate "default", public, file_size_limit from storage.buckets
    where id in ('fotos', 'clips', 'audios', 'videos') order by id$$,
  $$values ('audios', false, 20971520::bigint), ('clips', false, 52428800::bigint),
           ('fotos', false, 10485760::bigint), ('videos', false, 52428800::bigint)$$,
  'los 4 buckets son privados y tienen tamaño máximo');

select results_eq(
  $$select tablename::text collate "default" from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' order by 1$$,
  $$values ('anuncio'), ('escena')$$,
  'realtime publica solo anuncio y escena');

-- Cuenta B
set local role authenticated;
set local request.jwt.claims = '{"sub":"b0000000-0000-4000-8000-000000000001","role":"authenticated"}';

select is_empty(
  format('select 1 from public.%I where usuario_id = %L', t, 'a0000000-0000-4000-8000-000000000001'),
  'B ve 0 filas de A en ' || t)
from unnest(array['producto', 'anuncio', 'escena', 'version', 'aprobacion', 'gasto', 'tarea_apimart']) as t;

select isnt_empty(
  format('select 1 from public.%I', t), 'B ve sus filas en ' || t)
from unnest(array['producto', 'anuncio', 'escena', 'version', 'aprobacion', 'gasto', 'tarea_apimart']) as t;

select throws_ok(o.consulta, '42501', null, 'B no puede: ' || o.consulta)
from unnest(array['producto', 'anuncio', 'escena', 'version', 'aprobacion', 'gasto', 'tarea_apimart']) as t,
lateral (values
  (format('insert into public.%I default values', t)),
  (format('update public.%I set actualizado_en = now()', t)),
  (format('delete from public.%I', t))
) as o (consulta);

select is_empty(
  $$select 1 from storage.objects where name like 'a0000000-0000-4000-8000-000000000001/%'$$,
  'B no ve archivos de A');
select is(
  (select count(*) from storage.objects where name like 'b0000000-0000-4000-8000-000000000001/aislamiento/%'),
  4::bigint, 'B ve sus 4 archivos');
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('fotos', 'b0000000-0000-4000-8000-000000000001/x/2')$$,
  '42501', null, 'B no sube ni a su carpeta sin URL firmada');
select is_empty(
  $$update storage.objects set name = name || 'x' where name like '%/aislamiento/%' returning 1$$,
  'B no actualiza archivos');

-- Cuenta A sobre lo propio
set local request.jwt.claims = '{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated"}';

select throws_ok(o.consulta, '42501', null, 'A no puede sobre lo propio: ' || o.consulta)
from unnest(array['producto', 'anuncio', 'escena', 'version', 'aprobacion', 'gasto', 'tarea_apimart']) as t,
lateral (values
  (format('insert into public.%I default values', t)),
  (format('update public.%I set actualizado_en = now()', t)),
  (format('delete from public.%I', t))
) as o (consulta);

-- 3. Columnas secretas
select throws_ok('select hook_token from public.aprobacion', '42501', null, 'A no lee hook_token');
select throws_ok('select url_resultado from public.tarea_apimart', '42501', null, 'A no lee url_resultado');

-- Anónimo
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

select throws_ok(o.consulta, '42501', null, 'anon no puede: ' || o.consulta)
from unnest(array['producto', 'anuncio', 'escena', 'version', 'aprobacion', 'gasto', 'tarea_apimart']) as t,
lateral (values
  (format('select count(*) from public.%I', t)),
  (format('insert into public.%I default values', t)),
  (format('update public.%I set actualizado_en = now()', t)),
  (format('delete from public.%I', t))
) as o (consulta);

select is_empty($$select 1 from storage.objects$$, 'anon no ve archivos');

reset role;

-- 5. Llaves compuestas: una fila hija no cuelga de un padre ajeno
select throws_ok(
  $$insert into public.anuncio (usuario_id, producto_id, estilo) values
    ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002', 'ugc')$$,
  '23503', null, 'anuncio de B sobre producto de A');
select throws_ok(
  $$insert into public.escena (usuario_id, anuncio_id, orden, prompt, texto_voz) values
    ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003', 2, 'p', 't')$$,
  '23503', null, 'escena de B sobre anuncio de A');
select throws_ok(
  $$insert into public.version (usuario_id, anuncio_id, numero, gancho, duracion_s) values
    ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003', 2, 'g', 1)$$,
  '23503', null, 'versión de B sobre anuncio de A');
select throws_ok(
  $$insert into public.aprobacion (usuario_id, anuncio_id, motivo, costo_estimado_microusd,
      incremento_microusd, desglose, decision) values
    ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003', 'guion', 1, 1, '{}', 'aprobada')$$,
  '23503', null, 'aprobación de B sobre anuncio de A');
select throws_ok(
  format($$insert into public.gasto (usuario_id, anuncio_id, escena_id, aprobacion_id, proveedor,
      concepto, modelo, clave_paso, monto_reservado_microusd) values
    ('b0000000-0000-4000-8000-000000000001', %L, %L, %L, 'apimart', 'imagen', 'm', 'cruzada', 1)$$,
    x.anuncio, x.escena, x.aprobacion),
  '23503', null, 'gasto de B con ' || x.que || ' de A')
from (values
  ('anuncio', 'a0000000-0000-4000-8000-000000000003', null, 'b0000000-0000-4000-8000-000000000005'),
  ('escena', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000005'),
  ('aprobación', 'b0000000-0000-4000-8000-000000000003', null, 'a0000000-0000-4000-8000-000000000005')
) as x (que, anuncio, escena, aprobacion);
insert into public.gasto (usuario_id, anuncio_id, aprobacion_id, proveedor, concepto, modelo,
  clave_paso, monto_reservado_microusd)
values ('b0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000003',
  'b0000000-0000-4000-8000-000000000005', 'apimart', 'musica', 'm', 'aislamiento-b-musica', 1);
select throws_ok(
  $$insert into public.tarea_apimart (usuario_id, task_id, anuncio_id, tipo, modelo, clave_paso) values
    ('b0000000-0000-4000-8000-000000000001', 't-cruzada', 'a0000000-0000-4000-8000-000000000003',
     'musica', 'm', 'aislamiento-b-musica')$$,
  '23503', null, 'tarea de B sobre anuncio de A');

-- Restricciones de datos.md
select throws_ok(
  $$update public.producto set fotos = array['b0000000-0000-4000-8000-000000000001/x/1.jpg']
    where id = 'a0000000-0000-4000-8000-000000000002'$$,
  '23514', null, 'una foto fuera de la carpeta del producto se rechaza');
select throws_ok(
  $$update public.producto set fotos = '{}' where id = 'a0000000-0000-4000-8000-000000000002'$$,
  '23514', null, 'un producto vivo no queda sin fotos');
select throws_ok(
  $$insert into public.aprobacion (usuario_id, anuncio_id, motivo, costo_estimado_microusd,
      incremento_microusd, desglose) values
    ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003', 'sobrecosto', 1, 1, '{}')$$,
  '23505', null, 'una sola aprobación pendiente por anuncio');
update public.aprobacion set decision = 'rechazada', decidida_en = now()
where id = 'a0000000-0000-4000-8000-000000000005';
select throws_ok(
  $$update public.aprobacion set decision = 'aprobada' where id = 'a0000000-0000-4000-8000-000000000005'$$,
  'P0001', null, 'una aprobación decidida no cambia');
update public.producto set borrado_en = now() where id = 'a0000000-0000-4000-8000-000000000002';
select throws_ok(
  $$insert into public.anuncio (usuario_id, producto_id, estilo) values
    ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002', 'ugc')$$,
  'P0001', null, 'no se crea un anuncio sobre un producto borrado');

-- Permisos del sistema según la matriz
select ok(not has_table_privilege('service_role', 'public.' || t, 'delete'), 'sistema no borra ' || t)
from unnest(array['aprobacion', 'gasto']) as t;

-- Borrar la cuenta arrastra sus filas
select lives_ok(
  $$delete from auth.users where id = 'a0000000-0000-4000-8000-000000000001'$$,
  'borrar la cuenta A no falla');
select is_empty(
  format('select 1 from public.%I where usuario_id = %L', t, 'a0000000-0000-4000-8000-000000000001'),
  'sin filas de A en ' || t)
from unnest(array['producto', 'anuncio', 'escena', 'version', 'aprobacion', 'gasto', 'tarea_apimart']) as t;

select * from finish();
rollback;
