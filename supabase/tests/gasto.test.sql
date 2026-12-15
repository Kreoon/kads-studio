-- reservar_gasto y cerrar_gasto (masterplan/datos.md › Operaciones atómicas).
-- La concurrencia de dos reservas se prueba en scripts/db-concurrencia.sh (necesita dos sesiones).
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

\set u '''c0000000-0000-4000-8000-000000000001'''
\set otro '''d0000000-0000-4000-8000-000000000001'''
\set p '''c0000000-0000-4000-8000-000000000002'''
\set a '''c1000000-0000-4000-8000-000000000001'''
\set solo_guion '''c1000000-0000-4000-8000-000000000002'''
\set sin_si '''c1000000-0000-4000-8000-000000000003'''
\set escena '''c2000000-0000-4000-8000-000000000001'''

insert into auth.users (id, instance_id, aud, role, email)
select id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', id || '@example.com'
from unnest(array[:u, :otro]::uuid[]) as id;
insert into public.producto (id, usuario_id, nombre, precio, moneda, pais, oferta, fotos)
values (:p, :u, 'P', 1, 'COP', 'CO', 'O', array[:u || '/' || :p || '/1.jpg']);
insert into public.anuncio (id, usuario_id, producto_id, estilo, estado, costo_aprobado_microusd)
values (:a, :u, :p, 'ugc', 'generando', 1005),
       (:solo_guion, :u, :p, 'ugc', 'borrador', 500),
       (:sin_si, :u, :p, 'ugc', 'generando', 0);
insert into public.escena (id, usuario_id, anuncio_id, orden, prompt, texto_voz)
values (:escena, :u, :a, 1, 'p', 't');
insert into public.aprobacion (usuario_id, anuncio_id, motivo, costo_estimado_microusd,
  incremento_microusd, desglose, decision, decidida_en)
values (:u, :a, 'generacion_inicial', 1005, 1005, '{}', 'aprobada', now()),
       (:u, :solo_guion, 'guion', 500, 500, '{}', 'aprobada', now());

-- Las funciones solo las ejecuta la API y corren con los permisos de quien llama.
select is(
  (select count(*) from pg_proc where pronamespace = 'public'::regnamespace
     and proname in ('aprobar_guion', 'registrar_aprobacion', 'decidir_aprobacion', 'vencer_aprobacion',
       'reservar_gasto', 'cerrar_gasto', 'arrancar_o_encolar', 'tomar_siguiente_en_fila',
       'guardar_guion', 'publicar_version', 'borrar_producto')
     and not prosecdef
     and proconfig @> array['search_path=""']
     and has_function_privilege('service_role', oid, 'execute')
     and not has_function_privilege('authenticated', oid, 'execute')
     and not has_function_privilege('anon', oid, 'execute')),
  11::bigint, 'las 11 funciones: security invoker, search_path vacío y solo service_role');

set local role service_role;

create function pg_temp.reservar(p_anuncio uuid, p_clave text, p_monto bigint,
  p_proveedor text default 'apimart', p_concepto text default 'imagen',
  p_escena uuid default null, p_usuario uuid default 'c0000000-0000-4000-8000-000000000001')
returns text language sql as $$
  select public.reservar_gasto(p_usuario, p_anuncio, p_proveedor, p_concepto, 'modelo',
    p_clave, p_monto, p_escena) ->> 'resultado'
$$;

-- Rechazos
select is(pg_temp.reservar(:sin_si, 'x:1', 1), 'sin_aprobacion', 'sin ningún «sí» no se reserva');
select is(pg_temp.reservar(:a, 'x:2', 1, p_usuario => :otro), 'no_encontrado', 'anuncio de otra cuenta');
select is(pg_temp.reservar(:a, 'x:3', 0), 'datos_invalidos', 'monto en cero');
select is(pg_temp.reservar(:a, 'x:4', 1, 'otro'), 'datos_invalidos', 'proveedor desconocido');
select is(pg_temp.reservar(:solo_guion, 'x:5', 1, p_concepto => 'guion', p_proveedor => 'texto',
  p_escena => :escena), 'escena_no_encontrada', 'escena de otro anuncio');
select is(pg_temp.reservar(:a, 'x:6', 1, 'texto', 'guion'), 'estado_no_admite',
  'generando no admite un guion');
select is(pg_temp.reservar(:solo_guion, 'x:7', 1), 'estado_no_admite', 'borrador no admite imágenes');

-- Con solo el «sí» de guion: límite exacto, sin margen, y nada de APIMart
select is(pg_temp.reservar(:solo_guion, 'g:1', 501, 'texto', 'guion'), 'sobrecosto',
  'guion: un micro-dólar sobre lo aprobado se rechaza');
