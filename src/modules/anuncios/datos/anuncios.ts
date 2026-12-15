// Lo que Mis anuncios lee y escribe (masterplan/datos.md). Solo servidor. La clave secreta salta RLS:
// cada consulta filtra por usuario_id.
import { createClient } from '@supabase/supabase-js'
import { leerEnvServidor } from '../../../shared/env.server'
import type { Database, Json } from '../../../shared/supabase-tipos'

type Cambios = Database['public']['Tables']['anuncio']['Update']

const COLUMNAS =
  'id, producto_id, estilo, estado, progreso, costo_estimado_microusd, costo_aprobado_microusd, costo_real_microusd, error_mensaje, creado_en, actualizado_en, borrado_en, purgado_en, workflow_run_id'
const EN_MARCHA = '("en_fila","generando","montando")'

let cliente: ReturnType<typeof crear> | undefined

function crear() {
  const env = leerEnvServidor()
  return createClient<Database>(env.VITE_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  })
}

const base = () => (cliente ??= crear())

export async function leer(usuarioId: string, anuncioId: string) {
  const { data, error } = await base()
    .from('anuncio')
    .select(COLUMNAS)
    .eq('id', anuncioId)
    .eq('usuario_id', usuarioId)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function cuantasEscenas(usuarioId: string, anuncioId: string): Promise<number> {
  const { count, error } = await base()
    .from('escena')
    .select('id', { count: 'exact', head: true })
    .eq('anuncio_id', anuncioId)
    .eq('usuario_id', usuarioId)
  if (error) throw error
  return count ?? 0
}

export async function productoVivo(usuarioId: string, productoId: string): Promise<boolean> {
  const { data, error } = await base()
    .from('producto')
    .select('borrado_en')
    .eq('id', productoId)
    .eq('usuario_id', usuarioId)
    .maybeSingle()
  if (error) throw error
  return data !== null && data.borrado_en === null
}

/** Falso si el anuncio ya no estaba en `desde`: otro toque llegó primero. */
export async function cambiarDesde(usuarioId: string, anuncioId: string, desde: string, cambios: Cambios) {
  const { data, error } = await base()
    .from('anuncio')
    .update(cambios)
    .eq('id', anuncioId)
    .eq('usuario_id', usuarioId)
    .eq('estado', desde)
    .is('borrado_en', null)
    .select('id')
  if (error) throw error
  return data.length === 1
}

/** La condición va en el mismo `update`: un anuncio que acaba de arrancar no se va a la papelera. */
export async function aPapelera(usuarioId: string, anuncioId: string) {
  const { error } = await base()
    .from('anuncio')
    .update({ borrado_en: new Date().toISOString() })
    .eq('id', anuncioId)
    .eq('usuario_id', usuarioId)
    .is('borrado_en', null)
    .not('estado', 'in', EN_MARCHA)
  if (error) throw error
}

export async function sacarDePapelera(usuarioId: string, anuncioId: string, desde: string) {
  const { error } = await base()
    .from('anuncio')
    .update({ borrado_en: null })
    .eq('id', anuncioId)
    .eq('usuario_id', usuarioId)
    .is('purgado_en', null)
    .gt('borrado_en', desde)
  if (error) throw error
}

/** El «sí» pendiente de lo que falta: deja el anuncio en `por_aprobar`. */
export async function pedirReanudar(usuarioId: string, anuncioId: string, totalMicrousd: number, desglose: Json & object) {
  const { data, error } = await base().rpc('registrar_aprobacion', {
    p_usuario_id: usuarioId,
    p_anuncio_id: anuncioId,
    p_motivo: 'reanudar',
    p_costo_estimado_microusd: totalMicrousd,
    p_desglose: desglose
  })
  if (error) throw error
  return (data as { resultado: string }).resultado
}

export async function version(usuarioId: string, versionId: string) {
  const { data, error } = await base()
    .from('version')
    .select('ruta_mp4, creado_en, archivo_borrado_en')
    .eq('id', versionId)
    .eq('usuario_id', usuarioId)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function imagenesDe(usuarioId: string, anuncioId: string) {
  const { data, error } = await base()
    .from('escena')
    .select('orden, ruta_imagen')
    .eq('anuncio_id', anuncioId)
    .eq('usuario_id', usuarioId)
    .order('orden')
  if (error) throw error
  return data
}

export async function firmar(bucket: 'clips' | 'videos', ruta: string, segundos: number, descargarComo?: string) {
  const { data, error } = await base()
    .storage.from(bucket)
    .createSignedUrl(ruta, segundos, descargarComo ? { download: descargarComo } : undefined)
  if (error) throw error
  return data.signedUrl
}
