-- Aprobaciones, topes, fila, guion, versión y borrado de producto (datos.md › Operaciones atómicas).
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

\set u '''e0000000-0000-4000-8000-000000000001'''
\set otro '''f0000000-0000-4000-8000-000000000001'''
\set p '''e0000000-0000-4000-8000-000000000002'''
\set p2 '''e0000000-0000-4000-8000-000000000003'''
\set a '''e1000000-0000-4000-8000-000000000001'''
\set b '''e1000000-0000-4000-8000-000000000002'''
\set c '''e1000000-0000-4000-8000-000000000003'''
\set d '''e1000000-0000-4000-8000-000000000004'''

insert into auth.users (id, instance_id, aud, role, email)
select id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', id || '@example.com'
from unnest(array[:u, :otro]::uuid[]) as id;
insert into public.producto (id, usuario_id, nombre, precio, moneda, pais, oferta, fotos)
select id::uuid, :u, 'P', 1, 'COP', 'CO', 'O', array[:u || '/' || id || '/1.jpg']
from unnest(array[:p, :p2]) as id;
insert into public.anuncio (id, usuario_id, producto_id, estilo)
select id::uuid, :u, :p, 'ugc' from unnest(array[:a, :b, :c, :d]) as id;

-- Los topes suman todas las cuentas: se miden sobre lo que ya haya aprobado hoy y este mes.
select coalesce(sum(incremento_microusd) filter (
         where decidida_en >= date_trunc('day', now(), 'America/Bogota')), 0)::bigint as hoy,
       coalesce(sum(incremento_microusd), 0)::bigint as mes
from public.aprobacion
where decision = 'aprobada' and decidida_en >= date_trunc('month', now(), 'America/Bogota')
\gset

set local role service_role;

\set grande 1000000000000
create function pg_temp.guion(p_anuncio uuid, p_maximo bigint,
  p_diario bigint default 1000000000000, p_mensual bigint default 1000000000000)
returns text language sql as $$
  select public.aprobar_guion('e0000000-0000-4000-8000-000000000001', p_anuncio, p_maximo,
    '{}'::jsonb, p_diario, p_mensual) ->> 'resultado'
$$;
create function pg_temp.registrar(p_anuncio uuid, p_total bigint, p_motivo text default 'generacion_inicial')
returns text language sql as $$
  select public.registrar_aprobacion('e0000000-0000-4000-8000-000000000001', p_anuncio, p_motivo,
    p_total, '{}'::jsonb, 'token-' || p_anuncio) ->> 'resultado'
$$;
create function pg_temp.pendiente(p_anuncio uuid) returns uuid language sql as $$
  select id from public.aprobacion where anuncio_id = p_anuncio and decision = 'pendiente'
$$;
create function pg_temp.decidir(p_aprobacion uuid, p_decision text, p_mostrado bigint,
  p_diario bigint default 1000000000000, p_mensual bigint default 1000000000000,
  p_usuario uuid default 'e0000000-0000-4000-8000-000000000001')
returns text language sql as $$
  select public.decidir_aprobacion(p_usuario, p_aprobacion, p_decision, p_mostrado,
    p_diario, p_mensual) ->> 'resultado'
$$;
create function pg_temp.estado(p_anuncio uuid) returns text language sql as $$
  select estado from public.anuncio where id = p_anuncio
$$;
create function pg_temp.escenas(n int) returns jsonb language sql as $$
  select jsonb_agg(jsonb_build_object('prompt', 'p' || i, 'texto_voz', 't' || i))
  from generate_series(1, n) as i
$$;

-- aprobar_guion
select is(pg_temp.guion(:a, 500, p_diario => :hoy + 499), 'tope_diario', 'guion sobre el tope diario');
select is(pg_temp.guion(:a, 500, p_mensual => :mes + 499), 'tope_mensual', 'guion sobre el tope mensual');
select is(pg_temp.guion(:a, 500, p_diario => null), 'tope_sin_configurar', 'sin tope no hay «sí»');
select is(pg_temp.guion(:a, 500, p_diario => :hoy + 500, p_mensual => :mes + 500), 'ok',
  'guion justo en el tope');
