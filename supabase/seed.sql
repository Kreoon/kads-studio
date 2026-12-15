-- Semilla SOLO para Supabase local: cuentas A y B con datos inventados. Nunca datos ni claves reales.

insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at)
values
  ('11111111-1111-4111-8111-111111111111', '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'cuenta-a@example.com', now()),
  ('22222222-2222-4222-8222-222222222222', '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'cuenta-b@example.com', now());

insert into public.producto (id, usuario_id, nombre, precio, moneda, pais, oferta, fotos)
values
  ('1a000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111',
    'Termo de ejemplo', 59900, 'COP', 'CO', 'Envío gratis hoy',
    array['11111111-1111-4111-8111-111111111111/1a000000-0000-4000-8000-000000000001/foto-1.jpg']),
  ('2a000000-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222',
    'Lámpara de ejemplo', 399, 'MXN', 'MX', '2 por 1',
    array['22222222-2222-4222-8222-222222222222/2a000000-0000-4000-8000-000000000001/foto-1.jpg']);

-- Un anuncio por estado relevante de cada cuenta
insert into public.anuncio (id, usuario_id, producto_id, estilo, estado,
  costo_estimado_microusd, costo_aprobado_microusd, costo_real_microusd)
values
  ('1b000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111',
    '1a000000-0000-4000-8000-000000000001', 'ugc', 'borrador', 0, 0, 0),
  ('1b000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111',
    '1a000000-0000-4000-8000-000000000001', 'ugc', 'por_aprobar', 2500000, 20000, 15000),
  ('1b000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111',
    '1a000000-0000-4000-8000-000000000001', 'esqueleto', 'listo', 2500000, 2500000, 2300000),
  ('2b000000-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222',
    '2a000000-0000-4000-8000-000000000001', 'realista_narrador', 'generando', 3000000, 3000000, 15000);

insert into public.escena (usuario_id, anuncio_id, orden, prompt, texto_voz)
select a.usuario_id, a.id, n, 'Plano de ejemplo ' || n, 'Texto de ejemplo de la escena ' || n
from public.anuncio a cross join generate_series(1, 8) as n
where a.estado <> 'borrador';

insert into public.version (usuario_id, anuncio_id, numero, gancho, ruta_mp4, duracion_s)
values ('11111111-1111-4111-8111-111111111111', '1b000000-0000-4000-8000-000000000003', 1,
  'Gancho de ejemplo',
  '11111111-1111-4111-8111-111111111111/1b000000-0000-4000-8000-000000000003/1.mp4', 55);

insert into public.aprobacion (id, usuario_id, anuncio_id, motivo, costo_estimado_microusd,
  incremento_microusd, desglose, decision, decidida_en)
values
  ('1c000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111',
    '1b000000-0000-4000-8000-000000000002', 'guion', 20000, 20000, '{"guion":20000}', 'aprobada', now()),
  ('1c000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111',
    '1b000000-0000-4000-8000-000000000003', 'generacion_inicial', 2500000, 2500000,
    '{"video":2500000}', 'aprobada', now() - interval '2 days'),
  ('2c000000-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222',
    '2b000000-0000-4000-8000-000000000001', 'generacion_inicial', 3000000, 3000000,
    '{"video":3000000}', 'aprobada', now());

insert into public.aprobacion (usuario_id, anuncio_id, motivo, costo_estimado_microusd,
  incremento_microusd, desglose)
values ('11111111-1111-4111-8111-111111111111', '1b000000-0000-4000-8000-000000000002',
  'generacion_inicial', 2500000, 2480000, '{"video":2500000}');

insert into public.gasto (usuario_id, anuncio_id, aprobacion_id, proveedor, concepto, modelo,
  clave_paso, estado, monto_reservado_microusd, monto_real_microusd)
values
  ('11111111-1111-4111-8111-111111111111', '1b000000-0000-4000-8000-000000000002',
    '1c000000-0000-4000-8000-000000000002', 'texto', 'guion', 'modelo-de-ejemplo',
    'semilla:a:guion', 'confirmado', 20000, 15000),
  ('11111111-1111-4111-8111-111111111111', '1b000000-0000-4000-8000-000000000003',
    '1c000000-0000-4000-8000-000000000003', 'apimart', 'video', 'modelo-de-ejemplo',
    'semilla:a:video', 'confirmado', 2400000, 2300000),
  ('22222222-2222-4222-8222-222222222222', '2b000000-0000-4000-8000-000000000001',
    '2c000000-0000-4000-8000-000000000001', 'apimart', 'imagen', 'modelo-de-ejemplo',
    'semilla:b:imagen', 'enviado', 15000, null);