select is(pg_temp.reservar(:solo_guion, 'g:1', 500, 'texto', 'guion'), 'ok', 'guion: hasta lo aprobado');
reset role;
update public.anuncio set estado = 'generando' where id = :solo_guion;
set local role service_role;
select is(pg_temp.reservar(:solo_guion, 'g:2', 1), 'sin_aprobacion',
  'apimart exige un «sí» que no sea de guion');
select is(pg_temp.reservar(:solo_guion, 'g:3', 1, 'elevenlabs', 'voz'), 'sin_aprobacion',
  'elevenlabs exige un «sí» que no sea de guion');

-- Con «sí» de generación: aprobado 1005 + 100 (división entera) = 1105
select is(pg_temp.reservar(:a, 'a:1', 600, p_escena => :escena), 'ok', 'primera reserva');
select is(pg_temp.reservar(:a, 'a:2', 506), 'sobrecosto', 'pasar el 10 % se rechaza');
select is(pg_temp.reservar(:a, 'a:2', 505), 'ok', 'justo el 10 % se acepta');

-- La misma clave_paso devuelve la misma fila sin sumar gasto
select is(
  public.reservar_gasto(:u, :a, 'apimart', 'imagen', 'modelo', 'a:1', 600) -> 'gasto' ->> 'id',
  (select id::text from public.gasto where clave_paso = 'a:1'),
  'clave repetida: misma fila');
select is(pg_temp.reservar(:a, 'a:1', 600), 'ya_existia', 'clave repetida: resultado con nombre');
select results_eq(
  format('select count(*), sum(monto_reservado_microusd)::bigint from public.gasto where anuncio_id = %L', :a),
  $$values (2::bigint, 1105::bigint)$$, 'clave repetida: no suma gasto');
select is(pg_temp.reservar(:solo_guion, 'a:1', 1), 'clave_de_otro_anuncio',
  'la clave de otro anuncio no se entrega');

-- cerrar_gasto
create function pg_temp.cerrar(p_clave text, p_estado text, p_real bigint default null,
  p_usuario uuid default 'c0000000-0000-4000-8000-000000000001')
returns text language sql as $$
  select public.cerrar_gasto(p_usuario, (select id from public.gasto where clave_paso = p_clave),
    p_estado, p_real) ->> 'resultado'
$$;

select is(pg_temp.cerrar('a:1', 'confirmado', 100), 'estado_no_admite', 'sin enviar no se cierra');
update public.gasto set estado = 'enviado', enviado_en = now() where clave_paso in ('a:1', 'a:2');
select is(pg_temp.cerrar('a:1', 'confirmado', 100, :otro), 'no_encontrado', 'gasto de otra cuenta');
select is(pg_temp.cerrar('a:1', 'enviado'), 'datos_invalidos', 'solo confirmado, fallido o dudoso');
select is(pg_temp.cerrar('a:1', 'confirmado', 100), 'ok', 'confirmado con costo real');
select is(pg_temp.cerrar('a:2', 'dudoso'), 'ok', 'dudoso');
select is((select costo_real_microusd from public.anuncio where id = :a), 605::bigint,
  'costo real: 100 confirmado + 505 dudoso');
select is(pg_temp.cerrar('a:1', 'fallido', 0), 'ya_cerrado', 'repetir no cambia un confirmado');
select is(pg_temp.cerrar('a:2', 'dudoso'), 'ya_cerrado', 'repetir no cambia un dudoso');
select results_eq(
  $$select estado, monto_real_microusd from public.gasto where clave_paso = 'a:1'$$,
  $$values ('confirmado'::text, 100::bigint)$$, 'la fila confirmada sigue igual');
select is(pg_temp.cerrar('a:2', 'fallido'), 'ok', 'dudoso pasa a fallido');
select is((select costo_real_microusd from public.anuncio where id = :a), 100::bigint,
  'fallido sin costo cuenta 0');
select is(pg_temp.reservar(:a, 'a:3', 1006), 'sobrecosto', 'lo confirmado cuenta por su costo real');
select is(pg_temp.reservar(:a, 'a:3', 1005), 'ok', 'lo fallido libera su reserva');

-- Aprobación pendiente y papelera
insert into public.aprobacion (usuario_id, anuncio_id, motivo, costo_estimado_microusd,
  incremento_microusd, desglose)
values (:u, :a, 'sobrecosto', 2000, 995, '{}');
select is(pg_temp.reservar(:a, 'a:4', 1), 'aprobacion_pendiente', 'con una pendiente no se reserva');
select is(pg_temp.reservar(:a, 'a:1', 600), 'ya_existia', 'una clave ya reservada se sigue devolviendo');
update public.aprobacion set decision = 'reemplazada' where anuncio_id = :a and decision = 'pendiente';
update public.anuncio set borrado_en = now() where id = :a;
select is(pg_temp.reservar(:a, 'a:4', 1), 'en_papelera', 'en la papelera no se reserva');

reset role;
select * from finish();
rollback;
