// Precios de los proveedores en micro-USD (millonésimas de dólar), con su fuente y la fecha de la
// consulta. Son de lectura web: confirmarlos antes de producción.

const APIMART = 'masterplan/evidencia/verificacion-apimart.md'
const ELEVENLABS = 'masterplan/evidencia/verificacion-elevenlabs.md'
const VERCEL = 'masterplan/evidencia/verificacion-vercel.md §3'
const FECHA = '2026-12-14'

export type Precio = { microusd: number; unidad: string; fuente: string; fecha: string }

/** Modelo de APIMart o ElevenLabs que se usa para cada pieza (masterplan/arquitectura.md). */
export const MODELOS_PIEZA = {
  imagen: 'gpt-image-2.5-ext',
  videoHablado: 'skyreels-v4-std',
  video: 'gemini-omni-1.2-flash',
  voz: 'eleven_multilingual_v2',
  efecto: 'eleven_text_to_sound_v3',
  musica: 'suno'
} as const

export const PRECIOS: Record<string, Precio> = {
  'gpt-image-2.5-ext': { microusd: 30_000, unidad: 'imagen 2K', fuente: `${APIMART} §1`, fecha: FECHA },
  'skyreels-v4-std': { microusd: 112_000, unidad: 'segundo 720p', fuente: `${APIMART} §2`, fecha: FECHA },
  'gemini-omni-1.2-flash': { microusd: 60_000, unidad: 'segundo 720p', fuente: `${APIMART} §1`, fecha: FECHA },
  eleven_multilingual_v2: { microusd: 80, unidad: 'carácter', fuente: `${ELEVENLABS} §1`, fecha: FECHA },
  // El costo real por efecto no está verificado: es el presupuesto que fija la evidencia.
  eleven_text_to_sound_v3: { microusd: 40_000, unidad: 'efecto', fuente: `${ELEVENLABS} §2`, fecha: FECHA },
  suno: { microusd: 50_000, unidad: 'pedido', fuente: `${APIMART} §4`, fecha: FECHA },
  // Alternos (GEN-005): solo se usan con un «sí» nuevo.
  'gpt-image-2.5-ext@sunburst': { microusd: 30_000, unidad: 'imagen 2K', fuente: `${APIMART} §1`, fecha: FECHA },
  'gemini-omni-1.1-flash': { microusd: 88_000, unidad: 'segundo 720p', fuente: `${APIMART} §1`, fecha: FECHA },
  'eleven_flash_v2_5': { microusd: 40, unidad: 'carácter', fuente: `${ELEVENLABS} §1`, fecha: FECHA }
}

/** Precio por token; en USD por millón de tokens es el mismo número. */
export type PrecioTexto = { entrada: number; salida: number; fuente: string; fecha: string }

export const PRECIOS_TEXTO: Record<string, PrecioTexto> = {
  'anthropic/claude-sonnet-5.5': { entrada: 2, salida: 10, fuente: VERCEL, fecha: FECHA },
  'openai/gpt-6.2-sol': { entrada: 2, salida: 10, fuente: VERCEL, fecha: FECHA },
  'spacexai/grok-4.7': { entrada: 2, salida: 6, fuente: VERCEL, fecha: FECHA },
  'google/gemini-4-hydrogen': { entrada: 1.5, salida: 7.5, fuente: VERCEL, fecha: FECHA }
}
