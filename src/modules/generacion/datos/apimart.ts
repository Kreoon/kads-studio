// Cliente de APIMart: imagen, video y música (GEN-008, 009, 010 y 013).
// Formas tomadas de docs.apimart.ai el 2026-12-14. SIN CONTRASTAR con una respuesta real.
// Gasto real solo con MODO_PRUEBA=0; si no, responde con las grabaciones SINTÉTICAS y archivos
// de muestra generados aquí.
import { Buffer } from 'node:buffer'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { crc32, deflateSync } from 'node:zlib'
import grabaciones from './grabaciones/apimart.json' with { type: 'json' }

const BASE = 'https://api.apimart.ai/v1'
const LIMITE_MS = 60_000

export const MODELOS_APIMART = {
  imagen: 'gpt-image-2.5-ext',
  video: 'gemini-omni-1.2-flash',
  videoHablado: 'skyreels-v4-std',
  musica: 'suno'
} as const

export type TipoTarea = 'imagen' | 'video' | 'musica'

/**
 * `espera`: reintentar luego, no cuenta como falla. `incierto`: no se sabe si se cobró; no reenviar.
 * Los demás constan como no cobrados.
 */
export type TipoError = 'espera' | 'contenido' | 'clave' | 'saldo' | 'falla' | 'incierto'

const MENSAJES: Record<TipoError, string> = {
  espera: 'El proveedor pide esperar.',
  contenido: 'El proveedor rechazó el contenido.',
  clave: 'La clave del proveedor falta o no sirve.',
  saldo: 'No hay saldo en el proveedor.',
  falla: 'El proveedor no pudo hacer el pedido.',
  incierto: 'No se sabe si el pedido llegó al proveedor.'
}

/** Nunca lleva el cuerpo de la respuesta ni la clave: puede ir a los registros. */
export class ErrorProveedor extends Error {
  readonly proveedor: 'apimart' | 'elevenlabs'
  readonly tipo: TipoError
  readonly estado: number | null
  readonly reintentarEn_s: number | null

  constructor(
    proveedor: 'apimart' | 'elevenlabs',
    tipo: TipoError,
    estado: number | null = null,
    reintentarEn_s: number | null = null
  ) {
    super(`${proveedor}: ${MENSAJES[tipo]}${estado ? ` (HTTP ${estado})` : ''}`)
    this.name = 'ErrorProveedor'
    this.proveedor = proveedor
    this.tipo = tipo
    this.estado = estado
    this.reintentarEn_s = reintentarEn_s
  }
}

const esContenido = (texto: string) =>
  /moderat|content.?policy|sensitive|nsfw|safety|contenido|pol[ií]tica/i.test(texto)

const enPrueba = () => process.env.MODO_PRUEBA !== '0'

const fallo = (tipo: TipoError, estado: number | null = null, reintentar: number | null = null) =>
  new ErrorProveedor('apimart', tipo, estado, reintentar)

// Un POST cuesta: sin una respuesta clara pudo haberse cobrado. Un GET es gratis y se repite.
async function pedir(ruta: string, cuerpo?: object): Promise<unknown> {
  const clave = process.env.APIMART_API_KEY
  if (!clave) throw fallo('clave')
  const dudoso: TipoError = cuerpo ? 'incierto' : 'espera'
  let respuesta: Response
  let datos: unknown
  try {
    respuesta = await fetch(`${BASE}${ruta}`, {
      method: cuerpo ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json' },
      body: cuerpo && JSON.stringify(cuerpo),
      signal: AbortSignal.timeout(LIMITE_MS)
    })
    datos = await respuesta.json().catch(() => null)
  } catch {
    throw fallo(dudoso)
  }
  const { status, headers } = respuesta
  if (status === 429) throw fallo('espera', status, Number(headers.get('retry-after')) || null)
  if (status === 401 || status === 403) throw fallo('clave', status)
  if (status === 402) throw fallo('saldo', status)
  if (status >= 500) throw fallo(dudoso, status)
  if (!respuesta.ok) {
    const { error } = (datos ?? {}) as { error?: { message?: string; type?: string } }
    throw fallo(esContenido(`${error?.type} ${error?.message}`) ? 'contenido' : 'falla', status)
  }
  if (datos === null) throw fallo(dudoso, status)
  return datos
}

