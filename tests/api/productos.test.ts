import { spawn, type ChildProcess } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { setTimeout as esperar } from 'node:timers/promises'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { crearSesionDePrueba, exigirPruebas, variablesDePrueba, type SesionDePrueba } from './sesion'

// Servidor de desarrollo real contra la Supabase de pruebas de .env.local.
const env = variablesDePrueba()
const { url: supabase, secreta } = exigirPruebas(env)

let servidor: ChildProcess
let base: string
let salida = ''
let ana: SesionDePrueba
let beto: SesionDePrueba
const productos: string[] = []
const rutas: string[] = []

// En el nodo de desarrollo solo se puede conectar a los puertos locales 48000-48999.
async function puertoLibre() {
  for (;;) {
    const puerto = 48000 + Math.floor(Math.random() * 1000)
    const sonda = createServer().listen(puerto, '127.0.0.1')
    try {
      await once(sonda, 'listening')
      sonda.close()
      return puerto
    } catch {
      // ocupado: se prueba otro
    }
  }
}

const api = (quien: SesionDePrueba, method: string, ruta: string, cuerpo?: object) =>
  fetch(base + ruta, {
    method,
    headers: { authorization: `Bearer ${quien.token}`, 'content-type': 'application/json' },
    body: cuerpo && JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(30_000)
  })

// Directo a la base y a Storage con la clave secreta, solo para preparar y comprobar.
const directo = (ruta: string, method = 'GET', cuerpo?: object) =>
  fetch(supabase + ruta, {
    method,
    headers: {
      apikey: secreta,
      authorization: `Bearer ${secreta}`,
      'content-type': 'application/json',
      prefer: 'return=representation'
    },
    body: cuerpo && JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(10_000)
  })

const fila = async (id: string) => (await (await directo(`/rest/v1/producto?id=eq.${id}`)).json())[0]
const existe = async (ruta: string) => (await directo(`/storage/v1/object/info/fotos/${ruta}`)).ok

const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0])

/** Pide la URL firmada y sube, como lo hace el navegador. */
async function subir(producto: string, contenido: Uint8Array<ArrayBuffer> = jpg, quien = ana) {
  const res = await api(quien, 'POST', '/api/productos/fotos', {
    producto_id: producto,
    tipo: 'image/jpeg',
    bytes: contenido.byteLength
  })
  expect(res.status, salida).toBe(200)
  const { ruta, token } = (await res.json()) as { ruta: string; token: string }
  const subida = await fetch(`${supabase}/storage/v1/object/upload/sign/fotos/${ruta}?token=${token}`, {
    method: 'PUT',
    headers: { 'content-type': 'image/jpeg' },
    body: contenido
  })
  expect(subida.status).toBe(200)
  rutas.push(ruta)
  return ruta
}

const ficha = (id: string, fotos: string[]) => {
  productos.push(id)
  return { id, nombre: 'Termo', precio: 59900.5, moneda: 'COP', pais: 'CO', oferta: '2x1', fotos }
}

async function crear() {
  const id = randomUUID()
  const datos = ficha(id, [await subir(id)])
  const res = await api(ana, 'POST', '/api/productos', datos)
  expect(res.status, salida).toBe(201)
  return { id, datos }
}

beforeAll(async () => {
  ana = await crearSesionDePrueba('ana@prueba.local', env)
  beto = await crearSesionDePrueba('beto@prueba.local', env)

  const puerto = await puertoLibre()
  base = `http://127.0.0.1:${puerto}`
  const delServidor: NodeJS.ProcessEnv = { ...process.env, MODO_PRUEBA: '1' }
  delete delServidor.VITEST
  delete delServidor.NODE_ENV
  servidor = spawn(
    process.execPath,
    ['node_modules/vite/bin/vite.js', '--port', String(puerto), '--host', '127.0.0.1', '--strictPort', '--bypass-lock'],
    { env: delServidor, detached: true, stdio: 'pipe' }
  )
  servidor.stdout?.on('data', (d) => (salida += d))
  servidor.stderr?.on('data', (d) => (salida += d))

  for (let intento = 0; intento < 120; intento++) {
    if (servidor.exitCode !== null) break
    try {
      await fetch(base + '/')
      return
    } catch {
      await esperar(500)
    }
  }
  throw new Error(`El servidor no arrancó:\n${salida}`)
}, 90_000)

afterAll(async () => {
  if (productos.length) {
    const ids = `in.(${productos.join(',')})`
    await directo(`/rest/v1/anuncio?producto_id=${ids}`, 'DELETE')
    await directo(`/rest/v1/producto?id=${ids}`, 'DELETE')
  }
  if (rutas.length) await directo('/storage/v1/object/fotos', 'DELETE', { prefixes: rutas })
  if (!servidor?.pid || servidor.exitCode !== null || servidor.signalCode !== null) return
  const cerrado = once(servidor, 'exit')
  const grupo = -servidor.pid
  const forzar = setTimeout(() => process.kill(grupo, 'SIGKILL'), 8_000)
  process.kill(grupo, 'SIGINT')
  await cerrado
  clearTimeout(forzar)
}, 30_000)

