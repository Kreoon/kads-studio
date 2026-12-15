// ANU-005: la tarea diaria contra la Supabase de pruebas. Para que un archivo «cumpla 30 días» se le
// adelanta el reloj, siempre limitando la limpieza a la cuenta de esta prueba.
import { buildWorkflowTests, setupWorkflowTests, teardownWorkflowTests } from '@workflow/vitest'
import express, { type NextFunction, type Request, type Response } from 'express'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getRun } from 'workflow/api'
import { limpiar, rutasAnuncios } from '../../src/modules/anuncios/index.server'
import { rutasCuentas } from '../../src/modules/cuentas/index.server'
import { respuestaDeError } from '../../src/shared/errores'
import { crearSesionDePrueba, exigirPruebas, variablesDePrueba, type SesionDePrueba } from './sesion'

const correo = `limpieza-${randomUUID()}@prueba.local`
const SECRETO = `secreto-de-prueba-${randomUUID()}`
const env = { ...variablesDePrueba(), CORREOS_PERMITIDOS: correo, CRON_SECRET: SECRETO, MODO_PRUEBA: '1' }
const { url: supabase, secreta } = exigirPruebas(env)
Object.assign(process.env, env)

const opciones = { rootDir: 'node_modules/.cache/workflow-limpieza' }

let ana: SesionDePrueba
let servidor: Server

const cabeceras = { apikey: secreta, authorization: `Bearer ${secreta}` }
type Fila = Record<string, unknown>

async function directo<T = Fila[]>(ruta: string, method = 'GET', cuerpo?: object): Promise<T> {
  const res = await fetch(`${supabase}/${ruta}`, {
    method,
    headers: { ...cabeceras, 'content-type': 'application/json', prefer: 'return=representation' },
    body: cuerpo && JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(10_000)
  })
  if (!res.ok) throw new Error(`${method} ${ruta.split('?')[0]} respondió ${res.status}`)
  return res.json() as Promise<T>
}

async function subir(bucket: string, ruta: string, tipo: string) {
  const res = await fetch(`${supabase}/storage/v1/object/${bucket}/${ruta}`, {
    method: 'POST',
    headers: { ...cabeceras, 'content-type': tipo },
    body: new Uint8Array([1, 2, 3, 4])
  })
  if (!res.ok) throw new Error(`subir a ${bucket} respondió ${res.status}`)
  return ruta
}

const existe = async (bucket: string, ruta: string) =>
  (await fetch(`${supabase}/storage/v1/object/${bucket}/${ruta}`, { headers: cabeceras })).ok

const haceDias = (dias: number) => new Date(Date.now() - dias * 86_400_000).toISOString()
const dentroDe = (dias: number) => Date.now() + dias * 86_400_000
const filas = (tabla: string, filtro: string) => directo(`rest/v1/${tabla}?${filtro}`)
const fila = async (tabla: string, id: string) => (await filas(tabla, `id=eq.${id}`))[0]

async function producto(cambios: object = {}) {
  const id = randomUUID()
  const foto = await subir('fotos', `${ana.usuarioId}/${id}/foto.jpg`, 'image/jpeg')
  await directo('rest/v1/producto', 'POST', {
    id,
    usuario_id: ana.usuarioId,
    nombre: 'Termo',
    precio: 10,
    moneda: 'USD',
    pais: 'CO',
    oferta: '2x1',
    fotos: [foto]
  })
  if (Object.keys(cambios).length) await directo(`rest/v1/producto?id=eq.${id}`, 'PATCH', cambios)
  return { id, foto }
}

/** Un anuncio listo con una pieza en cada bucket y su video. */
async function anuncio(productoId: string, cambios: object = {}) {
  const id = randomUUID()
  const carpeta = `${ana.usuarioId}/${id}`
  await directo('rest/v1/anuncio', 'POST', {
    id,
    usuario_id: ana.usuarioId,
    producto_id: productoId,
    estilo: 'ugc',
    estado: 'listo',
    ...cambios
  })
  const imagen = await subir('clips', `${carpeta}/escena-1.png`, 'image/png')
  const clip = await subir('clips', `${carpeta}/escena-1.mp4`, 'video/mp4')
  const voz = await subir('audios', `${carpeta}/escena-1-voz.wav`, 'audio/wav')
  const mp4 = await subir('videos', `${carpeta}/1.mp4`, 'video/mp4')
  await directo('rest/v1/escena', 'POST', {
    usuario_id: ana.usuarioId,
    anuncio_id: id,
    orden: 1,
    prompt: 'a',
    texto_voz: 'b',
    ruta_imagen: imagen,
    ruta_clip: clip,
    ruta_audio: voz
  })
  const [version] = await directo<{ id: string }[]>('rest/v1/version', 'POST', {
    usuario_id: ana.usuarioId,
    anuncio_id: id,
    numero: 1,
    gancho: 'Hola',
    ruta_mp4: mp4,
    duracion_s: 60
  })
  return { id, version: version.id, imagen, clip, voz, mp4 }
}

