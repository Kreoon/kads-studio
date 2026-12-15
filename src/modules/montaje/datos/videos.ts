// Lo que el montaje lee y escribe en la base y en Storage (masterplan/datos.md). Solo servidor.
import { createClient } from '@supabase/supabase-js'
import { leerEnvServidor } from '../../../shared/env.server'
import type { Alineacion } from '../../../../montaje/subtitulos'
import type { Database } from '../../../shared/supabase-tipos'

// La máquina descarga todo al arrancar; antes puede tardar unos minutos en instalarse.
const LECTURA_S = 3600

let cliente: ReturnType<typeof crear> | undefined

function crear() {
  const env = leerEnvServidor()
  return createClient<Database>(env.VITE_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  })
}

const base = () => (cliente ??= crear())

export async function leerAnuncio(usuarioId: string, anuncioId: string) {
  const { data, error } = await base()
    .from('anuncio')
    .select('estado, ruta_musica, escena (orden, texto_voz, duracion_s, alineacion, ruta_clip, ruta_audio, ruta_efecto)')
    .eq('id', anuncioId)
    .eq('usuario_id', usuarioId)
    .order('orden', { referencedTable: 'escena' })
    .single()
  if (error) throw error
  return {
    estado: data.estado,
    rutaMusica: data.ruta_musica,
    escenas: data.escena.map((e) => ({ ...e, alineacion: e.alineacion as unknown as Alineacion | null }))
  }
}

export async function firmarLectura(bucket: 'clips' | 'audios', ruta: string | null): Promise<string> {
  if (!ruta) throw new Error(`Falta una pieza en ${bucket}`)
  const { data, error } = await base().storage.from(bucket).createSignedUrl(ruta, LECTURA_S)
  if (error) throw error
  return data.signedUrl
}

/** Permite subir (o repetir la subida de) ese único archivo. */
export async function firmarSubida(ruta: string): Promise<string> {
  const { data, error } = await base().storage.from('videos').createSignedUploadUrl(ruta, { upsert: true })
  if (error) throw error
  return data.signedUrl
}

export async function publicarVersion(
  usuarioId: string,
  anuncioId: string,
  version: { numero: number; gancho: string; rutaMp4: string; duracionS: number }
) {
  const { data, error } = await base().rpc('publicar_version', {
    p_usuario_id: usuarioId,
    p_anuncio_id: anuncioId,
    p_numero: version.numero,
    p_gancho: version.gancho,
    p_ruta_mp4: version.rutaMp4,
    p_duracion_s: version.duracionS
  })
  if (error) throw error
  const { resultado } = data as { resultado: string }
  if (resultado !== 'ok' && resultado !== 'ya_publicada') {
    throw new Error(`No se pudo publicar la versión: ${resultado}`)
  }
}

export async function dejarEnError(usuarioId: string, anuncioId: string, mensaje: string) {
  const { error } = await base()
    .from('anuncio')
    .update({ estado: 'error', error_mensaje: mensaje })
    .eq('id', anuncioId)
    .eq('usuario_id', usuarioId)
    .eq('estado', 'montando')
  if (error) throw error
}