select is(pg_temp.guion(:a, 500), 'ya_aprobada', 'el mismo toque devuelve la existente');
select is((select count(*) from public.aprobacion where anuncio_id = :a), 1::bigint,
  'una sola aprobación de guion');
select results_eq(
  format('select motivo, decision, incremento_microusd from public.aprobacion where anuncio_id = %L', :a),
  $$values ('guion'::text, 'aprobada'::text, 500::bigint)$$, 'queda aprobada en el acto');
select is((select costo_aprobado_microusd from public.anuncio where id = :a), 500::bigint,
  'fija el costo aprobado');

-- guardar_guion
select is(public.guardar_guion(:u, :a, pg_temp.escenas(7)) ->> 'resultado', 'guion_invalido', '7 escenas no');
select is(public.guardar_guion(:u, :a, pg_temp.escenas(11)) ->> 'resultado', 'guion_invalido', '11 escenas no');
select is(public.guardar_guion(:u, :a, '[1,2,3,4,5,6,7,8]') ->> 'resultado', 'guion_invalido', 'sin campos no');
select is(public.guardar_guion(:otro, :a, pg_temp.escenas(8)) ->> 'resultado', 'no_encontrado', 'de otra cuenta no');
select is(public.guardar_guion(:u, :a, pg_temp.escenas(10), 'modelo-x') ->> 'resultado', 'ok', 'guarda 10');
select is(public.guardar_guion(:u, :a, pg_temp.escenas(8), 'modelo-y') ->> 'resultado', 'ok', 'reemplaza por 8');
select results_eq(
  format('select count(*), min(orden), max(orden) from public.escena where anuncio_id = %L', :a),
  $$values (8::bigint, 1, 8)$$, 'quedan 8 escenas ordenadas');
select is(pg_temp.estado(:a), 'guion', 'el anuncio pasa a guion');

-- registrar_aprobacion
select is(pg_temp.registrar(:a, 3000), 'ok', 'registra la generación inicial');
select results_eq(
  format('select incremento_microusd, costo_estimado_microusd from public.aprobacion where id = %L', pg_temp.pendiente(:a)),
  $$values (2500::bigint, 3000::bigint)$$, 'incremento = total nuevo - aprobado');
select is(pg_temp.estado(:a), 'por_aprobar', 'queda por aprobar');
select is(pg_temp.registrar(:a, 2000), 'ok', 'recalcula');
select is((select count(*) from public.aprobacion where anuncio_id = :a and motivo = 'generacion_inicial'),
  1::bigint, 'actualiza la única pendiente');
select is((select incremento_microusd from public.aprobacion where id = pg_temp.pendiente(:a)),
  1500::bigint, 'incremento recalculado');

-- Segundo guion: reemplaza la pendiente
select is(pg_temp.guion(:a, 500), 'ok', 'pide otro guion');
select is((select decision from public.aprobacion where anuncio_id = :a and motivo = 'generacion_inicial'),
  'reemplazada', 'la pendiente queda reemplazada');
select is(pg_temp.estado(:a), 'guion', 'el anuncio vuelve a guion');
select is(pg_temp.registrar(:a, 3000), 'ok', 'cotiza de nuevo');

-- decidir_aprobacion
select id as ap from public.aprobacion where id = pg_temp.pendiente(:a) \gset
select incremento_microusd as inc from public.aprobacion where id = :'ap' \gset
select coalesce(sum(incremento_microusd), 0)::bigint as total from public.aprobacion
where decision = 'aprobada' and decidida_en >= date_trunc('day', now(), 'America/Bogota') \gset
select is(pg_temp.decidir(:'ap', 'aprobada', 3000, p_usuario => :otro), 'no_encontrada', 'de otra cuenta no');
select is(pg_temp.decidir(:'ap', 'quizas', 3000), 'datos_invalidos', 'decisión desconocida');
select is(pg_temp.decidir(:'ap', 'aprobada', 2999), 'costo_cambio', 'el total mostrado ya no es el vigente');
select is(pg_temp.decidir(:'ap', 'aprobada', 3000, p_diario => :total + :inc - 1), 'tope_diario',
  'el «sí» que pasa el tope diario se rechaza');
