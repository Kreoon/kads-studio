// MON-003 y MON-005 contra la Supabase de pruebas de .env.local, montando de verdad en este equipo.
import { RenderInternals } from '@remotion/renderer'
import { randomUUID } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as esperar } from 'node:timers/promises'
import { crc32, deflateSync } from 'node:zlib'
import { loadEnv } from 'vite'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { montar, type Montaje } from '../../src/modules/montaje/index.server'

Object.assign(process.env, { ...loadEnv('test', process.cwd(), ''), ...process.env })

// Supabase por HTTP: el SDK solo se importa dentro de datos/.
const pedir = (ruta: string, init: RequestInit = {}) => {
  const clave = process.env.SUPABASE_SECRET_KEY!
  return fetch(`${process.env.VITE_SUPABASE_URL}/${ruta}`, {
    ...init,
    headers: { apikey: clave, authorization: `Bearer ${clave}`, prefer: 'return=representation', ...init.headers },
    signal: AbortSignal.timeout(20_000)
  })
}

async function api<T = Record<string, unknown>[]>(ruta: string, method = 'GET', cuerpo?: object): Promise<T> {
  const res = await pedir(ruta, {
    method,
    headers: { 'content-type': 'application/json' },
    body: cuerpo && JSON.stringify(cuerpo)
  })
  if (!res.ok) throw new Error(`${method} ${ruta.split('?')[0]} respondió ${res.status}`)
  return res.json() as Promise<T>
}

const subidos: string[] = []
const subir = async (ruta: string, contenido: Buffer, tipo: string) => {
  const res = await pedir(`storage/v1/object/${ruta}`, {
    method: 'POST',
    headers: { 'content-type': tipo },
    body: new Uint8Array(contenido)
  })
  if (!res.ok) throw new Error(`subir ${ruta.split('/')[0]} respondió ${res.status}`)
  subidos.push(ruta)
}

// ---------- Piezas mínimas hechas con código ----------

const wav = (segundos: number) => {
  const datos = Buffer.alloc(Math.round(segundos * 8000) * 2)
  for (let i = 0; i < datos.length / 2; i++) datos.writeInt16LE(Math.round(6000 * Math.sin(i / 4)), i * 2)
  const cabecera = Buffer.alloc(44)
  cabecera.write('RIFF', 0)
  cabecera.writeUInt32LE(36 + datos.length, 4)
  cabecera.write('WAVEfmt ', 8)
  cabecera.writeUInt32LE(16, 16)
  cabecera.writeUInt16LE(1, 20)
  cabecera.writeUInt16LE(1, 22)
  cabecera.writeUInt32LE(8000, 24)
  cabecera.writeUInt32LE(16000, 28)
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

const clip = async (segundos: number) => {
  const [ancho, alto] = [72, 128]
  const cabecera = Buffer.alloc(13)
  cabecera.writeUInt32BE(ancho, 0)
  cabecera.writeUInt32BE(alto, 4)
  cabecera.set([8, 2, 0, 0, 0], 8)
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    bloque('IHDR', cabecera),
    bloque('IDAT', deflateSync(Buffer.alloc((ancho * 3 + 1) * alto, 0))),
    bloque('IEND', Buffer.alloc(0))
  ])
  const carpeta = await mkdtemp(join(tmpdir(), 'clip-'))
  for (let n = 0; n < segundos * 10; n++) await writeFile(join(carpeta, `${String(n).padStart(4, '0')}.png`), png)
  await RenderInternals.callFf({
    bin: 'ffmpeg',
    args: ['-v', 'error', '-framerate', '10', '-i', join(carpeta, '%04d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', join(carpeta, 'c.mp4')],
    indent: false,
    logLevel: 'error',
    binariesDirectory: null,
    cancelSignal: undefined
  })
  const mp4 = await readFile(join(carpeta, 'c.mp4'))
  await rm(carpeta, { recursive: true, force: true })
  return mp4
}

// ---------- Datos ----------

let usuarioId: string
let productoId: string

beforeAll(async () => {
  vi.stubEnv('MODO_PRUEBA', '1')
  const usuario = await api<{ id: string }>('auth/v1/admin/users', 'POST', {
    email: `montaje-${randomUUID()}@prueba.local`,
    password: randomUUID(),
    email_confirm: true
  })
  usuarioId = usuario.id
  productoId = randomUUID()
  await api('rest/v1/producto', 'POST', {
    id: productoId,
    usuario_id: usuarioId,
    nombre: 'Producto de prueba',
    precio: 10,
    moneda: 'USD',
    pais: 'CO',
    oferta: '2x1',
    fotos: [`${usuarioId}/${productoId}/foto.jpg`]
  })
}, 30_000)

afterAll(async () => {
  for (const ruta of subidos) await pedir(`storage/v1/object/${ruta}`, { method: 'DELETE' })
  await api(`auth/v1/admin/users/${usuarioId}`, 'DELETE')
})

