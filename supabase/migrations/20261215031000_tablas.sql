-- Las 7 tablas, permisos, aislamiento, realtime y buckets.
-- Fuente: masterplan/datos.md y masterplan/seguridad.md.

create function public.tocar_actualizado_en()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.actualizado_en := now();
  return new;
end $$;

create function public.fotos_en_carpeta(p_fotos text[], p_carpeta text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(bool_and(coalesce(starts_with(f, p_carpeta), false)), true)
  from unnest(p_fotos) as f
$$;

create table public.producto (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users (id) on delete cascade,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  nombre text not null check (char_length(nombre) between 1 and 120),
  precio numeric(12, 2) not null check (precio > 0),
  moneda char(3) not null check (moneda ~ '^[A-Z]{3}$'),
  pais char(2) not null check (pais ~ '^[A-Z]{2}$'),
  oferta text not null check (char_length(oferta) between 1 and 500),
  fotos text[] not null,
  borrado_en timestamptz,
  unique (id, usuario_id),
  -- Solo un producto ya borrado puede quedar sin fotos (limpieza de los 30 días).
  constraint producto_fotos_cantidad
    check (cardinality(fotos) <= 8 and (cardinality(fotos) >= 1 or borrado_en is not null)),
  constraint producto_fotos_carpeta
    check (public.fotos_en_carpeta(fotos, usuario_id::text || '/' || id::text || '/'))
);

create table public.anuncio (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users (id) on delete cascade,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  producto_id uuid not null,
  estilo text not null check (estilo in ('ugc', 'realista_narrador', 'esqueleto')),
  modelo_guion text check (modelo_guion in ('claude', 'gpt', 'grok', 'gemini')),
  modelo_guion_usado text,
  estado text not null default 'borrador' check (estado in (
    'borrador', 'guion', 'por_aprobar', 'en_fila', 'generando', 'montando',
    'listo', 'error', 'rechazado', 'vencido')),
  costo_estimado_microusd bigint not null default 0 check (costo_estimado_microusd >= 0),
  costo_aprobado_microusd bigint not null default 0 check (costo_aprobado_microusd >= 0),
  costo_real_microusd bigint not null default 0 check (costo_real_microusd >= 0),
  workflow_run_id text,
  progreso int not null default 0 check (progreso between 0 and 100),
  en_fila_desde timestamptz,
  ruta_musica text,
  proveedor_musica text check (proveedor_musica in ('elevenlabs', 'apimart')),
  error_mensaje text,
  borrado_en timestamptz,
  purgado_en timestamptz,
  unique (id, usuario_id),
  foreign key (producto_id, usuario_id) references public.producto (id, usuario_id)
);

create table public.escena (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users (id) on delete cascade,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  anuncio_id uuid not null,
  orden int not null check (orden between 1 and 10),
  prompt text not null,
  texto_voz text not null,
  efecto_sonido text,
  duracion_s numeric(6, 2),
  alineacion jsonb,
  ruta_imagen text,
  ruta_clip text,
  ruta_audio text,
  ruta_efecto text,
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'generando', 'lista', 'error')),
  unique (id, usuario_id),
  unique (anuncio_id, orden),
  foreign key (anuncio_id, usuario_id) references public.anuncio (id, usuario_id) on delete cascade
);

create table public.version (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users (id) on delete cascade,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  anuncio_id uuid not null,
  numero int not null check (numero >= 1),
  gancho text not null,
  ruta_mp4 text,
  duracion_s numeric(6, 2) not null,
  ancho int not null default 1080,
  alto int not null default 1920,
  archivo_borrado_en timestamptz,
  unique (anuncio_id, numero),
  foreign key (anuncio_id, usuario_id) references public.anuncio (id, usuario_id) on delete cascade
);

