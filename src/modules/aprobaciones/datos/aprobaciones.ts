// Aprobaciones en la base (masterplan/datos.md › aprobacion). Solo servidor. La clave secreta salta
// RLS: cada consulta filtra por usuario_id.
import { createClient } from '@supabase/supabase-js'
import { leerEnvServidor } from '../../../shared/env.server'
import type { Database, Json } from '../../../shared/supabase-tipos'

export type FilaAprobacion = Database['public']['Tables']['aprobacion']['Row']

export type RespuestaAprobacion = {
  resultado: string
  aprobacion?: FilaAprobacion
  /** Solo con `costo_cambio`: el costo vigente. */
  costo_estimado_microusd?: number
}

let cliente: ReturnType<typeof crear> | undefined

function crear() {
  const env = leerEnvServidor()
  return createClient<Database>(env.VITE_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  })
}

const base = () => (cliente ??= crear())

/** Lo que hace falta para cotizar: el estilo, lo que costó el guion y las escenas guardadas. */
export async function paraCotizar(usuarioId: string, anuncioId: string) {
  const anuncio = await base()
    .from('anuncio')
    .select('estilo, costo_real_microusd')
    .eq('id', anuncioId)
    .eq('usuario_id', usuarioId)
    .single()
  if (anuncio.error) throw anuncio.error
  const escenas = await base()
    .from('escena')
    .select('texto_voz, efecto_sonido')
    .eq('anuncio_id', anuncioId)
    .eq('usuario_id', usuarioId)
    .order('orden')
  if (escenas.error) throw escenas.error
  return { ...anuncio.data, escenas: escenas.data }
}

/** La última aprobación que no es la del guion: si hay una pendiente, es esa. */
export async function ultimaDeGeneracion(usuarioId: string, anuncioId: string) {
  const { data, error } = await base()
    .from('aprobacion')
    .select('id, decision, expira_en')
    .eq('anuncio_id', anuncioId)
    .eq('usuario_id', usuarioId)
    .neq('motivo', 'guion')
    .order('creado_en', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function anotarHook(usuarioId: string, aprobacionId: string, hookToken: string) {
  const { error } = await base()
    .from('aprobacion')
    .update({ hook_token: hookToken })
    .eq('id', aprobacionId)
    .eq('usuario_id', usuarioId)
    .eq('decision', 'pendiente')
  if (error) throw error
}

export async function registrarInicial(
  usuarioId: string,
  anuncioId: string,
  totalMicrousd: number,
  desglose: Json & object,
  hookToken: string
) {
  const { data, error } = await base().rpc('registrar_aprobacion', {
    p_usuario_id: usuarioId,
    p_anuncio_id: anuncioId,
    p_motivo: 'generacion_inicial',
    p_costo_estimado_microusd: totalMicrousd,
    p_desglose: desglose,
    p_hook_token: hookToken
  })
  if (error) throw error
  return data as unknown as RespuestaAprobacion
}

export async function decidir(
  usuarioId: string,
  aprobacionId: string,
  decision: 'aprobada' | 'rechazada',
  costoMostradoMicrousd: number,
  topes: { diario: number; mensual: number }
) {
  const { data, error } = await base().rpc('decidir_aprobacion', {
    p_usuario_id: usuarioId,
    p_aprobacion_id: aprobacionId,
    p_decision: decision,
    p_costo_mostrado_microusd: costoMostradoMicrousd,
    p_tope_diario_microusd: topes.diario,
    p_tope_mensual_microusd: topes.mensual
  })
  if (error) throw error
  return data as unknown as RespuestaAprobacion
}

/** No hace nada si ya se decidió o si el plazo aún no pasó. */
export async function vencer(usuarioId: string, aprobacionId: string) {
  const { error } = await base().rpc('vencer_aprobacion', {
    p_usuario_id: usuarioId,
    p_aprobacion_id: aprobacionId
  })
  if (error) throw error
}

export async function anotarRun(usuarioId: string, anuncioId: string, runId: string) {
  const { error } = await base()
    .from('anuncio')
    .update({ workflow_run_id: runId })
    .eq('id', anuncioId)
    .eq('usuario_id', usuarioId)
  if (error) throw error
}