describe('PROD-001 y PROD-002: guardar', () => {
  it('con 8 fotos subidas crea el producto en la cuenta del token', async () => {
    const id = randomUUID()
    const fotos: string[] = []
    for (let i = 0; i < 8; i++) fotos.push(await subir(id))
    const datos = ficha(id, fotos)
    const res = await api(ana, 'POST', '/api/productos', { ...datos, usuario_id: beto.usuarioId })
    expect(res.status, salida).toBe(201)
    expect(await res.json()).toMatchObject({ id, precio: 59900.5, fotos })
    expect(await fila(id)).toMatchObject({ usuario_id: ana.usuarioId, borrado_en: null })

    const repetido = await api(ana, 'POST', '/api/productos', datos)
    expect(repetido.status, salida).toBe(201)
  }, 60_000)

  it('sin nombre responde 400, dice qué falta y no guarda', async () => {
    const id = randomUUID()
    const res = await api(ana, 'POST', '/api/productos', { ...ficha(id, [await subir(id)]), nombre: '' })
    expect(res.status, salida).toBe(400)
    expect(await res.json()).toMatchObject({
      error: { codigo: 'VALIDACION', campos: { nombre: 'Falta el nombre del producto.' } }
    })
    expect(await fila(id)).toBeUndefined()
  }, 40_000)

  it('sin sesión responde 401', async () => {
    const res = await fetch(base + '/api/productos', { method: 'POST' })
    expect(res.status).toBe(401)
  }, 40_000)

  it('la cuenta B no puede guardar con las fotos ni el id de A', async () => {
    const { id, datos } = await crear()
    const res = await api(beto, 'POST', '/api/productos', datos)
    expect(res.status, salida).toBe(400)
    expect(await existe(datos.fotos[0])).toBe(true)

    const conSusFotos = await api(beto, 'POST', '/api/productos', {
      ...datos,
      fotos: [await subir(id, jpg, beto)]
    })
    expect(conSusFotos.status, salida).toBe(404)
    expect(await fila(id)).toMatchObject({ usuario_id: ana.usuarioId })
  }, 40_000)
})

describe('PROD-003: tipo y peso', () => {
  it('un archivo que dice ser JPG y no lo es se rechaza y se borra', async () => {
    const id = randomUUID()
    const falsa = await subir(id, new TextEncoder().encode('esto es texto, no una foto'))
    const res = await api(ana, 'POST', '/api/productos', ficha(id, [falsa]))
    expect(res.status, salida).toBe(400)
    expect(await res.json()).toMatchObject({
      error: { codigo: 'VALIDACION', campos: { 'fotos.0': expect.stringMatching(/JPG, PNG ni WebP/) } }
    })
    expect(await existe(falsa)).toBe(false)
    expect(await fila(id)).toBeUndefined()
  }, 40_000)

  it('más de 10 MB: la API no firma la subida y Storage no recibe el archivo', async () => {
    const producto_id = randomUUID()
    const demasiado = 10 * 1024 * 1024 + 1
    const res = await api(ana, 'POST', '/api/productos/fotos', { producto_id, tipo: 'image/jpeg', bytes: demasiado })
    expect(res.status, salida).toBe(400)
    expect(await res.json()).toMatchObject({ error: { mensaje: expect.stringMatching(/10 MB/) } })

    // Y si declara menos de lo que sube, el bucket lo frena.
    const firmada = await api(ana, 'POST', '/api/productos/fotos', { producto_id, tipo: 'image/jpeg', bytes: 100 })
    const { ruta, token } = (await firmada.json()) as { ruta: string; token: string }
    const grande = new Uint8Array(demasiado)
    grande.set(jpg)
    const subida = await fetch(`${supabase}/storage/v1/object/upload/sign/fotos/${ruta}?token=${token}`, {
      method: 'PUT',
      headers: { 'content-type': 'image/jpeg' },
      body: grande
    })
    expect(subida.ok).toBe(false)
    expect(await existe(ruta)).toBe(false)
  }, 40_000)
})

describe('PROD-004: la foto solo con enlace firmado', () => {
  it.each(['object/public/fotos', 'object/fotos'])('sin firma, %s responde 400 o 403', async (camino) => {
    const ruta = await subir(randomUUID())
    const res = await fetch(`${supabase}/storage/v1/${camino}/${ruta}`)
    expect([400, 403]).toContain(res.status)
  }, 40_000)
})

describe('PROD-007: editar y borrar', () => {
  it('con un anuncio en marcha responde 409; sin él, borrado suave', async () => {
    const { id, datos } = await crear()
    const anuncio = await directo('/rest/v1/anuncio', 'POST', {
      usuario_id: ana.usuarioId,
      producto_id: id,
      estilo: 'ugc',
      estado: 'generando'
    })
    expect(anuncio.status).toBe(201)

    const enMarcha = await api(ana, 'DELETE', `/api/productos/${id}`)
    expect(enMarcha.status, salida).toBe(409)
    expect(await enMarcha.json()).toMatchObject({
      error: { codigo: 'CONFLICTO', mensaje: expect.stringMatching(/en marcha/) }
    })
    expect((await fila(id)).borrado_en).toBeNull()

    await directo(`/rest/v1/anuncio?producto_id=eq.${id}`, 'PATCH', { estado: 'listo' })
    expect((await api(ana, 'DELETE', `/api/productos/${id}`)).status).toBe(204)
    expect((await fila(id)).borrado_en).not.toBeNull()
    expect((await api(ana, 'DELETE', `/api/productos/${id}`)).status).toBe(204)
    expect((await api(ana, 'PUT', `/api/productos/${id}`, datos)).status).toBe(409)
  }, 40_000)

  it('A edita; B recibe 404 al editar o borrar y nada cambia', async () => {
    const { id, datos } = await crear()
    const editado = await api(ana, 'PUT', `/api/productos/${id}`, { ...datos, nombre: 'Termo 1L' })
    expect(editado.status, salida).toBe(200)
    expect(await editado.json()).toMatchObject({ id, nombre: 'Termo 1L' })

    expect((await api(beto, 'PUT', `/api/productos/${id}`, datos)).status).toBe(404)
    expect((await api(beto, 'DELETE', `/api/productos/${id}`)).status).toBe(404)
    expect(await fila(id)).toMatchObject({ nombre: 'Termo 1L', borrado_en: null })
  }, 40_000)
})