create table public.aprobacion (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users (id) on delete cascade,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  anuncio_id uuid not null,
  motivo text not null check (motivo in (
    'guion', 'generacion_inicial', 'modelo_alterno', 'sobrecosto', 'cobro_dudoso',
    'reanudar', 'regenerar_escena')),
  costo_estimado_microusd bigint not null check (costo_estimado_microusd > 0),
  incremento_microusd bigint not null check (incremento_microusd >= 0),
  desglose jsonb not null,
  decision text not null default 'pendiente'
    check (decision in ('pendiente', 'aprobada', 'rechazada', 'vencida', 'reemplazada')),
  expira_en timestamptz not null default now() + interval '8 days',
  decidida_en timestamptz,
  hook_token text,
  unique (id, usuario_id),
  foreign key (anuncio_id, usuario_id) references public.anuncio (id, usuario_id)
);

create table public.gasto (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users (id) on delete cascade,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  anuncio_id uuid not null,
  escena_id uuid,
  aprobacion_id uuid not null,
  proveedor text not null check (proveedor in ('apimart', 'elevenlabs', 'texto')),
  concepto text not null
    check (concepto in ('guion', 'imagen', 'video', 'voz', 'efecto', 'musica')),
  modelo text not null,
  clave_paso text not null unique,
  estado text not null default 'reservado'
    check (estado in ('reservado', 'enviado', 'confirmado', 'fallido', 'dudoso')),
  monto_reservado_microusd bigint not null check (monto_reservado_microusd > 0),
  monto_real_microusd bigint check (monto_real_microusd >= 0),
  id_externo text,
  resultado jsonb,
  error_codigo text,
  enviado_en timestamptz,
  cerrado_en timestamptz,
  resolucion text check (resolucion in ('reenviar', 'abandonar')),
  resuelto_en timestamptz,
  foreign key (anuncio_id, usuario_id) references public.anuncio (id, usuario_id),
  foreign key (escena_id, usuario_id) references public.escena (id, usuario_id)
    on delete set null (escena_id),
  foreign key (aprobacion_id, usuario_id) references public.aprobacion (id, usuario_id)
);

create table public.tarea_apimart (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users (id) on delete cascade,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  task_id text not null unique,
  anuncio_id uuid not null,
  escena_id uuid,
  tipo text not null check (tipo in ('imagen', 'video', 'musica')),
  modelo text not null,
  clave_paso text not null unique references public.gasto (clave_paso),
  estado text not null default 'creada'
    check (estado in ('creada', 'en_proceso', 'terminada', 'fallida')),
  url_resultado text,
  expira_en timestamptz,
  ruta_storage text,
  foreign key (anuncio_id, usuario_id) references public.anuncio (id, usuario_id) on delete cascade,
  foreign key (escena_id, usuario_id) references public.escena (id, usuario_id)
    on delete set null (escena_id)
);

-- Índices (datos.md › Índices)
create index producto_usuario_idx on public.producto (usuario_id, creado_en desc, id)
  where borrado_en is null;
create index anuncio_usuario_idx on public.anuncio (usuario_id, creado_en desc, id);
create index anuncio_producto_idx on public.anuncio (producto_id);
create index anuncio_en_marcha_idx on public.anuncio (usuario_id, estado, en_fila_desde)
  where estado in ('en_fila', 'generando', 'montando');
create index anuncio_papelera_idx on public.anuncio (borrado_en)
  where borrado_en is not null and purgado_en is null;
create index escena_usuario_idx on public.escena (usuario_id);
create index version_usuario_idx on public.version (usuario_id);
create index version_antiguas_idx on public.version (creado_en) where archivo_borrado_en is null;
create unique index aprobacion_pendiente_uq on public.aprobacion (anuncio_id)
  where decision = 'pendiente';
create index aprobacion_anuncio_idx on public.aprobacion (anuncio_id, creado_en desc);
create index aprobacion_usuario_idx on public.aprobacion (usuario_id);
create index aprobacion_topes_idx on public.aprobacion (decidida_en) where decision = 'aprobada';
create index gasto_anuncio_idx on public.gasto (anuncio_id, estado);
create index gasto_usuario_idx on public.gasto (usuario_id);
create index gasto_escena_idx on public.gasto (escena_id);
create index gasto_aprobacion_idx on public.gasto (aprobacion_id);
create index tarea_anuncio_idx on public.tarea_apimart (anuncio_id, estado);
create index tarea_usuario_idx on public.tarea_apimart (usuario_id);
create index tarea_escena_idx on public.tarea_apimart (escena_id);

