// ANU-003 y 004: la API de Mis anuncios contra la Supabase de pruebas. La clave secreta salta RLS,
// así que el aislamiento de estas rutas se prueba aquí.
import express, { type NextFunction, type Request, type Response } from 'express'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { rutasAnuncios } from '../../src/modules/anuncios/index.server'
import { rutasCuentas } from '../../src/modules/cuentas/index.server'
import { respuestaDeError } from '../../src/shared/errores'
import { crearSesionDePrueba, exigirPruebas, variablesDePrueba, type SesionDePrueba } from './sesion'

const correos = [`mios-${randomUUID()}@prueba.local`, `ajeno-${randomUUID()}@prueba.local`]
const env = { ...variablesDePrueba(), CORREOS_PERMITIDOS: correos.join(','), MODO_PRUEBA: '1' }
const { url: supabase, secreta } = exigirPruebas(env)
Object.assign(process.env, env)

let ana: SesionDePrueba
let beto: SesionDePrueba
let servidor: Server
const producto = randomUUID()
const subidos: string[] = []

const cabeceras = { apikey: secreta, authorization: `Bearer ${secreta}` }

async function directo<T = Record<string, unknown>[]>(ruta: string, method = 'GET', cuerpo?: object): Promise<T> {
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
  subidos.push(`${bucket}/${ruta}`)
}

async function pedir(method: string, ruta: string, quien = ana) {
  const { port } = servidor.address() as AddressInfo
  const res = await fetch(`http://127.0.0.1:${port}/api${ruta}`, {
    method,
    headers: { authorization: `Bearer ${quien.token}` },
    signal: AbortSignal.timeout(30_000)
  })
  return { estado: res.status, cuerpo: await res.json() }
}

async function anuncio(cambios: object = {}) {
  const id = randomUUID()
  await directo('rest/v1/anuncio', 'POST', {
    id,
    usuario_id: ana.usuarioId,
    producto_id: producto,
    estilo: 'ugc',
    ...cambios
  })
  return id
}

async function version(anuncioId: string, cambios: object = {}) {
  const ruta = `${ana.usuarioId}/${anuncioId}/1.mp4`
  await subir('videos', ruta, 'video/mp4')
  const [fila] = await directo<{ id: string }[]>('rest/v1/version', 'POST', {
    usuario_id: ana.usuarioId,
    anuncio_id: anuncioId,
    numero: 1,
    gancho: 'Hola',
    ruta_mp4: ruta,
    duracion_s: 60,
    ...cambios
  })
  return fila.id
}

const guardado = async (id: string) => (await directo(`rest/v1/anuncio?id=eq.${id}`))[0]
const haceDias = (dias: number) => new Date(Date.now() - dias * 86_400_000).toISOString()

beforeAll(async () => {
  ana = await crearSesionDePrueba(correos[0], env)
  beto = await crearSesionDePrueba(correos[1], env)
  await directo('rest/v1/producto', 'POST', {
    id: producto,
    usuario_id: ana.usuarioId,
    nombre: 'Termo',
    precio: 10,
    moneda: 'USD',
    pais: 'CO',
    oferta: '2x1',
    fotos: [`${ana.usuarioId}/${producto}/foto.jpg`]
  })

  const app = express()
  app.use(express.json())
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
}, 30_000)

afterAll(async () => {
  servidor?.close()
  for (const ruta of subidos) {
    await fetch(`${supabase}/storage/v1/object/${ruta}`, { method: 'DELETE', headers: cabeceras })
  }
  for (const quien of [ana, beto]) {
    if (quien) await directo(`auth/v1/admin/users/${quien.usuarioId}`, 'DELETE')
  }
})

describe('ANU-003: lo de otra cuenta no existe', () => {
  it('cada ruta responde 404 a quien no es el dueño, y no cambia nada', async () => {
    const id = await anuncio({ estado: 'error' })
    const video = await version(id)
    const antes = await guardado(id)
    const rutas = [
      ['POST', `/anuncios/${id}/continuar`],
      ['POST', `/anuncios/${id}/papelera`],
      ['POST', `/anuncios/${id}/restaurar`],
      ['GET', `/versiones/${video}/descarga`],
      ['GET', `/archivos?anuncio=${id}`]
    ]
    for (const [method, ruta] of rutas) {
      const res = await pedir(method, ruta, beto)
      expect(res.estado, ruta).toBe(404)
      expect(res.cuerpo.error.codigo, ruta).toBe('NO_ENCONTRADO')
    }
    expect(await guardado(id)).toEqual(antes)
  }, 30_000)

  it('un identificador mal escrito también es 404', async () => {
    expect((await pedir('POST', '/anuncios/no-es/papelera')).estado).toBe(404)
    expect((await pedir('GET', '/versiones/no-es/descarga')).estado).toBe(404)
    expect((await pedir('GET', '/archivos')).estado).toBe(404)
  })
})