select is(pg_temp.decidir(:'ap', 'aprobada', 3000, p_mensual => 0), 'tope_mensual',
  'el «sí» que pasa el tope mensual se rechaza');
select is((select decision from public.aprobacion where id = :'ap'), 'pendiente', 'sigue pendiente');
select is(pg_temp.decidir(:'ap', 'aprobada', 3000, p_diario => :total + :inc), 'ok', 'sí');
select is(pg_temp.decidir(:'ap', 'aprobada', 3000), 'ya_decidida', 'segundo toque');
select is(pg_temp.decidir(:'ap', 'rechazada', 3000), 'ya_decidida', 'ni cambia a «no»');
select is((select costo_aprobado_microusd from public.anuncio where id = :a), 3000::bigint,
  'fija el costo aprobado nuevo');
select is(public.guardar_guion(:u, :a, pg_temp.escenas(8)) ->> 'resultado', 'estado_no_admite',
  'tras el «sí» de generación no se reemplazan las escenas');
select is(pg_temp.guion(:a, 500), 'estado_no_admite', 'ni se pide otro guion');

-- El tope cuenta lo de hoy en hora de Bogotá; lo de antes de medianoche solo cuenta en el mes.
reset role;
insert into public.aprobacion (usuario_id, anuncio_id, motivo, costo_estimado_microusd,
  incremento_microusd, desglose, decision, decidida_en)
values (:u, :d, 'guion', 700, 700, '{}', 'aprobada',
  date_trunc('day', now(), 'America/Bogota') - interval '1 second');
set local role service_role;
select is(pg_temp.guion(:b, 1, p_diario => :total + :inc + 1), 'ok', 'lo de ayer no cuenta hoy');

-- «no»
select is(pg_temp.registrar(:c, 100), 'estado_no_admite', 'borrador no se cotiza');
reset role;
update public.anuncio set estado = 'guion' where id = :c;
set local role service_role;
select is(pg_temp.registrar(:c, 100), 'ok', 'cotiza');
select is(pg_temp.decidir(pg_temp.pendiente(:c), 'rechazada', 100, p_diario => 0, p_mensual => 0), 'ok',
  '«no» no mira los topes');
select is(pg_temp.estado(:c), 'rechazado', 'anuncio rechazado');

-- vencer_aprobacion
reset role;
update public.anuncio set estado = 'guion' where id = :d;
set local role service_role;
select is(pg_temp.registrar(:d, 1000), 'ok', 'cotiza d');
select pg_temp.pendiente(:d) as v \gset
select is(public.vencer_aprobacion(:u, :'v') ->> 'resultado', 'no_vencida', 'aún no vence');
update public.aprobacion set expira_en = now() - interval '1 minute' where id = :'v';
select is(pg_temp.decidir(:'v', 'aprobada', 1000), 'vencida', 'no se aprueba vencida');
select is(public.vencer_aprobacion(:u, :'v') ->> 'resultado', 'ok', 'vence');
select is(pg_temp.estado(:d), 'vencido', 'anuncio vencido');
select is(public.vencer_aprobacion(:u, :'v') ->> 'resultado', 'ya_decidida', 'solo si sigue pendiente');

-- borrar_producto con un anuncio en marcha y fila de 10
select is(public.arrancar_o_encolar(:u, :b) ->> 'resultado', 'estado_no_admite', 'un borrador no arranca');
reset role;
update public.anuncio set estado = 'por_aprobar' where id = :b;
set local role service_role;
select is(public.arrancar_o_encolar(:u, :b) ->> 'resultado', 'sin_aprobacion', 'con solo el guion no arranca');
reset role;
update public.anuncio set estado = 'borrador' where id = :b;
set local role service_role;
select is(public.arrancar_o_encolar(:u, :a) ->> 'resultado', 'ok', 'arranca');
select is(pg_temp.estado(:a), 'generando', 'a generando');
select is(public.arrancar_o_encolar(:u, :a) ->> 'resultado', 'ya_en_marcha', 'repetir no cambia nada');
select is(public.borrar_producto(:u, :p) ->> 'resultado', 'anuncios_en_marcha', 'no se borra en marcha');

