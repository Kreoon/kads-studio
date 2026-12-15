// Lo que generacion lee y escribe en la base y en Storage (masterplan/datos.md). Solo servidor. La
// clave secreta salta RLS: cada consulta filtra por usuario_id. El gasto aquí solo se lee.
import { createClient } from '@supabase/supabase-js'
import { leerEnvServidor } from '../../../shared/env.server'
import type { Database } from '../../../shared/supabase-tipos'

// El proveedor descarga las referencias al recibir el pedido, que puede quedar en su cola.
const LECTURA_S = 3600

type Tablas = Database['public']['Tables']
export type Bucket = 'fotos' | 'clips' | 'audios'
export type Gasto = Tablas['gasto']['Row']
export type Escena = Pick<
  Tablas['escena']['Row'],
  | 'id' | 'orden' | 'prompt' | 'texto_voz' | 'efecto_sonido' | 'duracion_s' | 'estado'
  | 'ruta_imagen' | 'ruta_clip' | 'ruta_audio' | 'ruta_efecto'
>

let cliente: ReturnType<typeof crear> | undefined

function crear() {
  const env = leerEnvServidor()
  return createClient<Database>(env.VITE_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  })
}

const base = () => (cliente ??= crear())

export async function leer(usuarioId: string, anuncioId: string) {
  const anuncio = await base()
    .from('anuncio')
    .select('estilo, estado, borrado_en, ruta_musica, costo_aprobado_microusd, producto_id')
    .eq('id', anuncioId)
    .eq('usuario_id', usuarioId)
    .single()
  if (anuncio.error) throw anuncio.error
  const [producto, escenas, gastos, tareas, aprobaciones] = await Promise.all([
    base().from('producto').select('fotos').eq('id', anuncio.data.producto_id).eq('usuario_id', usuarioId).single(),
    base()
      .from('escena')
      .select('id, orden, prompt, texto_voz, efecto_sonido, duracion_s, estado, ruta_imagen, ruta_clip, ruta_audio, ruta_efecto')
      .eq('anuncio_id', anuncioId)
      .eq('usuario_id', usuarioId)
      .order('orden'),
    base().from('gasto').select('*').eq('anuncio_id', anuncioId).eq('usuario_id', usuarioId).order('creado_en'),
    base().from('tarea_apimart').select('clave_paso, ruta_storage').eq('anuncio_id', anuncioId).eq('usuario_id', usuarioId),
    base()
      .from('aprobacion')
      .select('motivo, decidida_en, desglose')
      .eq('anuncio_id', anuncioId)
      .eq('usuario_id', usuarioId)
      .eq('decision', 'aprobada')
  ])
  if (producto.error) throw producto.error
  if (escenas.error) throw escenas.error
  if (gastos.error) throw gastos.error
  if (tareas.error) throw tareas.error
  if (aprobaciones.error) throw aprobaciones.error
  return {
    anuncio: anuncio.data,
    fotos: producto.data.fotos,
    escenas: escenas.data,
    gastos: gastos.data,
    tareas: tareas.data,
    aprobaciones: aprobaciones.data
  }
}

/** Llamadas pagas de la cuenta que el proveedor está haciendo ahora, por concepto (GEN-006). */
export async function enVuelo(usuarioId: string): Promise<string[]> {
  const { data, error } = await base()
    .from('gasto')
    .select('concepto, anuncio!inner(estado)')
    .eq('usuario_id', usuarioId)
    .eq('estado', 'enviado')
    .eq('anuncio.estado', 'generando')
  if (error) throw error
  return data.map((fila) => fila.concepto)
}

export async function firmar(bucket: Bucket, ruta: string): Promise<string> {
  const { data, error } = await base().storage.from(bucket).createSignedUrl(ruta, LECTURA_S)
  if (error) throw error
  return data.signedUrl
}

/** Repetir la subida reemplaza el mismo archivo. */
export async function subir(bucket: Bucket, ruta: string, bytes: Uint8Array, tipoMime: string) {
  const { error } = await base().storage.from(bucket).upload(ruta, bytes, { contentType: tipoMime, upsert: true })
  if (error) throw error
}

export async function guardarEscena(usuarioId: string, escenaId: string, cambios: Tablas['escena']['Update']) {
  const { error } = await base().from('escena').update(cambios).eq('id', escenaId).eq('usuario_id', usuarioId)
  if (error) throw error
}

export async function guardarProgreso(usuarioId: string, anuncioId: string, progreso: number) {
  const { error } = await base().from('anuncio').update({ progreso }).eq('id', anuncioId).eq('usuario_id', usuarioId)
  if (error) throw error
}

export async function guardarMusica(usuarioId: string, anuncioId: string, ruta: string) {
  const { error } = await base()
    .from('anuncio')
    .update({ ruta_musica: ruta, proveedor_musica: 'apimart' })
    .eq('id', anuncioId)
    .eq('usuario_id', usuarioId)
  if (error) throw error
}

/** Si la tarea de ese paso ya estaba anotada, no cambia nada. */
export async function anotarTarea(tarea: Tablas['tarea_apimart']['Insert']) {
  const { error } = await base()
    .from('tarea_apimart')
    .upsert(tarea, { onConflict: 'clave_paso', ignoreDuplicates: true })
  if (error) throw error
}

export async function cambiarTarea(usuarioId: string, clavePaso: string, cambios: Tablas['tarea_apimart']['Update']) {
  const { error } = await base()
    .from('tarea_apimart')
    .update(cambios)
    .eq('clave_paso', clavePaso)
    .eq('usuario_id', usuarioId)
  if (error) throw error
}
