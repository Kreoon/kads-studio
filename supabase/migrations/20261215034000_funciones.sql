-- Operaciones atómicas de gasto, aprobación y fila (masterplan/datos.md › Operaciones atómicas).
-- Solo las ejecuta la API (service_role). Devuelven jsonb con `resultado` y, si aplica, la fila.
-- Orden de bloqueos: candado global o por usuario, después el anuncio, después el producto.

-- Cuánto cuenta una fila de gasto (datos.md › gasto).
create function public.gasto_cuenta(p_estado text, p_reservado bigint, p_real bigint)
returns bigint language sql immutable set search_path = '' as $$
  select case p_estado
    when 'confirmado' then coalesce(p_real, p_reservado)
    when 'fallido' then coalesce(p_real, 0)
    else p_reservado
  end
$$;

create function public.gasto_contado(p_anuncio_id uuid)
returns bigint language sql stable set search_path = '' as $$
  select coalesce(sum(public.gasto_cuenta(estado, monto_reservado_microusd, monto_real_microusd)), 0)::bigint
  from public.gasto where anuncio_id = p_anuncio_id
$$;

-- Devuelve el motivo del rechazo, o null si el incremento cabe. Suma todas las cuentas y corta el
-- día y el mes en America/Bogota. Quien la llama ya tiene el candado global.
create function public.revisar_topes(p_incremento bigint, p_tope_diario bigint, p_tope_mensual bigint)
returns text language plpgsql set search_path = '' as $$
declare
  v_dia bigint;
  v_mes bigint;
begin
  if p_tope_diario is null or p_tope_mensual is null then
    return 'tope_sin_configurar';
  end if;
  select
    coalesce(sum(incremento_microusd)
      filter (where decidida_en >= date_trunc('day', now(), 'America/Bogota')), 0),
    coalesce(sum(incremento_microusd), 0)
  into v_dia, v_mes
  from public.aprobacion
  where decision = 'aprobada'
    and decidida_en >= date_trunc('month', now(), 'America/Bogota');
  if v_dia + p_incremento > p_tope_diario then
    return 'tope_diario';
  end if;
  if v_mes + p_incremento > p_tope_mensual then
    return 'tope_mensual';
  end if;
  return null;
end $$;

create function public.reservar_gasto(
  p_usuario_id uuid,
  p_anuncio_id uuid,
  p_proveedor text,
  p_concepto text,
  p_modelo text,
  p_clave_paso text,
  p_monto_microusd bigint,
  p_escena_id uuid default null
) returns jsonb language plpgsql set search_path = '' as $$
declare
  v_anuncio public.anuncio;
  v_gasto public.gasto;
  v_aprobacion_id uuid;
  v_hay_generacion boolean;
  v_contado bigint;
  v_limite bigint;