reset role;
-- 9 más en marcha (10 en total) y dos con «sí» esperando
insert into public.anuncio (id, usuario_id, producto_id, estilo, estado)
select ('e3000000-0000-4000-8000-0000000000' || lpad(i::text, 2, '0'))::uuid, :u, :p, 'ugc',
  case when i <= 4 then 'montando' when i <= 9 then 'generando' else 'por_aprobar' end
from generate_series(1, 11) as i;
insert into public.aprobacion (usuario_id, anuncio_id, motivo, costo_estimado_microusd,
  incremento_microusd, desglose, decision, decidida_en)
select :u, id, 'generacion_inicial', 100, 100, '{}', 'aprobada', now()
from public.anuncio where usuario_id = :u and estado = 'por_aprobar' and id::text like 'e3%';
set local role service_role;

\set x10 '''e3000000-0000-4000-8000-000000000010'''
\set x11 '''e3000000-0000-4000-8000-000000000011'''
select is(public.arrancar_o_encolar(:u, :x11) -> 'anuncio' ->> 'estado', 'en_fila', 'el undécimo espera');
select is(public.arrancar_o_encolar(:u, :x10) -> 'anuncio' ->> 'estado', 'en_fila', 'el duodécimo también');
select is(public.tomar_siguiente_en_fila(:u) ->> 'resultado', 'sin_lugar', 'sin lugar no toma');
reset role;
update public.anuncio set estado = 'listo' where id = :a;
set local role service_role;
select is(public.tomar_siguiente_en_fila(:u) -> 'anuncio' ->> 'id', :x11, 'toma el más antiguo');
select is(pg_temp.estado(:x11), 'generando', 'pasa a generando');
select is(pg_temp.estado(:x10), 'en_fila', 'el otro sigue en fila');
select is(public.tomar_siguiente_en_fila(:otro) ->> 'resultado', 'fila_vacia', 'otra cuenta: fila vacía');

-- publicar_version
select is(public.publicar_version(:u, :x11, 1, 'g', 'ruta', 30) ->> 'resultado', 'estado_no_admite',
  'solo desde montando');
reset role;
update public.anuncio set estado = 'montando' where id = :x11;
set local role service_role;
select is(public.publicar_version(:u, :x11, 1, 'g', 'ruta', 30) ->> 'resultado', 'ok', 'publica');
select is(pg_temp.estado(:x11), 'listo', 'anuncio listo');
select is(public.publicar_version(:u, :x11, 1, 'g', 'ruta', 30) ->> 'resultado', 'ya_publicada',
  'repetir no duplica');
select is((select count(*) from public.version where anuncio_id = :x11), 1::bigint, 'una versión');

-- borrar_producto
select is(public.borrar_producto(:otro, :p2) ->> 'resultado', 'no_encontrado', 'producto de otra cuenta');
select is(public.borrar_producto(:u, :p2) ->> 'resultado', 'ok', 'borra');
select is(public.borrar_producto(:u, :p2) ->> 'resultado', 'ya_borrado', 'repetir no cambia');
reset role;
update public.anuncio set estado = 'rechazado' where usuario_id = :u and estado in ('en_fila', 'generando', 'montando');
set local role service_role;
select is(public.borrar_producto(:u, :p) ->> 'resultado', 'ok', 'sin anuncios en marcha se borra');
select is(pg_temp.guion(:b, 1), 'producto_borrado', 'no se aprueba el guion de un producto borrado');
reset role;
update public.anuncio set estado = 'guion' where id = :b;
set local role service_role;
select is(pg_temp.registrar(:b, 100), 'ok', 'hay una pendiente');
select is(pg_temp.decidir(pg_temp.pendiente(:b), 'aprobada', 100), 'producto_borrado',
  'ni se aprueba un costo');

reset role;
select * from finish();
rollback;
