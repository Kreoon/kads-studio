// Cambios de estado de un anuncio en la base: la fila de 10 (ANU-006) y los pasos que da su run.
// Solo servidor. La clave secreta salta RLS: cada consulta filtra por usuario_id. Todos se pueden
// repetir sin cambiar el resultado.
import { createClient } from '@supabase/supabase-js'
import { leerEnvServidor } from '../../../shared/env.server'
import type { Database } from '../../../shared/supabase-tipos'

let cliente: ReturnType<typeof crear> | undefined

function crear() {
  const env = leerEnvServidor()
  return createClient<Database>(env.VITE_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  })
}

const base = () => (cliente ??= crear())

/** `estado` falta cuando la base no deja ponerlo en marcha; `resultado` dice por qué. */
export type Turno = { resultado: string; estado?: string }

/** Con el «sí» dado: `generando` si hay lugar, si no `en_fila`. Si ya está en marcha, no cambia. */
export async function arrancarOEncolar(usuarioId: string, anuncioId: string): Promise<Turno> {
  const { data, error } = await base().rpc('arrancar_o_encolar', {
    p_usuario_id: usuarioId,
    p_anuncio_id: anuncioId
  })
  if (error) throw error
  const { resultado, anuncio } = data as unknown as { resultado: string; anuncio?: { estado: string } }
  return { resultado, estado: anuncio?.estado }
}

/** Pasa a `generando` el que más lleva esperando, si hay lugar. Devuelve su id. */
export async function tomarSiguiente(usuarioId: string): Promise<string | null> {
  const { data, error } = await base().rpc('tomar_siguiente_en_fila', { p_usuario_id: usuarioId })
  if (error) throw error
  const { anuncio } = data as unknown as { anuncio?: { id: string } }
  return anuncio?.id ?? null
}

export async function estadoDe(usuarioId: string, anuncioId: string): Promise<string> {
  const { data, error } = await base()
    .from('anuncio')
    .select('estado')
    .eq('id', anuncioId)
    .eq('usuario_id', usuarioId)
    .single()
  if (error) throw error
  return data.estado
}

async function cambiar(
  usuarioId: string,
  anuncioId: string,
  desde: string[],
  cambios: Database['public']['Tables']['anuncio']['Update']
) {
  const { error } = await base()
    .from('anuncio')
    .update(cambios)
    .eq('id', anuncioId)
    .eq('usuario_id', usuarioId)
    .in('estado', desde)
  if (error) throw error
}

export const pasarAMontar = (usuarioId: string, anuncioId: string) =>
  cambiar(usuarioId, anuncioId, ['generando'], { estado: 'montando', progreso: 90 })

export const completar = (usuarioId: string, anuncioId: string) =>
  cambiar(usuarioId, anuncioId, ['listo'], { progreso: 100 })

export const dejarEnError = (usuarioId: string, anuncioId: string, mensaje: string) =>
  cambiar(usuarioId, anuncioId, ['generando', 'montando'], { estado: 'error', error_mensaje: mensaje })