begin
  if p_proveedor is null or p_proveedor not in ('apimart', 'elevenlabs', 'texto')
    or p_concepto is null or p_concepto not in ('guion', 'imagen', 'video', 'voz', 'efecto', 'musica')
    or p_modelo is null or p_clave_paso is null
    or p_monto_microusd is null or p_monto_microusd <= 0 then
    return jsonb_build_object('resultado', 'datos_invalidos');
  end if;

  select * into v_anuncio from public.anuncio
  where id = p_anuncio_id and usuario_id = p_usuario_id for update;
  if not found then
    return jsonb_build_object('resultado', 'no_encontrado');
  end if;

  select * into v_gasto from public.gasto where clave_paso = p_clave_paso;
  if found then
    if v_gasto.anuncio_id <> p_anuncio_id then
      return jsonb_build_object('resultado', 'clave_de_otro_anuncio');
    end if;
    return jsonb_build_object('resultado', 'ya_existia', 'gasto', to_jsonb(v_gasto));
  end if;

  if exists (select 1 from public.aprobacion where anuncio_id = p_anuncio_id and decision = 'pendiente') then
    return jsonb_build_object('resultado', 'aprobacion_pendiente');
  end if;
  if v_anuncio.borrado_en is not null then
    return jsonb_build_object('resultado', 'en_papelera');
  end if;
  -- El guion se paga antes de tener escenas; las piezas, solo mientras se genera.
  if not (case when p_concepto = 'guion'
            then v_anuncio.estado in ('borrador', 'guion')
            else v_anuncio.estado = 'generando' end) then
    return jsonb_build_object('resultado', 'estado_no_admite');
  end if;
  if p_escena_id is not null and not exists (
    select 1 from public.escena where id = p_escena_id and anuncio_id = p_anuncio_id) then
    return jsonb_build_object('resultado', 'escena_no_encontrada');
  end if;

  v_hay_generacion := exists (
    select 1 from public.aprobacion
    where anuncio_id = p_anuncio_id and decision = 'aprobada' and motivo <> 'guion');

  select id into v_aprobacion_id from public.aprobacion
  where anuncio_id = p_anuncio_id and decision = 'aprobada'
    and (p_proveedor = 'texto' or motivo <> 'guion')
  order by decidida_en desc, creado_en desc limit 1;
  if v_aprobacion_id is null then
    return jsonb_build_object('resultado', 'sin_aprobacion');
  end if;

  v_contado := public.gasto_contado(p_anuncio_id);
  v_limite := v_anuncio.costo_aprobado_microusd;
  if v_hay_generacion then
    v_limite := v_limite + v_limite / 10;
  end if;
  if v_contado + p_monto_microusd > v_limite then
    return jsonb_build_object('resultado', 'sobrecosto',
      'contado_microusd', v_contado, 'limite_microusd', v_limite);
  end if;

  insert into public.gasto (usuario_id, anuncio_id, escena_id, aprobacion_id, proveedor, concepto,
    modelo, clave_paso, monto_reservado_microusd)
  values (p_usuario_id, p_anuncio_id, p_escena_id, v_aprobacion_id, p_proveedor, p_concepto,
    p_modelo, p_clave_paso, p_monto_microusd)
  returning * into v_gasto;
  return jsonb_build_object('resultado', 'ok', 'gasto', to_jsonb(v_gasto));
end $$;

create function public.cerrar_gasto(
  p_usuario_id uuid,
  p_gasto_id uuid,
  p_estado text,
  p_monto_real_microusd bigint default null,
  p_resultado jsonb default null,
  p_id_externo text default null,
  p_error_codigo text default null
) returns jsonb language plpgsql set search_path = '' as $$
declare
  v_anuncio_id uuid;
  v_gasto public.gasto;
begin
  if p_estado is null or p_estado not in ('confirmado', 'fallido', 'dudoso')
    or p_monto_real_microusd < 0 then
    return jsonb_build_object('resultado', 'datos_invalidos');
  end if;

  select anuncio_id into v_anuncio_id from public.gasto
  where id = p_gasto_id and usuario_id = p_usuario_id;
  if not found then
    return jsonb_build_object('resultado', 'no_encontrado');
  end if;
  perform 1 from public.anuncio where id = v_anuncio_id for update;
  select * into v_gasto from public.gasto where id = p_gasto_id for update;

  if v_gasto.estado in ('confirmado', 'fallido') or v_gasto.estado = p_estado then
    return jsonb_build_object('resultado', 'ya_cerrado', 'gasto', to_jsonb(v_gasto));
  end if;
  if v_gasto.estado = 'reservado' then
    return jsonb_build_object('resultado', 'estado_no_admite', 'gasto', to_jsonb(v_gasto));
  end if;

  update public.gasto set
    estado = p_estado,
    monto_real_microusd = coalesce(p_monto_real_microusd, monto_real_microusd),
    resultado = coalesce(p_resultado, resultado),
    id_externo = coalesce(p_id_externo, id_externo),
    error_codigo = coalesce(p_error_codigo, error_codigo),
    cerrado_en = now()
  where id = p_gasto_id
  returning * into v_gasto;

  update public.anuncio set costo_real_microusd = public.gasto_contado(v_anuncio_id)
  where id = v_anuncio_id;
  return jsonb_build_object('resultado', 'ok', 'gasto', to_jsonb(v_gasto));
