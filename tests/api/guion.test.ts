// GUI-002, 006 y 009 contra la Supabase de pruebas, con un modelo de mentira que se puede mirar.
import express, { type NextFunction, type Request, type Response } from 'express'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { maximoGuionMicrousd } from '../../src/modules/aprobaciones'
import { rutasCuentas } from '../../src/modules/cuentas/index.server'
import { escribirElGuion, rutasGuiones } from '../../src/modules/guiones/index.server'
import { respuestaDeError } from '../../src/shared/errores'
import { crearSesionDePrueba, exigirPruebas, variablesDePrueba, type SesionDePrueba } from './sesion'

const correo = `guion-${randomUUID()}@prueba.local`
const env = { ...variablesDePrueba(), CORREOS_PERMITIDOS: correo }
const { url: supabase, secreta } = exigirPruebas(env)
Object.assign(process.env, env)

let ana: SesionDePrueba
let servidor: Server
const producto = randomUUID()
const maximo = maximoGuionMicrousd('claude')
const pedido = { modelo: 'claude', maximo_mostrado_microusd: maximo }

type Fila = Record<string, unknown>

async function directo<T = Fila[]>(ruta: string, method = 'GET', cuerpo?: object): Promise<T> {
  const res = await fetch(`${supabase}/${ruta}`, {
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
  if (!res.ok) throw new Error(`${method} ${ruta.split('?')[0]} respondió ${res.status}`)
  return res.json() as Promise<T>
}

const filas = (tabla: string, anuncioId: string) =>
  directo(`rest/v1/${tabla}?anuncio_id=eq.${anuncioId}&order=creado_en`)
const anuncioGuardado = async (id: string) => (await directo(`rest/v1/anuncio?id=eq.${id}`))[0]

async function anuncio(estilo = 'ugc') {
  const id = randomUUID()
  await directo('rest/v1/anuncio', 'POST', { id, usuario_id: ana.usuarioId, producto_id: producto, estilo })
  return id
}

type Resolver = NonNullable<NonNullable<Parameters<typeof escribirElGuion>[3]>['resolverModelo']>

/** Modelo que corre `antes` y responde `texto`; si `texto` es null, no responde. */
const modelo =
  (texto: string | null, antes: () => Promise<void> = async () => {}): Resolver =>
  (id) => ({
    specificationVersion: 'v4',
    provider: 'de-prueba',
    modelId: id,
    supportedUrls: {},
    doGenerate: async () => {
      await antes()
      if (texto === null) throw new Error('caído')
      return {
        content: [{ type: 'text', text: texto }],
        finishReason: { unified: 'stop', raw: 'stop' },
        usage: {
          inputTokens: { total: 0, noCache: 0, cacheRead: 0, cacheWrite: 0 },
          outputTokens: { total: 0, text: 0, reasoning: 0 }
        },
        providerMetadata: { gateway: { cost: '0.001' } },
        warnings: []
      }
    },
    doStream: async () => {
      throw new Error('no transmite')
    }
  })

// 8 escenas de 100 letras: 800 en total.
const bueno = JSON.stringify({
  escenas: Array.from({ length: 8 }, () => ({
    prompt_visual: 'una mesa',
    texto_voz: 'a'.repeat(100),
    efecto_sonido: null
  }))
})

async function pedir(method: string, ruta: string, cuerpo: object) {
  const { port } = servidor.address() as AddressInfo
  const res = await fetch(`http://127.0.0.1:${port}/api${ruta}`, {
    method,
    headers: { authorization: `Bearer ${ana.token}`, 'content-type': 'application/json' },
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(30_000)
  })
  return { estado: res.status, cuerpo: await res.json() }
}

beforeAll(async () => {
  ana = await crearSesionDePrueba(correo, env)
  await directo('rest/v1/producto', 'POST', {
    id: producto,
    usuario_id: ana.usuarioId,
    nombre: 'Termo',
    precio: 59900,
    moneda: 'COP',
    pais: 'CO',
    oferta: '2x1',
    fotos: [`${ana.usuarioId}/${producto}/foto.jpg`]
  })

  const app = express()
  app.use(express.json())
  app.use('/api', rutasCuentas, rutasGuiones)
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
  if (ana) await directo(`auth/v1/admin/users/${ana.usuarioId}`, 'DELETE')
})

describe('GUI-002: el «sí» antes del modelo', () => {
  it('cuando el modelo recibe la llamada, el «sí» ya está registrado con su máximo', async () => {
    const id = await anuncio()
    let visto: { aprobaciones: Fila[]; gastos: Fila[] } | undefined
    const antes = async () => {
      visto = { aprobaciones: await filas('aprobacion', id), gastos: await filas('gasto', id) }
    }
    await escribirElGuion(ana.usuarioId, id, pedido, { resolverModelo: modelo(bueno, antes) })

    expect(visto?.aprobaciones).toEqual([
      expect.objectContaining({ motivo: 'guion', decision: 'aprobada', incremento_microusd: maximo })
    ])
    expect(visto?.gastos).toEqual([
      expect.objectContaining({
        estado: 'enviado',
        monto_reservado_microusd: maximo,
        aprobacion_id: visto?.aprobaciones[0].id
      })
    ])
    expect((await filas('gasto', id))[0]).toMatchObject({ estado: 'confirmado', monto_real_microusd: 1000 })
    expect(await anuncioGuardado(id)).toMatchObject({ estado: 'por_aprobar', costo_real_microusd: 1000 })
  }, 30_000)

  it('si el máximo que vio la persona no es el vigente responde 409 y no registra nada', async () => {
    const id = await anuncio()
    const res = await pedir('POST', `/anuncios/${id}/guion`, { ...pedido, maximo_mostrado_microusd: maximo - 1 })
    expect(res.estado).toBe(409)
    expect(await filas('aprobacion', id)).toEqual([])
    expect(await filas('gasto', id)).toEqual([])
  })

  it('un estilo sin guía responde 400 sin registrar el «sí»', async () => {
    const id = await anuncio('esqueleto')
    expect((await pedir('POST', `/anuncios/${id}/guion`, pedido)).estado).toBe(400)
    expect(await filas('aprobacion', id)).toEqual([])
  })

  it('un segundo toque mientras se escribe no paga dos veces', async () => {
    const id = await anuncio()
    let segundo: unknown
    const antes = async () => {
      segundo = await escribirElGuion(ana.usuarioId, id, pedido, { resolverModelo: modelo(bueno) }).catch(
        (error: unknown) => error
      )
    }
    await escribirElGuion(ana.usuarioId, id, pedido, { resolverModelo: modelo(bueno, antes) })
    expect(segundo).toMatchObject({ codigo: 'CONFLICTO' })
    expect(await filas('gasto', id)).toEqual([expect.objectContaining({ estado: 'confirmado' })])
  }, 30_000)

  it('si ningún modelo responde no se cobra y el anuncio sigue en borrador', async () => {
    const id = await anuncio()
    await expect(
      escribirElGuion(ana.usuarioId, id, pedido, { resolverModelo: modelo(null) })
    ).rejects.toMatchObject({ codigo: 'CONFLICTO' })
    expect((await filas('gasto', id))[0]).toMatchObject({ estado: 'fallido' })
    expect(await anuncioGuardado(id)).toMatchObject({ estado: 'borrador', costo_real_microusd: 0 })
  }, 30_000)

  it('si el guion no sirve dos veces queda en error y el cobro queda dudoso', async () => {
    const id = await anuncio()
    await expect(
      escribirElGuion(ana.usuarioId, id, pedido, { resolverModelo: modelo('{"escenas":[]}') })
    ).rejects.toMatchObject({ codigo: 'CONFLICTO' })
    expect((await filas('gasto', id))[0]).toMatchObject({ estado: 'dudoso' })
    expect(await anuncioGuardado(id)).toMatchObject({
      estado: 'error',
      error_mensaje: expect.stringContaining('dos veces')
    })
  }, 30_000)
})

describe('GUI-006 y GUI-009: editar escenas', () => {
  let id: string
  const editar = (orden: number, texto_voz: string) =>
    pedir('PUT', `/anuncios/${id}/escenas/${orden}`, { texto_voz })
  const guardadas = async (texto: string) => (await filas('escena', id)).filter((e) => e.texto_voz === texto)

  beforeAll(async () => {
    id = await anuncio()
    await escribirElGuion(ana.usuarioId, id, pedido, { resolverModelo: modelo(bueno) })
  }, 30_000)

  it('rechaza lo que no cabe diciendo cuánto sobra o falta, sin guardar', async () => {
    expect((await editar(1, 'b'.repeat(153))).cuerpo.error.mensaje).toContain('Sobran 3 caracteres')
    expect((await editar(1, 'b')).estado).toBe(200)
    // Ya van 701: recortar otra escena a 90 deja el total en 691.
    const corta = await editar(2, 'b'.repeat(90))
    expect(corta.estado).toBe(400)
    expect(corta.cuerpo.error.mensaje).toContain('faltan 9 caracteres')
    expect(await guardadas('b'.repeat(90))).toEqual([])
  })

  it('después del primer «sí» de generación responde 409', async () => {
    const pendiente = (await filas('aprobacion', id)).find((a) => a.decision === 'pendiente')!
    await directo(`rest/v1/aprobacion?id=eq.${pendiente.id}`, 'PATCH', {
      decision: 'aprobada',
      incremento_microusd: 0, // no suma a los topes de otras pruebas
      decidida_en: new Date().toISOString()
    })
    expect((await editar(3, 'c'.repeat(100))).estado).toBe(409)
    expect(await guardadas('c'.repeat(100))).toEqual([])
  })
})