async function anuncio(clipBytes: Buffer) {
  const [{ id }] = await api<{ id: string }[]>('rest/v1/anuncio', 'POST', {
    usuario_id: usuarioId,
    producto_id: productoId,
    estilo: 'ugc',
    estado: 'montando'
  })
  const carpeta = `${usuarioId}/${id}`
  await subir(`clips/${carpeta}/1.mp4`, clipBytes, 'video/mp4')
  await subir(`audios/${carpeta}/1.wav`, wav(2), 'audio/wav')
  await subir(`audios/${carpeta}/musica.wav`, wav(1), 'audio/wav')
  await api(`rest/v1/anuncio?id=eq.${id}`, 'PATCH', { ruta_musica: `${carpeta}/musica.wav` })
  await api('rest/v1/escena', 'POST', {
    usuario_id: usuarioId,
    anuncio_id: id,
    orden: 1,
    prompt: 'un frasco',
    texto_voz: 'Hola a todos.',
    duracion_s: 2,
    alineacion: { letras: [...'Hola'], inicios_s: [0.1, 0.2, 0.3, 0.4], fines_s: [0.2, 0.3, 0.4, 0.5] },
    ruta_clip: `${carpeta}/1.mp4`,
    ruta_audio: `${carpeta}/1.wav`,
    estado: 'lista'
  })
  return id
}

const fila = async (id: string) =>
  (await api(`rest/v1/anuncio?id=eq.${id}&select=estado,error_mensaje,costo_real_microusd`))[0]
const escenas = (id: string) => api(`rest/v1/escena?anuncio_id=eq.${id}&select=*`)
const gastos = (id: string) => api(`rest/v1/gasto?anuncio_id=eq.${id}&select=id`)
const versiones = (id: string) => api(`rest/v1/version?anuncio_id=eq.${id}&select=numero,gancho,ruta_mp4,duracion_s`)

// Lo que hará el workflow: llamar, esperar y volver a llamar con el trabajo anterior.
async function hastaElFinal(id: string) {
  const intentos = new Set<number>()
  let montaje: Montaje = await montar(usuarioId, id)
  while (montaje.estado === 'montando') {
    intentos.add(montaje.trabajo.intento)
    await esperar(300)
    montaje = await montar(usuarioId, id, JSON.parse(JSON.stringify(montaje.trabajo)))
  }
  return { montaje, intentos: [...intentos] }
}

describe('MON-003: el montaje que falla', () => {
  it('reintenta sin generar ni cobrar y al final deja el anuncio en error', async () => {
    const id = await anuncio(Buffer.from('esto no es un video'))
    const antes = await escenas(id)

    const { montaje, intentos } = await hastaElFinal(id)

    expect(montaje.estado).toBe('error')
    expect(intentos).toEqual([1, 2, 3])
    expect(await fila(id)).toMatchObject({ estado: 'error', costo_real_microusd: 0, error_mensaje: expect.any(String) })
    expect(await gastos(id)).toHaveLength(0)
    expect(await versiones(id)).toHaveLength(0)
    expect(await escenas(id)).toEqual(antes)
  }, 180_000)

  it('si falta una pieza en la base, gasta los intentos y deja error', async () => {
    const id = await anuncio(Buffer.from('da igual'))
    await api(`rest/v1/escena?anuncio_id=eq.${id}`, 'PATCH', { ruta_audio: null })

    expect(await montar(usuarioId, id)).toMatchObject({ estado: 'error' })
    expect(await fila(id)).toMatchObject({ estado: 'error' })
  }, 60_000)
})

describe('MON-005: el MP4 listo', () => {
  it('sube el video, crea la versión 1 y marca el anuncio listo; repetir no duplica', async () => {
    const id = await anuncio(await clip(3))

    const { montaje, intentos } = await hastaElFinal(id)

    expect(montaje).toEqual({ estado: 'listo' })
    expect(intentos).toEqual([1])
    const ruta = `${usuarioId}/${id}/1.mp4`
    subidos.push(`videos/${ruta}`)
    expect(await versiones(id)).toEqual([{ numero: 1, gancho: 'Hola a todos.', ruta_mp4: ruta, duracion_s: 2 }])
    expect(await fila(id)).toMatchObject({ estado: 'listo', costo_real_microusd: 0 })
    const descarga = await pedir(`storage/v1/object/videos/${ruta}`)
    expect(descarga.headers.get('content-type')).toBe('video/mp4')
    expect((await descarga.arrayBuffer()).byteLength).toBeGreaterThan(10_000)
    expect(await gastos(id)).toHaveLength(0)

    expect(await montar(usuarioId, id)).toEqual({ estado: 'listo' })
    expect(await versiones(id)).toHaveLength(1)
  }, 240_000)
})