async function crear(
  tipo: TipoTarea,
  ruta: string,
  cuerpo: { model: string } & Record<string, unknown>,
  segundos = 0
) {
  const datos = (enPrueba() ? grabaciones.crear : await pedir(ruta, cuerpo)) as {
    data?: { task_id?: string }[]
  }
  const id = datos.data?.[0]?.task_id
  if (!id) throw fallo('incierto')
  // En prueba el identificador guarda lo necesario para consultar desde otra instancia.
  const taskId = enPrueba() ? `${id}-${tipo}-${segundos}-${crypto.randomUUID()}` : id
  return { taskId, modelo: cuerpo.model }
}

const conFotos = (fotos: string[], maximo: number) => {
  if (fotos.length === 0) throw new Error('Falta al menos una foto del producto como referencia.')
  return fotos.slice(0, maximo)
}

const entre = (valor: number, minimo: number, maximo: number) =>
  Math.min(maximo, Math.max(minimo, Math.ceil(valor)))

export async function crearImagen({
  prompt,
  fotos,
  version = 'flare'
}: {
  prompt: string
  fotos: string[]
  version?: string
}) {
  return crear('imagen', '/images/generations', {
    model: MODELOS_APIMART.imagen,
    version,
    prompt,
    size: '9:16',
    resolution: '2K',
    n: 1,
    image_urls: conFotos(fotos, 16)
  })
}

/**
 * `escenaUrl` es la imagen generada de la escena: sin voz es el primer cuadro del clip; hablada es una
 * referencia más, porque SkyReels no admite primer cuadro junto con `ref_images`.
 * Con `vozUrl` la escena es hablada: SkyReels sincroniza los labios con ese audio (hasta 15 s).
 * `personajeUrl` es quien habla; sin él, las fotos hacen de sujeto. El proveedor debe poder
 * descargar los enlaces (firmados).
 */
export async function crearClip({
  prompt,
  fotos,
  duracion_s,
  vozUrl,
  personajeUrl,
  escenaUrl,
  modelo = MODELOS_APIMART.video
}: {
  prompt: string
  fotos: string[]
  duracion_s: number
  vozUrl?: string
  personajeUrl?: string
  escenaUrl?: string
  /** Solo sin voz: el video con labios no tiene otro modelo. */
  modelo?: string
}) {
  const duration = entre(duracion_s, 3, 15)
  const comunes = { duration, resolution: '720p', aspect_ratio: '9:16' }
  if (!vozUrl) {
    // gemini-omni-1.1-flash no admite `duration`.
    const medidas = modelo === 'gemini-omni-1.1-flash' ? { resolution: '720p', aspect_ratio: '9:16' } : comunes
    // El primer cuadro cuenta dentro de las 10 imágenes.
    const referencias = escenaUrl
      ? { first_frame_image: escenaUrl, image_urls: conFotos(fotos, 9) }
      : { image_urls: conFotos(fotos, 10) }
    const cuerpo = { model: modelo, prompt, ...medidas, ...referencias }
    return crear('video', '/videos/generations', cuerpo, duration)
  }
  const producto = conFotos(fotos, 5)
  const actor = {
    tag: '@Actor-1',
    type: 'image',
    image_urls: personajeUrl ? [personajeUrl] : producto,
    audio_url: vozUrl
  }
  const cuerpo = {
    model: MODELOS_APIMART.videoHablado,
    prompt:
      `@Actor-1 habla a cámara${personajeUrl ? ' y muestra @Producto-1' : ''}` +
      `${escenaUrl ? ', con la composición de @Escena-1' : ''}. ${prompt}`,
    ...comunes,
    // Hasta 3 sujetos.
    ref_images: [
      actor,
      ...(personajeUrl ? [{ tag: '@Producto-1', type: 'image', image_urls: producto }] : []),
      ...(escenaUrl ? [{ tag: '@Escena-1', type: 'image', image_urls: [escenaUrl] }] : [])
    ]
  }
  return crear('video', '/videos/generations', cuerpo, duration)
}

