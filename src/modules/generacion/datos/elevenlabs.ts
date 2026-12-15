// Cliente de ElevenLabs: voz con tiempos por carácter y efectos (GEN-008 y GEN-012).
// Formas tomadas de elevenlabs.io/docs el 2026-12-14. SIN CONTRASTAR con una respuesta real.
// Sin el SDK: sus reintentos automáticos podrían cobrar dos veces.
// Gasto real solo con MODO_PRUEBA=0; si no, responde con audio de muestra generado aquí.
import { Buffer } from 'node:buffer'
import { ErrorProveedor, HZ_MUESTRA, wav, type TipoError } from './apimart'
import grabaciones from './grabaciones/elevenlabs.json' with { type: 'json' }

const BASE = 'https://api.elevenlabs.io/v1'
const LIMITE_MS = 60_000
const FORMATO = 'mp3_44100_128'

export const MODELOS_ELEVENLABS = {
  voz: 'eleven_multilingual_v2',
  efecto: 'eleven_text_to_sound_v3'
} as const

/** Misma forma que usa el montaje para los subtítulos. */
export type Alineacion = { letras: string[]; inicios_s: number[]; fines_s: number[] }

type Recibo = {
  /** `character-cost` de la respuesta; null si no vino. */
  caracteresCobrados: number | null
  requestId: string | null
}

export type Efecto = Recibo & { audio: Uint8Array; tipoMime: 'audio/mpeg' | 'audio/wav' }
export type Voz = Efecto & { duracion_s: number; alineacion: Alineacion }

const enPrueba = () => process.env.MODO_PRUEBA !== '0'

const fallo = (tipo: TipoError, estado: number | null = null) =>
  new ErrorProveedor('elevenlabs', tipo, estado)

const recibo = (cabeceras: Headers): Recibo => {
  const costo = cabeceras.get('character-cost')
  return {
    caracteresCobrados: costo === null ? null : Number(costo),
    requestId: cabeceras.get('request-id')
  }
}

// Toda llamada cuesta: sin una respuesta clara no se sabe si se cobró.
async function pedir(ruta: string, cuerpo: object) {
  const clave = process.env.ELEVENLABS_API_KEY
  if (!clave) throw fallo('clave')
  let respuesta: Response
  let datos: Uint8Array
  try {
    respuesta = await fetch(`${BASE}${ruta}?output_format=${FORMATO}`, {
      method: 'POST',
      headers: { 'xi-api-key': clave, 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
      signal: AbortSignal.timeout(LIMITE_MS)
    })
    datos = new Uint8Array(await respuesta.arrayBuffer())
  } catch {
    throw fallo('incierto')
  }
  const { status } = respuesta
  if (status === 401 || status === 403) throw fallo('clave', status)
  if (status === 402) throw fallo('saldo', status)
  if (status === 429) throw fallo('espera', status)
  if (status >= 500) throw fallo('incierto', status)
  if (!respuesta.ok) throw fallo('falla', status)
  return { datos, cabeceras: respuesta.headers }
}

type RespuestaVoz = {
  audio_base64?: string
  alignment?: {
    characters: string[]
    character_start_times_seconds: number[]
    character_end_times_seconds: number[]
  } | null
}

export async function generarVoz({
  texto,
  vozId,
  modelo = MODELOS_ELEVENLABS.voz
}: {
  texto: string
  vozId?: string
  modelo?: string
}): Promise<Voz> {
  if (enPrueba()) return vozDeMuestra(texto)
  const voz = vozId ?? process.env.ELEVENLABS_VOCES?.split(',')[0]?.trim()
  if (!voz) throw fallo('falla')
  const { datos, cabeceras } = await pedir(`/text-to-speech/${encodeURIComponent(voz)}/with-timestamps`, {
    text: texto,
    model_id: modelo
  })
  let respuesta: RespuestaVoz
  try {
    respuesta = JSON.parse(new TextDecoder().decode(datos)) as RespuestaVoz
  } catch {
    throw fallo('incierto')
  }
  const { audio_base64, alignment } = respuesta
  if (!audio_base64 || !alignment?.characters.length) throw fallo('incierto')
  const fines_s = alignment.character_end_times_seconds
  return {
    audio: Buffer.from(audio_base64, 'base64'),
    tipoMime: 'audio/mpeg',
    duracion_s: fines_s[fines_s.length - 1],
    alineacion: { letras: alignment.characters, inicios_s: alignment.character_start_times_seconds, fines_s },
    ...recibo(cabeceras)
  }
}

export async function generarEfecto({
  texto,
  duracion_s = 2
}: {
  texto: string
  duracion_s?: number
}): Promise<Efecto> {
  const segundos = Math.min(30, Math.max(0.5, duracion_s))
  if (enPrueba()) {
    return {
      audio: efectoDeMuestra(segundos),
      tipoMime: 'audio/wav',
      ...recibo(new Headers(grabaciones.efecto.cabeceras))
    }
  }
  const { datos, cabeceras } = await pedir('/sound-generation', {
    text: texto,
    model_id: MODELOS_ELEVENLABS.efecto,
    duration_seconds: segundos
  })
  return { audio: datos, tipoMime: 'audio/mpeg', ...recibo(cabeceras) }
}

// ---------- Audio de muestra del modo prueba ----------

const redondo = (segundos: number) => Number(segundos.toFixed(3))

// Un tono por letra y silencio en los espacios: la sincronía de los subtítulos se comprueba de oído.
function vozDeMuestra(texto: string): Voz {
  const alineacion: Alineacion = { letras: [...texto], inicios_s: [], fines_s: [] }
  let t = 0.15
  for (const letra of alineacion.letras) {
    const largo = /[.!?]/.test(letra) ? 0.32 : /[,;:]/.test(letra) ? 0.2 : letra === ' ' ? 0.06 : 0.065
    alineacion.inicios_s.push(redondo(t))
    t = redondo(t + largo)
    alineacion.fines_s.push(t)
  }
  const duracion_s = redondo(t + 0.25)
  const muestras = new Float32Array(Math.round(duracion_s * HZ_MUESTRA))
  alineacion.letras.forEach((letra, i) => {
    if (!/[\p{L}\p{N}]/u.test(letra)) return
    const tono = 150 + (letra.toLowerCase().charCodeAt(0) % 12) * 9
    const desde = Math.round(alineacion.inicios_s[i] * HZ_MUESTRA)
    const total = Math.round((alineacion.fines_s[i] - alineacion.inicios_s[i]) * HZ_MUESTRA)
    for (let j = 0; j < total; j++) {
      const envolvente = Math.sin((Math.PI * j) / total)
      muestras[desde + j] = 0.4 * envolvente * Math.sin((2 * Math.PI * tono * j) / HZ_MUESTRA)
    }
  })
  return {
    audio: wav(muestras),
    tipoMime: 'audio/wav',
    duracion_s,
    alineacion,
    ...recibo(new Headers(grabaciones.voz.cabeceras))
  }
}

// Un soplido que sube y baja.
function efectoDeMuestra(segundos: number): Uint8Array {
  const total = Math.round(segundos * HZ_MUESTRA)
  let semilla = 7
  return wav(
    Float32Array.from({ length: total }, (_, i) => {
      semilla = (semilla * 16_807) % 2_147_483_647
      return (semilla / 2_147_483_647 - 0.5) * 0.6 * Math.sin((Math.PI * i) / total) ** 2
    })
  )
}
