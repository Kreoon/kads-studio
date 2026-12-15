// MON-001 y MON-002. Las piezas de muestra se generan aquí con código: nada se descarga ni se paga.
// MUESTRA_SALIDA=<ruta.mp4> deja además una copia del anuncio para revisarlo a ojo.
import { RenderInternals } from '@remotion/renderer'
import { execFile } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { promisify } from 'node:util'
import { crc32, deflateSync } from 'node:zlib'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { paginas, type Alineacion } from '../../montaje/subtitulos'

const ejecutar = promisify(execFile)
const FRECUENCIA = 44_100

const ff = (bin: 'ffmpeg' | 'ffprobe', args: string[]) =>
  RenderInternals.callFf({
    bin,
    args,
    indent: false,
    logLevel: 'error',
    binariesDirectory: null,
    cancelSignal: undefined
  })

// ---------- Piezas de muestra ----------

const wav = (muestras: Float32Array) => {
  const datos = Buffer.alloc(muestras.length * 2)
  muestras.forEach((m, i) => datos.writeInt16LE(Math.round(Math.max(-1, Math.min(1, m)) * 32_767), i * 2))
  const cabecera = Buffer.alloc(44)
  cabecera.write('RIFF', 0)
  cabecera.writeUInt32LE(36 + datos.length, 4)
  cabecera.write('WAVEfmt ', 8)
  cabecera.writeUInt32LE(16, 16)
  cabecera.writeUInt16LE(1, 20)
  cabecera.writeUInt16LE(1, 22)
  cabecera.writeUInt32LE(FRECUENCIA, 24)
  cabecera.writeUInt32LE(FRECUENCIA * 2, 28)
  cabecera.writeUInt16LE(2, 32)
  cabecera.writeUInt16LE(16, 34)
  cabecera.write('data', 36)
  cabecera.writeUInt32LE(datos.length, 40)
  return Buffer.concat([cabecera, datos])
}

const sonido = (segundos: number, onda: (t: number) => number) =>
  Float32Array.from({ length: Math.round(segundos * FRECUENCIA) }, (_, i) => onda(i / FRECUENCIA))

// «Voz» sintética: un tono por letra y silencio en los espacios, así los tiempos por carácter
// coinciden con lo que se oye y la sincronía de los subtítulos se puede comprobar de oído.
const vozDe = (texto: string) => {
  const alineacion: Alineacion = { letras: [], inicios_s: [], fines_s: [] }
  let t = 0.15
  for (const letra of texto) {
    const largo = /[.!?]/.test(letra) ? 0.32 : /[,;:]/.test(letra) ? 0.2 : letra === ' ' ? 0.06 : 0.065
    alineacion.letras.push(letra)
    alineacion.inicios_s.push(Number(t.toFixed(3)))
    alineacion.fines_s.push(Number((t + largo).toFixed(3)))
    t += largo
  }
  const duracion = Number((t + 0.25).toFixed(2))
  const muestras = sonido(duracion, () => 0)
  alineacion.letras.forEach((letra, i) => {
    if (!/\p{L}|\p{N}/u.test(letra)) return
    const tono = 150 + (letra.toLowerCase().charCodeAt(0) % 12) * 9
    const desde = Math.round(alineacion.inicios_s[i] * FRECUENCIA)
    const total = Math.round((alineacion.fines_s[i] - alineacion.inicios_s[i]) * FRECUENCIA)
    for (let j = 0; j < total; j++) {
      const fase = (2 * Math.PI * tono * j) / FRECUENCIA
      const envolvente = Math.sin((Math.PI * j) / total)
      muestras[desde + j] = 0.3 * envolvente * (Math.sin(fase) + 0.5 * Math.sin(2 * fase) + 0.25 * Math.sin(3 * fase))
    }
  })
  return { alineacion, duracion, muestras }
}

const musica = () => {
  const acordes = [
    [220, 261.63, 329.63],
    [174.61, 220, 261.63],
    [261.63, 329.63, 392],
    [196, 246.94, 293.66]
  ]
  return sonido(8, (t) => {
    const acorde = acordes[Math.floor(t / 2) % acordes.length]
    const pulso = Math.exp(-6 * (t % 0.5))
    const nota = acorde[Math.floor(t * 4) % 3] * 2
    const base = acorde.reduce((suma, f) => suma + Math.sin(2 * Math.PI * f * t), 0)
    return 0.16 * base + 0.3 * pulso * Math.sin(2 * Math.PI * nota * t)
  })
}

const golpe = () => {
  let semilla = 7
  return sonido(0.6, (t) => {
    semilla = (semilla * 16_807) % 2_147_483_647
    return (semilla / 2_147_483_647 - 0.5) * 0.9 * Math.sin((Math.PI * t) / 0.6) ** 2
  })
}

