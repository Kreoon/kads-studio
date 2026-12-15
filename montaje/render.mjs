// Monta un anuncio: node montaje/render.mjs <manifiesto.json> <salida.mp4>
//
// Manifiesto: { escenas: [{ clip, voz, efecto?, duracion_s, alineacion: { letras, inicios_s, fines_s } }],
//               musica, rotulo?, subida? }
// Si viene `subida` (enlace firmado de subida), al terminar sube ahí el MP4.
// Cada pieza es una ruta (relativa al manifiesto) o un enlace firmado http(s). No lee ninguna clave.
// Opcional: MONTAJE_NAVEGADOR (ruta de Chrome). Cada render busca su propio puerto libre en 48000-48999.
import { bundle } from '@remotion/bundler'
import { ensureBrowser, renderMedia, RenderInternals, selectComposition } from '@remotion/renderer'
import { Buffer } from 'node:buffer'
import console from 'node:console'
import { copyFile, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { constants, setPriority, tmpdir } from 'node:os'
import { dirname, extname, join, resolve } from 'node:path'
import { performance } from 'node:perf_hooks'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

// El plan Free de Supabase no admite archivos de más de 50 MB (masterplan/datos.md).
const MAX_BYTES = 50_000_000
const BITS_AUDIO = 192_000
const HOLGURA_S = 0.1
// Remotion espera 30 s a que la página pinte un cuadro; con el equipo cargado (otras pruebas, otros montajes) no alcanza.
const ESPERA_CUADRO_MS = 120_000

const ff = (bin, args) =>
  RenderInternals.callFf({
    bin,
    args,
    indent: false,
    logLevel: 'error',
    binariesDirectory: null,
    cancelSignal: undefined
  })

// Los errores nombran la pieza y nunca el enlace: un enlace firmado no debe quedar en los logs.
const traer = async (origen, base, destino) => {
  if (!/^https?:\/\//.test(origen)) return copyFile(resolve(base, origen), destino)
  const respuesta = await globalThis.fetch(origen)
  if (!respuesta.ok) throw new Error(`la descarga respondió ${respuesta.status}`)
  await writeFile(destino, Buffer.from(await respuesta.arrayBuffer()))
}

// Trae una pieza, comprueba que se pueda decodificar entera y devuelve su nombre y duración.
const preparar = async (pieza, origen, tipo, { base, carpeta, nombre }) => {
  try {
    if (!origen) throw new Error('no viene en el manifiesto')
    const extension = extname(/^https?:/.test(origen) ? new globalThis.URL(origen).pathname : origen)
    const archivo = `${nombre}${extension}`
    const ruta = join(carpeta, archivo)
    await traer(origen, base, ruta)
    const { stdout } = await ff('ffprobe', [
      '-v', 'error', '-show_entries', 'stream=codec_type:format=duration', '-of', 'json', ruta
    ])
    const datos = JSON.parse(stdout)
    if (!datos.streams?.some((s) => s.codec_type === tipo)) throw new Error(`no tiene ${tipo}`)
    // El ffmpeg de Remotion no trae el codificador por defecto de «null»: hay que nombrarlo.
    await ff('ffmpeg', ['-v', 'error', '-xerror', '-i', ruta, '-c:v', 'png', '-f', 'null', '-'])
    return { archivo, duracion: Number(datos.format.duration) }
  } catch (error) {
    const motivo = error.code === 'ENOENT' ? 'falta el archivo' : error.exitCode ? 'el archivo está dañado' : error.message
    throw new Error(`No se pudo usar ${pieza}: ${motivo}`, { cause: error })
  }
}

const prepararPiezas = async ({ escenas, musica, rotulo }, base, carpeta) => {
  if (!Array.isArray(escenas) || escenas.length === 0) throw new Error('El manifiesto no trae escenas')
  const listas = []
  for (const [i, escena] of escenas.entries()) {
    const n = i + 1
    const { duracion_s, alineacion } = escena
    if (!(duracion_s > 0)) throw new Error(`Falta la duración de la escena ${n}`)
    const largo = alineacion?.letras?.length
    if (!largo || alineacion.inicios_s?.length !== largo || alineacion.fines_s?.length !== largo) {
      throw new Error(`No se pudo usar los tiempos de los subtítulos de la escena ${n}`)
    }
    const de = (parte) => ({ base, carpeta, nombre: `escena-${n}-${parte}` })
    const clip = await preparar(`el clip de la escena ${n}`, escena.clip, 'video', de('clip'))
    if (clip.duracion + HOLGURA_S < duracion_s) {
      throw new Error(`No se pudo usar el clip de la escena ${n}: dura ${clip.duracion} s y la escena ${duracion_s} s`)
    }
    const voz = await preparar(`la voz de la escena ${n}`, escena.voz, 'audio', de('voz'))
    const efecto = escena.efecto
      ? await preparar(`el efecto de la escena ${n}`, escena.efecto, 'audio', de('efecto'))
      : null
    listas.push({ clip: clip.archivo, voz: voz.archivo, efecto: efecto?.archivo, duracion_s, alineacion })
  }
  const fondo = await preparar('la música', musica, 'audio', { base, carpeta, nombre: 'musica' })
  return { escenas: listas, musica: fondo.archivo, rotulo }
}

// Remotion sirve el paquete en un puerto local, y hay máquinas que solo dejan conectar a 48000-48999.
// Cada llamada toma uno libre al azar: dos renders a la vez en el mismo equipo no se pisan.
const PUERTO_DESDE = 48_000
const PUERTO_RANGO = 1_000
const estaLibre = (port) =>
  new Promise((listo) => {
    const probe = createServer()
    probe.once('error', () => listo(false))
    probe.listen(port, '127.0.0.1', () => probe.close(() => listo(true)))
  })
const puertoLibre = async () => {
  for (let intento = 0; intento < 50; intento++) {
    const port = PUERTO_DESDE + Math.floor(Math.random() * PUERTO_RANGO)
    if (await estaLibre(port)) return port
  }
  throw new Error('No hay un puerto libre entre 48000 y 48999')
}
// Otro render pudo tomar el puerto entre la prueba y el uso: se repite con otro puerto.
const conPuerto = async (usar) => {
  for (let intento = 1; ; intento++) {
    try {
      return await usar(await puertoLibre())
    } catch (error) {
      if (intento >= 5 || !/EADDRINUSE|\bport\b/i.test(error.message)) throw error
    }
  }
}

const subir = async (enlace, salida) => {
  const respuesta = await globalThis.fetch(enlace, {
    method: 'PUT',
    headers: { 'content-type': 'video/mp4', 'x-upsert': 'true' },
    body: await readFile(salida)
  })
  if (!respuesta.ok) throw new Error(`No se pudo subir el MP4: la subida respondió ${respuesta.status}`)
}

const montar = async (rutaManifiesto, salida) => {
  const inicio = performance.now()
  // El montaje usa todo el procesador un rato: que ceda ante el resto del equipo (Chrome y FFmpeg lo heredan).
  try {
    setPriority(constants.priority.PRIORITY_BELOW_NORMAL)
  } catch {
    // Sin permiso para bajar la prioridad no pasa nada: solo se monta con la normal.
  }
  const manifiesto = JSON.parse(await readFile(rutaManifiesto, 'utf8'))
  const carpeta = await mkdtemp(join(tmpdir(), 'anuncio-'))
  let paquete
  try {
    const inputProps = await prepararPiezas(manifiesto, dirname(resolve(rutaManifiesto)), carpeta)
    const browserExecutable = process.env.MONTAJE_NAVEGADOR || null
    await ensureBrowser({ browserExecutable })
    paquete = await bundle({
      entryPoint: join(dirname(fileURLToPath(import.meta.url)), 'raiz.tsx'),
      publicDir: carpeta
    })
    const composition = await conPuerto((port) =>
      selectComposition({
        serveUrl: paquete,
        id: 'Anuncio',
        inputProps,
        port,
        browserExecutable,
        timeoutInMilliseconds: ESPERA_CUADRO_MS
      })
    )
    const segundos = composition.durationInFrames / composition.fps
    // Unos 5 Mbps, menos si el anuncio es tan largo que pasaría del límite (con 10 % de margen).
    const kbps = Math.floor(Math.min(5_000_000, (MAX_BYTES * 8 * 0.9) / segundos - BITS_AUDIO) / 1000)
    await conPuerto((port) =>
      renderMedia({
        composition,
        serveUrl: paquete,
        inputProps,
        port,
        browserExecutable,
        timeoutInMilliseconds: ESPERA_CUADRO_MS,
        codec: 'h264',
        audioCodec: 'aac',
        audioBitrate: `${BITS_AUDIO / 1000}k`,
        videoBitrate: `${kbps}k`,
        encodingMaxRate: `${kbps}k`,
        encodingBufferSize: `${kbps * 2}k`,
        pixelFormat: 'yuv420p',
        colorSpace: 'bt709',
        concurrency: 2,
        outputLocation: resolve(salida)
      })
    )
    const { size } = await stat(salida)
    if (size >= MAX_BYTES) throw new Error(`El MP4 pesa ${size} bytes y el límite es ${MAX_BYTES}`)
    if (manifiesto.subida) await subir(manifiesto.subida, salida)
    const render_s = Number(((performance.now() - inicio) / 1000).toFixed(1))
    console.log(JSON.stringify({ duracion_s: Number(segundos.toFixed(2)), peso_bytes: size, render_s }))
  } finally {
    await rm(carpeta, { recursive: true, force: true })
    if (paquete) await rm(paquete, { recursive: true, force: true })
  }
}

const [rutaManifiesto, salida] = process.argv.slice(2)
try {
  if (!rutaManifiesto || !salida) throw new Error('Uso: node montaje/render.mjs <manifiesto.json> <salida.mp4>')
  await montar(rutaManifiesto, salida)
} catch (error) {
  console.error(`Error de montaje: ${error.message}`)
  // Si Chrome quedó abierto, el proceso no terminaría solo.
  process.exit(1)
}