end $$;

create function public.aprobar_guion(
  p_usuario_id uuid,
  p_anuncio_id uuid,
  p_maximo_microusd bigint,
  p_desglose jsonb,
  p_tope_diario_microusd bigint,
  p_tope_mensual_microusd bigint
) returns jsonb language plpgsql set search_path = '' as $$
declare
  v_anuncio public.anuncio;
  v_aprobacion public.aprobacion;
  v_rechazo text;
  v_total bigint;
begin
  if p_maximo_microusd is null or p_maximo_microusd <= 0 or p_desglose is null then
    return jsonb_build_object('resultado', 'datos_invalidos');
  end if;

  perform pg_advisory_xact_lock(hashtextextended('kads:topes', 0));
  select * into v_anuncio from public.anuncio
  where id = p_anuncio_id and usuario_id = p_usuario_id for update;
  if not found then
    return jsonb_build_object('resultado', 'no_encontrado');
  end if;
  if v_anuncio.borrado_en is not null then
    return jsonb_build_object('resultado', 'en_papelera');
  end if;
  perform 1 from public.producto
  where id = v_anuncio.producto_id and borrado_en is null for share;
  if not found then
    return jsonb_build_object('resultado', 'producto_borrado');
  end if;

  -- «La misma llamada»: la última aprobación es de guion y su llamada al modelo no ha empezado,
  -- sigue en curso o ya dejó un resultado guardado. Si falló, hace falta un «sí» nuevo.
  select * into v_aprobacion from public.aprobacion
  where anuncio_id = p_anuncio_id order by creado_en desc limit 1;
  if v_aprobacion.motivo = 'guion' and v_aprobacion.decision = 'aprobada' and (
    not exists (select 1 from public.gasto where aprobacion_id = v_aprobacion.id)
    or exists (
      select 1 from public.gasto
      where aprobacion_id = v_aprobacion.id
        and (estado in ('reservado', 'enviado') or (estado = 'confirmado' and resultado is not null)))
  ) then
    return jsonb_build_object('resultado', 'ya_aprobada', 'aprobacion', to_jsonb(v_aprobacion));
  end if;

  if v_anuncio.estado not in ('borrador', 'guion', 'por_aprobar')
    or exists (
      select 1 from public.aprobacion
      where anuncio_id = p_anuncio_id and (
        (decision = 'aprobada' and motivo <> 'guion')
        or (decision = 'pendiente' and motivo <> 'generacion_inicial'))) then
    return jsonb_build_object('resultado', 'estado_no_admite');
  end if;

  v_rechazo := public.revisar_topes(p_maximo_microusd, p_tope_diario_microusd, p_tope_mensual_microusd);
  if v_rechazo is not null then
    return jsonb_build_object('resultado', v_rechazo);
  end if;

  update public.aprobacion set decision = 'reemplazada', decidida_en = clock_timestamp()
  where anuncio_id = p_anuncio_id and decision = 'pendiente';

  v_total := public.gasto_contado(p_anuncio_id) + p_maximo_microusd;
  insert into public.aprobacion (usuario_id, anuncio_id, motivo, costo_estimado_microusd,
    incremento_microusd, desglose, decision, decidida_en, creado_en)
  values (p_usuario_id, p_anuncio_id, 'guion', v_total, p_maximo_microusd, p_desglose, 'aprobada',
    clock_timestamp(), clock_timestamp())
  returning * into v_aprobacion;
  update public.anuncio set
    costo_aprobado_microusd = v_total,
    estado = case when estado = 'por_aprobar' then 'guion' else estado end
  where id = p_anuncio_id;
  return jsonb_build_object('resultado', 'ok', 'aprobacion', to_jsonb(v_aprobacion));