export async function crearMusica({ prompt, duracion_s }: { prompt: string; duracion_s: number }) {
  const duration = entre(duracion_s, 10, 360)
  const cuerpo = {
    model: MODELOS_APIMART.musica,
    version: 'v6',
    custom: true,
    instrumental: true,
    title: 'Fondo del anuncio',
    style: prompt,
    duration
  }
  return crear('musica', '/music/generations', cuerpo, duration)
}

export type EstadoTarea =
  | { estado: 'en_proceso' }
  | { estado: 'terminada'; url: string; expiraEn: number | null; costoMicrousd: number | null }
  | { estado: 'fallida'; motivo: 'contenido' | 'falla' }

type Archivo = { url?: string[]; expires_at?: number }
type Consulta = {
  data?: {
    status?: string
    cost?: number
    error?: { message?: string; type?: string }
    result?: { images?: Archivo[]; videos?: Archivo[]; music?: { audio_url?: string }[] }
  }
}

export async function consultar(taskId: string, tipo: TipoTarea): Promise<EstadoTarea> {
  const ruta = `${tipo === 'musica' ? '/music' : ''}/tasks/${encodeURIComponent(taskId)}?language=es`
  const { data } = (enPrueba() ? grabaciones[tipo] : await pedir(ruta)) as Consulta
  if (data?.status === 'failed' || data?.status === 'cancelled') {
    const motivo = esContenido(`${data.error?.type} ${data.error?.message}`) ? 'contenido' : 'falla'
    return { estado: 'fallida', motivo }
  }
  if (data?.status !== 'completed') return { estado: 'en_proceso' }
  const archivo = tipo === 'imagen' ? data.result?.images?.[0] : data.result?.videos?.[0]
  const url = tipo === 'musica' ? data.result?.music?.[0]?.audio_url : archivo?.url?.[0]
  if (!url) throw fallo('falla')
  return {
    estado: 'terminada',
    url: enPrueba() ? `${url}?s=${Number(taskId.split('-')[2]) || 0}` : url,
    expiraEn: archivo?.expires_at ?? null,
    costoMicrousd: typeof data.cost === 'number' ? Math.ceil(Number((data.cost * 1e6).toFixed(3))) : null
  }
}

/** Trae el resultado para copiarlo a Storage (GEN-009). Al servidor de archivos no va la clave. */
export async function descargar(url: string): Promise<{ bytes: Uint8Array; tipoMime: string }> {
  if (enPrueba()) return muestra(url)
  let respuesta: Response
  let bytes: Uint8Array
  try {
    respuesta = await fetch(url, { signal: AbortSignal.timeout(LIMITE_MS) })
    bytes = new Uint8Array(await respuesta.arrayBuffer())
  } catch {
    throw fallo('espera')
  }
  const { status } = respuesta
  if (!respuesta.ok) throw fallo(status === 429 || status >= 500 ? 'espera' : 'falla', status)
  return { bytes, tipoMime: respuesta.headers.get('content-type') ?? 'application/octet-stream' }
}

// ---------- Archivos de muestra del modo prueba ----------

export const HZ_MUESTRA = 22_050