const bloque = (tipo: string, datos: Buffer) => {
  const cuerpo = Buffer.concat([Buffer.from(tipo), datos])
  const salida = Buffer.alloc(cuerpo.length + 8)
  salida.writeUInt32BE(datos.length, 0)
  cuerpo.copy(salida, 4)
  salida.writeUInt32BE(crc32(cuerpo), cuerpo.length + 4)
  return salida
}

const png = (ancho: number, alto: number, rgb: Buffer) => {
  const filas = Buffer.alloc((ancho * 3 + 1) * alto)
  for (let y = 0; y < alto; y++) rgb.copy(filas, y * (ancho * 3 + 1) + 1, y * ancho * 3, (y + 1) * ancho * 3)
  const cabecera = Buffer.alloc(13)
  cabecera.writeUInt32BE(ancho, 0)
  cabecera.writeUInt32BE(alto, 4)
  cabecera.set([8, 2, 0, 0, 0], 8)
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    bloque('IHDR', cabecera),
    bloque('IDAT', deflateSync(filas, { level: 1 })),
    bloque('IEND', Buffer.alloc(0))
  ])
}

// Clip 720p vertical: degradado con un «producto» (frasco) que flota y una luz que cruza.
const clip = async (carpeta: string, nombre: string, segundos: number, color: number[]) => {
  const [ancho, alto, fps] = [720, 1280, 10]
  const cuadros = join(carpeta, `${nombre}-cuadros`)
  await mkdir(cuadros)
  const rgb = Buffer.alloc(ancho * alto * 3)
  for (let n = 0; n < segundos * fps; n++) {
    const t = n / fps
    const cy = 560 + 40 * Math.sin(t * 2)
    const luz = ((t * 260) % 1600) - 400
    for (let y = 0; y < alto; y++) {
      for (let x = 0; x < ancho; x++) {
        const dx = Math.abs(x - 360)
        const cuerpo = dx < 130 && y > cy - 150 && y < cy + 260
        const tapa = dx < 62 && y > cy - 250 && y <= cy - 150
        const etiqueta = dx < 130 && y > cy && y < cy + 130
        const brillo = Math.abs(x + y * 0.4 - luz - 200) < 60 ? 28 : 0
        const sombra = 1 - (y / alto) * 0.65
        const i = (y * ancho + x) * 3
        for (let c = 0; c < 3; c++) {
          const fondo = color[c] * sombra
          const base = etiqueta ? [243, 238, 227][c] : tapa ? [201, 166, 107][c] : cuerpo ? color[c] * 0.45 + 40 : fondo
          rgb[i + c] = Math.min(255, base + brillo)
        }
      }
    }
    await writeFile(join(cuadros, `${String(n).padStart(4, '0')}.png`), png(ancho, alto, rgb))
  }
  const salida = join(carpeta, `${nombre}.mp4`)
  await ff('ffmpeg', [
    '-v', 'error', '-y', '-framerate', String(fps), '-i', join(cuadros, '%04d.png'),
    '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', salida
  ])
  await rm(cuadros, { recursive: true })
}

const GUION = [
  { texto: '¿Cansada de ver tu piel opaca y sin vida? Esto cambió mis mañanas.', color: [176, 96, 110] },
  { texto: 'Sérum de vitamina C: ilumina y empareja el tono en pocos días.', color: [70, 120, 130] },
  { texto: 'Lo aplico cada día después de lavar mi cara. ¡Se absorbe rapidísimo!', color: [128, 92, 160] },
  { texto: 'Pídelo hoy con envío gratis y pagas solo cuando lo recibas en tu casa.', color: [110, 130, 72] }
]

type Escena = {
  clip: string
  voz: string
  efecto?: string
  duracion_s: number
  alineacion: Alineacion
}
type Manifiesto = { escenas: Escena[]; musica: string; rotulo?: string }

let carpeta: string
let manifiesto: Manifiesto

const montar = async (cambios: Manifiesto, salida: string) => {
  const ruta = join(carpeta, `${salida}.json`)
  await writeFile(ruta, JSON.stringify(cambios))
  return ejecutar(process.execPath, ['montaje/render.mjs', ruta, join(carpeta, salida)], {
    maxBuffer: 32 * 1024 * 1024
  })
}