end $$;

create function public.registrar_aprobacion(
  p_usuario_id uuid,
  p_anuncio_id uuid,
  p_motivo text,
  p_costo_estimado_microusd bigint,
  p_desglose jsonb,
  p_hook_token text default null
) returns jsonb language plpgsql set search_path = '' as $$
declare
  v_anuncio public.anuncio;
  v_aprobacion public.aprobacion;
  v_incremento bigint;
begin
  if p_motivo is null or p_motivo not in ('guion', 'generacion_inicial', 'modelo_alterno',
      'sobrecosto', 'cobro_dudoso', 'reanudar', 'regenerar_escena')
    or p_costo_estimado_microusd is null or p_costo_estimado_microusd <= 0 or p_desglose is null then
    return jsonb_build_object('resultado', 'datos_invalidos');
  end if;

  select * into v_anuncio from public.anuncio
  where id = p_anuncio_id and usuario_id = p_usuario_id for update;
  if not found then
    return jsonb_build_object('resultado', 'no_encontrado');
  end if;
  if v_anuncio.borrado_en is not null then
    return jsonb_build_object('resultado', 'en_papelera');
  end if;
  if p_motivo <> 'guion' and v_anuncio.estado not in ('guion', 'por_aprobar', 'generando', 'error') then
    return jsonb_build_object('resultado', 'estado_no_admite');
  end if;

  v_incremento := greatest(p_costo_estimado_microusd - case
    when p_motivo = 'guion' then public.gasto_contado(p_anuncio_id)
    else v_anuncio.costo_aprobado_microusd end, 0);

  update public.aprobacion set
    motivo = p_motivo,
    costo_estimado_microusd = p_costo_estimado_microusd,
    incremento_microusd = v_incremento,
    desglose = p_desglose,
    hook_token = coalesce(p_hook_token, hook_token)
  where anuncio_id = p_anuncio_id and decision = 'pendiente'
  returning * into v_aprobacion;
  if not found then
    insert into public.aprobacion (usuario_id, anuncio_id, motivo, costo_estimado_microusd,
      incremento_microusd, desglose, hook_token, creado_en)
    values (p_usuario_id, p_anuncio_id, p_motivo, p_costo_estimado_microusd, v_incremento,
      p_desglose, p_hook_token, clock_timestamp())
    returning * into v_aprobacion;
  end if;

  update public.anuncio set
    costo_estimado_microusd = p_costo_estimado_microusd,
    estado = case when p_motivo = 'guion' then estado else 'por_aprobar' end
  where id = p_anuncio_id;
  return jsonb_build_object('resultado', 'ok', 'aprobacion', to_jsonb(v_aprobacion));
end $$;

create function public.decidir_aprobacion(
  p_usuario_id uuid,
  p_aprobacion_id uuid,
  p_decision text,
  p_costo_mostrado_microusd bigint,
  p_tope_diario_microusd bigint,
  p_tope_mensual_microusd bigint
) returns jsonb language plpgsql set search_path = '' as $$
declare
  v_anuncio public.anuncio;
  v_aprobacion public.aprobacion;
  v_anuncio_id uuid;
  v_rechazo text;