/** WAV mono de 16 bits. */
export function wav(muestras: Float32Array): Uint8Array {
  const datos = Buffer.alloc(muestras.length * 2)
  muestras.forEach((m, i) => datos.writeInt16LE(Math.round(Math.max(-1, Math.min(1, m)) * 32_767), i * 2))
  const cabecera = Buffer.alloc(44)
  cabecera.write('RIFF', 0)
  cabecera.writeUInt32LE(36 + datos.length, 4)
  cabecera.write('WAVEfmt ', 8)
  cabecera.writeUInt32LE(16, 16)
  cabecera.writeUInt16LE(1, 20)
  cabecera.writeUInt16LE(1, 22)
  cabecera.writeUInt32LE(HZ_MUESTRA, 24)
  cabecera.writeUInt32LE(HZ_MUESTRA * 2, 28)
  cabecera.writeUInt16LE(2, 32)
  cabecera.writeUInt16LE(16, 34)
  cabecera.write('data', 36)
  cabecera.writeUInt32LE(datos.length, 40)
  return Buffer.concat([cabecera, datos])
}

const bloque = (tipo: string, datos: Buffer) => {
  const cuerpo = Buffer.concat([Buffer.from(tipo), datos])
  const salida = Buffer.alloc(cuerpo.length + 8)
  salida.writeUInt32BE(datos.length, 0)
  cuerpo.copy(salida, 4)
  salida.writeUInt32BE(crc32(cuerpo), cuerpo.length + 4)
  return salida
}

// Imagen 720×1280: un degradado con un recuadro claro donde iría el producto.
function pngDeMuestra(): Uint8Array {
  const [ancho, alto] = [720, 1280]
  const filas = Buffer.alloc((ancho * 3 + 1) * alto)
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const producto = x > 210 && x < 510 && y > 420 && y < 900
      const color = producto ? [243, 238, 227] : [40 + (y * 120) / alto, 70, 150 - (y * 90) / alto]
      filas.set(color, y * (ancho * 3 + 1) + 1 + x * 3)
    }
  }
  const cabecera = Buffer.alloc(13)
  cabecera.writeUInt32BE(ancho, 0)
  cabecera.writeUInt32BE(alto, 4)
  cabecera.set([8, 2, 0, 0, 0], 8)
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    bloque('IHDR', cabecera),
    bloque('IDAT', deflateSync(filas)),
    bloque('IEND', Buffer.alloc(0))
  ])
}

// La imagen quieta repetida, con el ffmpeg que trae Remotion. Se carga solo en modo prueba.
async function mp4DeMuestra(segundos: number): Promise<Uint8Array> {
  const { RenderInternals } = await import('@remotion/renderer')
  const carpeta = await mkdtemp(join(tmpdir(), 'muestra-'))
  try {
    const cuadro = join(carpeta, 'cuadro.png')
    const salida = join(carpeta, 'clip.mp4')
    await writeFile(cuadro, pngDeMuestra())
    await RenderInternals.callFf({
      bin: 'ffmpeg',
      args: [
        '-v', 'error', '-y', '-loop', '1', '-framerate', '30', '-i', cuadro, '-t', String(segundos),
        '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', salida
      ],
      indent: false,
      logLevel: 'error',
      binariesDirectory: null,
      cancelSignal: undefined
    })
    return await readFile(salida)
  } finally {
    await rm(carpeta, { recursive: true, force: true })
  }
}

// Acorde suave que late dos veces por segundo.
const musicaDeMuestra = (segundos: number) =>
  wav(
    Float32Array.from({ length: segundos * HZ_MUESTRA }, (_, i) => {
      const t = i / HZ_MUESTRA
      const acorde = [220, 261.63, 329.63].reduce((suma, f) => suma + Math.sin(2 * Math.PI * f * t), 0)
      return 0.12 * acorde * Math.exp(-3 * (t % 0.5))
    })
  )

async function muestra(url: string) {
  const [, tipo, segundos] = /^muestra:\/\/(imagen|video|musica)\?s=(\d+)$/.exec(url) ?? []
  if (tipo === 'imagen') return { bytes: pngDeMuestra(), tipoMime: 'image/png' }
  if (tipo === 'video') return { bytes: await mp4DeMuestra(Number(segundos)), tipoMime: 'video/mp4' }
  if (tipo === 'musica') return { bytes: musicaDeMuestra(Number(segundos)), tipoMime: 'audio/wav' }
  // En modo prueba nunca se descarga nada de la red.
  throw fallo('falla')
}