async function cron(autorizacion?: string) {
  const { port } = servidor.address() as AddressInfo
  const res = await fetch(`http://127.0.0.1:${port}/api/cron/limpieza`, {
    headers: autorizacion ? { authorization: autorizacion } : {},
    signal: AbortSignal.timeout(60_000)
  })
  return { estado: res.status, cuerpo: await res.json() }
}

beforeAll(async () => {
  await buildWorkflowTests(opciones)
  await setupWorkflowTests(opciones)
  ana = await crearSesionDePrueba(correo, env)

  const app = express()
  app.use('/api', rutasCuentas, rutasAnuncios)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Express reconoce el manejador de errores por sus 4 argumentos.
  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const { estado, cuerpo } = respuestaDeError(error)
    res.status(estado).json(cuerpo)
  })
  // Puerto del rango que el nodo de desarrollo deja conectar.
  do {
    servidor = app.listen(48000 + Math.floor(Math.random() * 1000), '127.0.0.1')
  } while (!(await once(servidor, 'listening').then(() => true, () => false)))
}, 120_000)

afterAll(async () => {
  servidor?.close()
  if (ana) {
    // Todo lo de la cuenta cumple plazo un año después: se lleva los archivos que quedaron.
    await directo(`rest/v1/anuncio?usuario_id=eq.${ana.usuarioId}`, 'PATCH', { estado: 'listo', borrado_en: haceDias(31) })
    await directo(`rest/v1/producto?usuario_id=eq.${ana.usuarioId}`, 'PATCH', { borrado_en: haceDias(31) })
    await limpiar({ ahora: dentroDe(365), usuario: ana.usuarioId })
  }
  await teardownWorkflowTests()
}, 60_000)

describe('ANU-005: sin el secreto no pasa nadie', () => {
  it('responde 401 y no borra nada', async () => {
    const { id: productoId } = await producto()
    const viejo = await anuncio(productoId, { borrado_en: haceDias(31) })

    for (const autorizacion of [undefined, 'Bearer otro', SECRETO, `Bearer ${ana.token}`]) {
      const res = await cron(autorizacion)
      expect(res.estado, String(autorizacion)).toBe(401)
    }
    expect(await fila('anuncio', viejo.id)).toMatchObject({ purgado_en: null })
    expect(await existe('videos', viejo.mp4)).toBe(true)
    expect(await filas('escena', `anuncio_id=eq.${viejo.id}`)).toHaveLength(1)
  }, 30_000)

  it('con el secreto responde cuántos archivos borró y purga lo vencido', async () => {
    const { id: productoId } = await producto()
    const viejo = await anuncio(productoId, { borrado_en: haceDias(31) })

    const res = await cron(`Bearer ${SECRETO}`)

    expect(res.estado).toBe(200)
    expect(res.cuerpo.borrados).toBeGreaterThanOrEqual(4)
    expect(await existe('videos', viejo.mp4)).toBe(false)
  }, 90_000)
})