begin
  if p_decision is null or p_decision not in ('aprobada', 'rechazada') then
    return jsonb_build_object('resultado', 'datos_invalidos');
  end if;

  perform pg_advisory_xact_lock(hashtextextended('kads:topes', 0));
  select anuncio_id into v_anuncio_id from public.aprobacion
  where id = p_aprobacion_id and usuario_id = p_usuario_id;
  if not found then
    return jsonb_build_object('resultado', 'no_encontrada');
  end if;
  select * into v_anuncio from public.anuncio where id = v_anuncio_id for update;
  select * into v_aprobacion from public.aprobacion where id = p_aprobacion_id for update;

  if v_aprobacion.decision <> 'pendiente' then
    return jsonb_build_object('resultado', 'ya_decidida', 'aprobacion', to_jsonb(v_aprobacion));
  end if;
  if v_aprobacion.expira_en <= now() then
    return jsonb_build_object('resultado', 'vencida');
  end if;
  if v_anuncio.borrado_en is not null then
    return jsonb_build_object('resultado', 'en_papelera');
  end if;
  perform 1 from public.producto
  where id = v_anuncio.producto_id and borrado_en is null for share;
  if not found then
    return jsonb_build_object('resultado', 'producto_borrado');
  end if;
  if p_costo_mostrado_microusd is distinct from v_aprobacion.costo_estimado_microusd then
    return jsonb_build_object('resultado', 'costo_cambio',
      'costo_estimado_microusd', v_aprobacion.costo_estimado_microusd);
  end if;

  if p_decision = 'aprobada' then
    v_rechazo := public.revisar_topes(
      v_aprobacion.incremento_microusd, p_tope_diario_microusd, p_tope_mensual_microusd);
    if v_rechazo is not null then
      return jsonb_build_object('resultado', v_rechazo);
    end if;
  end if;

  update public.aprobacion set decision = p_decision, decidida_en = clock_timestamp()
  where id = p_aprobacion_id
  returning * into v_aprobacion;

  if p_decision = 'aprobada' then
    update public.anuncio set costo_aprobado_microusd = v_aprobacion.costo_estimado_microusd
    where id = v_anuncio_id;
  elsif v_aprobacion.motivo <> 'guion' then
    update public.anuncio set estado = 'rechazado' where id = v_anuncio_id;
  end if;
  return jsonb_build_object('resultado', 'ok', 'aprobacion', to_jsonb(v_aprobacion));
end $$;

create function public.vencer_aprobacion(p_usuario_id uuid, p_aprobacion_id uuid)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_aprobacion public.aprobacion;
  v_anuncio_id uuid;
begin
  select anuncio_id into v_anuncio_id from public.aprobacion
  where id = p_aprobacion_id and usuario_id = p_usuario_id;
  if not found then
    return jsonb_build_object('resultado', 'no_encontrada');
  end if;
  perform 1 from public.anuncio where id = v_anuncio_id for update;
  select * into v_aprobacion from public.aprobacion where id = p_aprobacion_id for update;
  if v_aprobacion.decision <> 'pendiente' then
    return jsonb_build_object('resultado', 'ya_decidida', 'aprobacion', to_jsonb(v_aprobacion));
  end if;
  if v_aprobacion.expira_en > now() then
    return jsonb_build_object('resultado', 'no_vencida');
  end if;

  update public.aprobacion set decision = 'vencida', decidida_en = clock_timestamp()
  where id = p_aprobacion_id
  returning * into v_aprobacion;
  if v_aprobacion.motivo <> 'guion' then
    update public.anuncio set estado = 'vencido' where id = v_anuncio_id;
  end if;
  return jsonb_build_object('resultado', 'ok', 'aprobacion', to_jsonb(v_aprobacion));
end $$;

create function public.arrancar_o_encolar(p_usuario_id uuid, p_anuncio_id uuid)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_anuncio public.anuncio;
  v_ultima public.aprobacion;
  v_en_marcha bigint;