-- actualizado_en en las 7 tablas
do $$
declare
  t text;
begin
  foreach t in array array['producto', 'anuncio', 'escena', 'version', 'aprobacion', 'gasto', 'tarea_apimart'] loop
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.tocar_actualizado_en()',
      t || '_actualizado', t);
  end loop;
end $$;

create function public.impedir_anuncio_sobre_borrado()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_borrado timestamptz;
begin
  select borrado_en into v_borrado from public.producto where id = new.producto_id for share;
  if v_borrado is not null then
    raise exception 'PRODUCTO_BORRADO';
  end if;
  return new;
end $$;

create trigger anuncio_producto_vivo before insert or update of producto_id on public.anuncio
  for each row execute function public.impedir_anuncio_sobre_borrado();

create function public.impedir_cambio_decidida()
returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'APROBACION_DECIDIDA';
end $$;

create trigger aprobacion_inmutable before update on public.aprobacion
  for each row when (old.decision <> 'pendiente')
  execute function public.impedir_cambio_decidida();

-- Permisos: explícitos, sin depender de los permisos por defecto del proyecto.
alter table public.producto enable row level security;
alter table public.anuncio enable row level security;
alter table public.escena enable row level security;
alter table public.version enable row level security;
alter table public.aprobacion enable row level security;
alter table public.gasto enable row level security;
alter table public.tarea_apimart enable row level security;

revoke all on table public.producto, public.anuncio, public.escena, public.version,
  public.aprobacion, public.gasto, public.tarea_apimart
  from anon, authenticated, service_role;

grant select on table public.producto, public.anuncio, public.escena, public.version, public.gasto
  to authenticated;
grant select (id, usuario_id, anuncio_id, motivo, costo_estimado_microusd, incremento_microusd,
  desglose, decision, expira_en, decidida_en, creado_en, actualizado_en)
  on table public.aprobacion to authenticated;
grant select (id, usuario_id, anuncio_id, escena_id, task_id, tipo, modelo, clave_paso, estado,
  expira_en, ruta_storage, creado_en, actualizado_en)
  on table public.tarea_apimart to authenticated;

grant select, insert, update, delete on table public.producto, public.anuncio, public.escena,
  public.version, public.tarea_apimart to service_role;
grant select, insert, update on table public.gasto, public.aprobacion to service_role;

create policy producto_leer_propios on public.producto
  for select to authenticated using (usuario_id = (select auth.uid()));
create policy anuncio_leer_propios on public.anuncio
  for select to authenticated using (usuario_id = (select auth.uid()));
create policy escena_leer_propias on public.escena
  for select to authenticated using (usuario_id = (select auth.uid()));
create policy version_leer_propias on public.version
  for select to authenticated using (usuario_id = (select auth.uid()));
create policy aprobacion_leer_propias on public.aprobacion
  for select to authenticated using (usuario_id = (select auth.uid()));
create policy gasto_leer_propios on public.gasto
  for select to authenticated using (usuario_id = (select auth.uid()));
create policy tarea_apimart_leer_propias on public.tarea_apimart
  for select to authenticated using (usuario_id = (select auth.uid()));

-- Funciones: Postgres da execute a todos por defecto.
revoke execute on function public.tocar_actualizado_en() from public, anon, authenticated;
revoke execute on function public.impedir_anuncio_sobre_borrado() from public, anon, authenticated;
revoke execute on function public.impedir_cambio_decidida() from public, anon, authenticated;
revoke execute on function public.fotos_en_carpeta(text[], text) from public, anon, authenticated;
grant execute on function public.fotos_en_carpeta(text[], text) to service_role;

-- Realtime
alter publication supabase_realtime add table public.anuncio, public.escena;

-- Storage: 4 buckets privados y una sola política, de lectura de la carpeta propia.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('fotos', 'fotos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('clips', 'clips', false, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4']),
  ('audios', 'audios', false, 20971520, array['audio/mpeg', 'audio/wav']),
  ('videos', 'videos', false, 52428800, array['video/mp4'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy archivos_leer_propios on storage.objects
  for select to authenticated
  using (
    bucket_id in ('fotos', 'clips', 'audios', 'videos')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