describe('ANU-002: descarga y archivos', () => {
  it('el dueño recibe un enlace de 5 minutos que baja el archivo', async () => {
    const id = await anuncio({ estado: 'listo' })
    const res = await pedir('GET', `/versiones/${await version(id)}/descarga`)
    expect(res.estado).toBe(200)
    const url = new URL(res.cuerpo.url)
    const carga = Buffer.from(url.searchParams.get('token')!.split('.')[1], 'base64url').toString()
    const { exp, iat } = JSON.parse(carga)
    expect(exp - iat).toBe(300)
    const archivo = await fetch(url)
    expect(archivo.status).toBe(200)
    expect(archivo.headers.get('content-disposition')).toContain('anuncio.mp4')
  }, 30_000)

  it('un video de hace 30 días o ya borrado responde 404', async () => {
    for (const cambios of [{ creado_en: haceDias(31) }, { archivo_borrado_en: haceDias(0) }]) {
      const video = await version(await anuncio({ estado: 'listo' }), cambios)
      expect((await pedir('GET', `/versiones/${video}/descarga`)).estado).toBe(404)
    }
  }, 30_000)

  it('firma la imagen de cada escena del anuncio propio', async () => {
    const id = await anuncio({ estado: 'listo' })
    const ruta = `${ana.usuarioId}/${id}/escena-1.png`
    await subir('clips', ruta, 'image/png')
    const escena = { usuario_id: ana.usuarioId, anuncio_id: id, prompt: 'a', texto_voz: 'b' }
    await directo('rest/v1/escena', 'POST', [
      { ...escena, orden: 1, ruta_imagen: ruta },
      { ...escena, orden: 2, ruta_imagen: null }
    ])
    const { cuerpo } = await pedir('GET', `/archivos?anuncio=${id}`)
    expect(cuerpo.urls.escenas).toEqual([
      { orden: 1, imagen: expect.stringContaining('token=') },
      { orden: 2, imagen: null }
    ])
    expect(cuerpo.urls.miniatura).toBe(cuerpo.urls.escenas[0].imagen)
  }, 30_000)
})

describe('ANU-004: papelera', () => {
  it.each(['en_fila', 'generando', 'montando'])('un anuncio %s responde 409 y se queda', async (estado) => {
    const id = await anuncio({ estado })
    expect((await pedir('POST', `/anuncios/${id}/papelera`)).estado).toBe(409)
    expect(await guardado(id)).toMatchObject({ estado, borrado_en: null })
  })

  it('va a la papelera y vuelve con su estado; repetir no cambia la fecha', async () => {
    const id = await anuncio({ estado: 'listo' })
    const primero = await pedir('POST', `/anuncios/${id}/papelera`)
    expect(primero.estado).toBe(200)
    expect(primero.cuerpo.borrado_en).toEqual(expect.any(String))
    expect((await pedir('POST', `/anuncios/${id}/papelera`)).cuerpo.borrado_en).toBe(primero.cuerpo.borrado_en)

    const vuelta = await pedir('POST', `/anuncios/${id}/restaurar`)
    expect(vuelta.cuerpo).toMatchObject({ estado: 'listo', borrado_en: null })
    expect(vuelta.cuerpo).not.toHaveProperty('workflow_run_id')
  })

  it('pasados 30 días o ya borrado del todo, no se recupera', async () => {
    for (const cambios of [{ borrado_en: haceDias(31) }, { borrado_en: haceDias(31), purgado_en: haceDias(1) }]) {
      const id = await anuncio({ estado: 'listo', ...cambios })
      expect((await pedir('POST', `/anuncios/${id}/restaurar`)).estado).toBe(404)
      expect((await guardado(id)).borrado_en).not.toBeNull()
    }
  })

  it('continuar lo que no está en error, o está en la papelera, responde 409', async () => {
    expect((await pedir('POST', `/anuncios/${await anuncio({ estado: 'listo' })}/continuar`)).estado).toBe(409)
    const borrado = await anuncio({ estado: 'error', borrado_en: haceDias(1) })
    expect((await pedir('POST', `/anuncios/${borrado}/continuar`)).estado).toBe(409)
  })
})