begin
  perform pg_advisory_xact_lock(hashtextextended('kads:fila:' || p_usuario_id::text, 0));
  select * into v_anuncio from public.anuncio
  where id = p_anuncio_id and usuario_id = p_usuario_id for update;
  if not found then
    return jsonb_build_object('resultado', 'no_encontrado');
  end if;
  if v_anuncio.estado in ('en_fila', 'generando', 'montando') then
    return jsonb_build_object('resultado', 'ya_en_marcha', 'anuncio', to_jsonb(v_anuncio));
  end if;
  if v_anuncio.borrado_en is not null then
    return jsonb_build_object('resultado', 'en_papelera');
  end if;
  if v_anuncio.estado <> 'por_aprobar' then
    return jsonb_build_object('resultado', 'estado_no_admite');
  end if;
  select * into v_ultima from public.aprobacion
  where anuncio_id = p_anuncio_id order by creado_en desc limit 1;
  if v_ultima.decision is distinct from 'aprobada' or v_ultima.motivo = 'guion' then
    return jsonb_build_object('resultado', 'sin_aprobacion');
  end if;
  perform 1 from public.producto
  where id = v_anuncio.producto_id and borrado_en is null for share;
  if not found then
    return jsonb_build_object('resultado', 'producto_borrado');
  end if;

  select count(*) into v_en_marcha from public.anuncio
  where usuario_id = p_usuario_id and estado in ('generando', 'montando');
  update public.anuncio set
    estado = case when v_en_marcha < 10 then 'generando' else 'en_fila' end,
    en_fila_desde = case when v_en_marcha < 10 then null else clock_timestamp() end
  where id = p_anuncio_id
  returning * into v_anuncio;
  return jsonb_build_object('resultado', 'ok', 'anuncio', to_jsonb(v_anuncio));
end $$;

create function public.tomar_siguiente_en_fila(p_usuario_id uuid)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_anuncio public.anuncio;
  v_en_marcha bigint;
begin
  perform pg_advisory_xact_lock(hashtextextended('kads:fila:' || p_usuario_id::text, 0));
  select count(*) into v_en_marcha from public.anuncio
  where usuario_id = p_usuario_id and estado in ('generando', 'montando');
  if v_en_marcha >= 10 then
    return jsonb_build_object('resultado', 'sin_lugar');
  end if;
  select * into v_anuncio from public.anuncio
  where usuario_id = p_usuario_id and estado = 'en_fila'
  order by en_fila_desde, id limit 1 for update;
  if not found then
    return jsonb_build_object('resultado', 'fila_vacia');
  end if;
  update public.anuncio set estado = 'generando', en_fila_desde = null
  where id = v_anuncio.id
  returning * into v_anuncio;
  return jsonb_build_object('resultado', 'ok', 'anuncio', to_jsonb(v_anuncio));
end $$;

-- p_escenas: arreglo de 8 a 10 objetos {prompt, texto_voz, efecto_sonido?}, en orden.
create function public.guardar_guion(
  p_usuario_id uuid,
  p_anuncio_id uuid,
  p_escenas jsonb,
  p_modelo_usado text default null
) returns jsonb language plpgsql set search_path = '' as $$
declare
  v_anuncio public.anuncio;
begin
  if p_escenas is null or jsonb_typeof(p_escenas) <> 'array' then
    return jsonb_build_object('resultado', 'guion_invalido');
  end if;
  if jsonb_array_length(p_escenas) not between 8 and 10
    or exists (
      select 1 from jsonb_array_elements(p_escenas) as e
      where jsonb_typeof(e -> 'prompt') is distinct from 'string'
        or jsonb_typeof(e -> 'texto_voz') is distinct from 'string'
        or e ->> 'prompt' = '' or e ->> 'texto_voz' = '') then
    return jsonb_build_object('resultado', 'guion_invalido');
  end if;

  select * into v_anuncio from public.anuncio
  where id = p_anuncio_id and usuario_id = p_usuario_id for update;
  if not found then
    return jsonb_build_object('resultado', 'no_encontrado');
  end if;
  if v_anuncio.borrado_en is not null then
    return jsonb_build_object('resultado', 'en_papelera');
  end if;
  if v_anuncio.estado not in ('borrador', 'guion')
    or exists (
      select 1 from public.aprobacion
      where anuncio_id = p_anuncio_id and decision = 'aprobada' and motivo <> 'guion') then
    return jsonb_build_object('resultado', 'estado_no_admite');
  end if;

  delete from public.escena where anuncio_id = p_anuncio_id;
  insert into public.escena (usuario_id, anuncio_id, orden, prompt, texto_voz, efecto_sonido)
  select p_usuario_id, p_anuncio_id, e.orden, e.valor ->> 'prompt', e.valor ->> 'texto_voz',
    e.valor ->> 'efecto_sonido'
  from jsonb_array_elements(p_escenas) with ordinality as e (valor, orden);
  update public.anuncio set
    estado = 'guion', modelo_guion_usado = p_modelo_usado, error_mensaje = null
  where id = p_anuncio_id
  returning * into v_anuncio;
  return jsonb_build_object('resultado', 'ok', 'anuncio', to_jsonb(v_anuncio));