describe('ANU-005: a los 30 días', () => {
  it('purga lo que lleva 30 días en la papelera y deja la fila', async () => {
    const { id: productoId } = await producto()
    const viejo = await anuncio(productoId, { borrado_en: haceDias(31) })
    const reciente = await anuncio(productoId, { borrado_en: haceDias(29) })

    await limpiar({ usuario: ana.usuarioId })

    expect(await fila('anuncio', viejo.id)).toMatchObject({ purgado_en: expect.any(String), ruta_musica: null })
    for (const tabla of ['escena', 'version']) expect(await filas(tabla, `anuncio_id=eq.${viejo.id}`)).toEqual([])
    for (const [bucket, ruta] of [['clips', viejo.clip], ['audios', viejo.voz], ['videos', viejo.mp4]]) {
      expect(await existe(bucket, ruta), ruta).toBe(false)
    }
    expect(await fila('anuncio', reciente.id)).toMatchObject({ purgado_en: null })
    expect(await existe('videos', reciente.mp4)).toBe(true)
  }, 60_000)

  it('borra los clips y el MP4 de 30 días y conserva las filas', async () => {
    const { id: productoId } = await producto()
    const ad = await anuncio(productoId)

    // Todavía no cumplen.
    await limpiar({ ahora: dentroDe(29), usuario: ana.usuarioId })
    expect(await existe('clips', ad.clip)).toBe(true)

    await limpiar({ ahora: dentroDe(31), usuario: ana.usuarioId })
    for (const [bucket, ruta] of [['clips', ad.clip], ['clips', ad.imagen], ['audios', ad.voz]]) {
      expect(await existe(bucket, ruta), ruta).toBe(false)
    }
    expect(await filas('escena', `anuncio_id=eq.${ad.id}`)).toEqual([
      expect.objectContaining({ ruta_imagen: null, ruta_clip: null, ruta_audio: null, texto_voz: 'b' })
    ])
    expect(await existe('videos', ad.mp4)).toBe(false)
    expect(await fila('version', ad.version)).toMatchObject({ ruta_mp4: null, archivo_borrado_en: expect.any(String) })
  }, 60_000)

  it('un video creado hace 30 días se borra aunque el anuncio siga', async () => {
    const { id: productoId } = await producto()
    const ad = await anuncio(productoId)
    await directo(`rest/v1/version?id=eq.${ad.version}`, 'PATCH', { creado_en: haceDias(31) })

    await limpiar({ usuario: ana.usuarioId })

    expect(await existe('videos', ad.mp4)).toBe(false)
    expect(await existe('clips', ad.clip)).toBe(true)
  }, 60_000)

  it('quita las fotos de productos borrados y las que no tienen producto', async () => {
    const solo = await producto({ borrado_en: haceDias(31) })
    const conAnuncio = await producto()
    await anuncio(conAnuncio.id)
    await directo(`rest/v1/producto?id=eq.${conAnuncio.id}`, 'PATCH', { borrado_en: haceDias(31) })
    const vivo = await producto()
    const suelta = await subir('fotos', `${ana.usuarioId}/${randomUUID()}/foto.jpg`, 'image/jpeg')

    await limpiar({ usuario: ana.usuarioId })
    // Una foto recién subida puede estar esperando a que guarden su producto.
    expect(await existe('fotos', suelta)).toBe(true)
    expect(await existe('fotos', solo.foto)).toBe(false)
    expect(await fila('producto', solo.id)).toBeUndefined()
    expect(await fila('producto', conAnuncio.id)).toMatchObject({ fotos: [] })

    await limpiar({ ahora: dentroDe(2), usuario: ana.usuarioId })
    expect(await existe('fotos', suelta)).toBe(false)
    expect(await existe('fotos', vivo.foto)).toBe(true)
  }, 60_000)
})

describe('la red diaria', () => {
  it('vence las aprobaciones sin respuesta y arranca lo que quedó en fila', async () => {
    const { id: productoId } = await producto()
    const base = { usuario_id: ana.usuarioId, producto_id: productoId, estilo: 'ugc' }
    const [sinRespuesta, enFila] = [randomUUID(), randomUUID()]
    await directo('rest/v1/anuncio', 'POST', { ...base, id: sinRespuesta, estado: 'por_aprobar' })
    await directo('rest/v1/anuncio', 'POST', { ...base, id: enFila, estado: 'en_fila', en_fila_desde: haceDias(1) })
    const pedido = {
      usuario_id: ana.usuarioId,
      motivo: 'generacion_inicial',
      costo_estimado_microusd: 1,
      incremento_microusd: 0,
      desglose: {}
    }
    await directo('rest/v1/aprobacion', 'POST', { ...pedido, anuncio_id: sinRespuesta, expira_en: haceDias(1) })
    await directo('rest/v1/aprobacion', 'POST', {
      ...pedido,
      anuncio_id: enFila,
      decision: 'aprobada',
      decidida_en: haceDias(1)
    })

    await limpiar({ usuario: ana.usuarioId })

    expect(await fila('anuncio', sinRespuesta)).toMatchObject({ estado: 'vencido' })
    const movido = await fila('anuncio', enFila)
    expect(movido.estado).not.toBe('en_fila')
    expect(movido.workflow_run_id).toEqual(expect.any(String))
    await getRun(String(movido.workflow_run_id)).cancel()
  }, 60_000)
})