beforeAll(async () => {
  carpeta = await mkdtemp(join(tmpdir(), 'montaje-'))
  const escenas: Escena[] = []
  for (const [i, { texto, color }] of GUION.entries()) {
    const n = i + 1
    const voz = vozDe(texto)
    await writeFile(join(carpeta, `voz-${n}.wav`), wav(voz.muestras))
    await clip(carpeta, `clip-${n}`, Math.max(3, Math.ceil(voz.duracion)), color)
    escenas.push({
      clip: `clip-${n}.mp4`,
      voz: `voz-${n}.wav`,
      efecto: 'golpe.wav',
      duracion_s: voz.duracion,
      alineacion: voz.alineacion
    })
  }
  await writeFile(join(carpeta, 'musica.wav'), wav(musica()))
  await writeFile(join(carpeta, 'golpe.wav'), wav(golpe()))
  await writeFile(join(carpeta, 'roto.bin'), Buffer.from('esto no es un video ni un audio'))
  manifiesto = { escenas, musica: 'musica.wav', rotulo: 'MUESTRA' }
}, 240_000)

afterAll(async () => {
  if (carpeta) await rm(carpeta, { recursive: true, force: true })
})

// ---------- Pruebas ----------

const alinear = (texto: string): Alineacion => ({
  letras: [...texto],
  inicios_s: [...texto].map((_, i) => i / 10),
  fines_s: [...texto].map((_, i) => (i + 1) / 10)
})

describe('subtítulos desde los tiempos por carácter', () => {
  it('arma palabras con el inicio de su primera letra y el fin de la última', () => {
    const [pagina] = paginas(alinear('¿Qué tal, Ñandú?'))
    expect(pagina.palabras[0]).toEqual({ texto: '¿Qué', inicio_s: 0, fin_s: 0.4 })
    expect(pagina.palabras[1]).toEqual({ texto: 'tal,', inicio_s: 0.5, fin_s: 0.9 })
  })

  it('corta las páginas en la puntuación y no pasa de cuatro palabras', () => {
    const textos = paginas(alinear('uno dos. tres cuatro cinco seis siete')).map((p) =>
      p.palabras.map((w) => w.texto).join(' ')
    )
    expect(textos).toEqual(['uno dos.', 'tres cuatro cinco seis', 'siete'])
  })

  it('falla si las tres listas no tienen el mismo largo', () => {
    expect(() => paginas({ letras: ['a'], inicios_s: [], fines_s: [1] })).toThrow(/tiempos/i)
  })
})

describe('montaje con piezas de muestra', () => {
  const sondear = async (ruta: string) => {
    const { stdout } = await ff('ffprobe', [
      '-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height:format=duration,size', '-of', 'json', ruta
    ])
    return JSON.parse(stdout) as {
      streams: { codec_type: string; codec_name: string; width?: number; height?: number }[]
      format: { duration: string; size: string }
    }
  }

  it('produce un MP4 1080x1920 H.264 + AAC que dura la suma de las escenas y pesa menos de 50 MB', async () => {
    const { stdout } = await montar(manifiesto, 'anuncio.mp4')
    const salida = join(carpeta, 'anuncio.mp4')
    const { streams, format } = await sondear(salida)
    const suma = manifiesto.escenas.reduce((total, e) => total + e.duracion_s, 0)

    expect(streams.find((s) => s.codec_type === 'video')).toMatchObject({ codec_name: 'h264', width: 1080, height: 1920 })
    expect(streams.find((s) => s.codec_type === 'audio')).toMatchObject({ codec_name: 'aac' })
    expect(Math.abs(Number(format.duration) - suma)).toBeLessThanOrEqual(1)
    expect(Number(format.size)).toBeLessThan(50_000_000)

    console.log(`suma de escenas ${suma.toFixed(2)} s, MP4 ${format.duration} s, ${format.size} bytes, ${stdout.trim()}`)
    if (process.env.MUESTRA_SALIDA) {
      await mkdir(dirname(process.env.MUESTRA_SALIDA), { recursive: true })
      await copyFile(salida, process.env.MUESTRA_SALIDA)
    }
  }, 900_000)

  it.each([
    ['falta un clip', 'el clip de la escena 2', (m: Manifiesto) => (m.escenas[1].clip = 'no-existe.mp4')],
    ['una voz está dañada', 'la voz de la escena 1', (m: Manifiesto) => (m.escenas[0].voz = 'roto.bin')],
    ['falta un efecto', 'el efecto de la escena 3', (m: Manifiesto) => (m.escenas[2].efecto = 'no-existe.wav')],
    ['la música está dañada', 'la música', (m: Manifiesto) => (m.musica = 'roto.bin')],
    ['un clip no cubre su escena', 'el clip de la escena 4', (m: Manifiesto) => (m.escenas[3].duracion_s = 14)]
  ])('si %s, falla diciendo cuál es', async (_caso, pieza, romper) => {
    const copia = structuredClone(manifiesto)
    romper(copia)
    await expect(montar(copia, 'roto.mp4')).rejects.toMatchObject({ stderr: expect.stringContaining(pieza) })
  }, 120_000)
})