end $$;

create function public.publicar_version(
  p_usuario_id uuid,
  p_anuncio_id uuid,
  p_numero int,
  p_gancho text,
  p_ruta_mp4 text,
  p_duracion_s numeric
) returns jsonb language plpgsql set search_path = '' as $$
declare
  v_anuncio public.anuncio;
  v_version public.version;
begin
  if p_numero is null or p_numero < 1 or p_gancho is null or p_ruta_mp4 is null
    or p_duracion_s is null or p_duracion_s <= 0 or p_duracion_s >= 10000 then
    return jsonb_build_object('resultado', 'datos_invalidos');
  end if;
  select * into v_anuncio from public.anuncio
  where id = p_anuncio_id and usuario_id = p_usuario_id for update;
  if not found then
    return jsonb_build_object('resultado', 'no_encontrado');
  end if;
  select * into v_version from public.version
  where anuncio_id = p_anuncio_id and numero = p_numero;
  if found then
    return jsonb_build_object('resultado', 'ya_publicada', 'version', to_jsonb(v_version));
  end if;
  if v_anuncio.estado <> 'montando' then
    return jsonb_build_object('resultado', 'estado_no_admite');
  end if;

  insert into public.version (usuario_id, anuncio_id, numero, gancho, ruta_mp4, duracion_s)
  values (p_usuario_id, p_anuncio_id, p_numero, p_gancho, p_ruta_mp4, p_duracion_s)
  returning * into v_version;
  update public.anuncio set estado = 'listo' where id = p_anuncio_id;
  return jsonb_build_object('resultado', 'ok', 'version', to_jsonb(v_version));
end $$;

create function public.borrar_producto(p_usuario_id uuid, p_producto_id uuid)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_producto public.producto;
begin
  select * into v_producto from public.producto
  where id = p_producto_id and usuario_id = p_usuario_id for update;
  if not found then
    return jsonb_build_object('resultado', 'no_encontrado');
  end if;
  if v_producto.borrado_en is not null then
    return jsonb_build_object('resultado', 'ya_borrado', 'producto', to_jsonb(v_producto));
  end if;
  if exists (
    select 1 from public.anuncio
    where producto_id = p_producto_id and estado in ('en_fila', 'generando', 'montando')) then
    return jsonb_build_object('resultado', 'anuncios_en_marcha');
  end if;
  update public.producto set borrado_en = now() where id = p_producto_id
  returning * into v_producto;
  return jsonb_build_object('resultado', 'ok', 'producto', to_jsonb(v_producto));
end $$;

-- Solo service_role ejecuta (Postgres y Supabase dan execute a todos por defecto).
do $$
declare
  f regprocedure;
begin
  for f in
    select oid::regprocedure from pg_proc
    where pronamespace = 'public'::regnamespace and proname in (
      'gasto_cuenta', 'gasto_contado', 'revisar_topes', 'reservar_gasto', 'cerrar_gasto',
      'aprobar_guion', 'registrar_aprobacion', 'decidir_aprobacion', 'vencer_aprobacion',
      'arrancar_o_encolar', 'tomar_siguiente_en_fila', 'guardar_guion', 'publicar_version',
      'borrar_producto')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;
