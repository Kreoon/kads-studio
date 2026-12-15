// APR-003, 004, 005 y 008: POST /api/aprobaciones/:id contra la Supabase de pruebas, con el run real.
import { buildWorkflowTests, setupWorkflowTests, teardownWorkflowTests, waitForSleep } from '@workflow/vitest'
import express, { type NextFunction, type Request, type Response } from 'express'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getRun } from 'workflow/api'
import { maximoGuionMicrousd } from '../../src/modules/aprobaciones'
import { arrancarAnuncio, rutasAprobaciones } from '../../src/modules/aprobaciones/index.server'
import { rutasCuentas } from '../../src/modules/cuentas/index.server'
import { escribirElGuion, rutasGuiones } from '../../src/modules/guiones/index.server'
import { respuestaDeError } from '../../src/shared/errores'
import { crearSesionDePrueba, exigirPruebas, variablesDePrueba, type SesionDePrueba } from './sesion'

const correos = [`aprueba-${randomUUID()}@prueba.local`, `otra-${randomUUID()}@prueba.local`]
const env = { ...variablesDePrueba(), CORREOS_PERMITIDOS: correos.join(','), MODO_PRUEBA: '1' }
const { url: supabase, secreta } = exigirPruebas(env)
Object.assign(process.env, env)

// Carpeta propia: la otra prueba con workflows compila a la vez.
const opciones = { rootDir: 'node_modules/.cache/workflow-api' }
const HOLGADO = '1000000'

let ana: SesionDePrueba
let beto: SesionDePrueba
let servidor: Server
const producto = randomUUID()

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

async function pedir(ruta: string, cuerpo: object, quien = ana) {
  const { port } = servidor.address() as AddressInfo
  const res = await fetch(`http://127.0.0.1:${port}/api${ruta}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${quien.token}`, 'content-type': 'application/json' },
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(30_000)
  })
  return { estado: res.status, cuerpo: await res.json() }
}

const anuncio = async (id: string) => (await directo(`rest/v1/anuncio?id=eq.${id}`))[0]
const aprobacion = async (id: string) => (await directo(`rest/v1/aprobacion?id=eq.${id}`))[0]

const pedidoGuion = { modelo: 'claude', maximo_mostrado_microusd: maximoGuionMicrousd('claude') }

/**
 * Deja un anuncio con su guion y el run esperando. Con `porRuta` lo pide como la pantalla (5 por
 * minuto); sin ella hace lo mismo sin pasar por HTTP.
 */
async function porAprobar({ porRuta = false } = {}) {
  const id = randomUUID()
  await directo('rest/v1/anuncio', 'POST', { id, usuario_id: ana.usuarioId, producto_id: producto, estilo: 'ugc' })
  let escrito: { aprobacion: unknown }
  if (porRuta) {
    const res = await pedir(`/anuncios/${id}/guion`, pedidoGuion)
    expect(res.estado).toBe(200)
    escrito = res.cuerpo
  } else {
    escrito = await escribirElGuion(ana.usuarioId, id, pedidoGuion)
    await arrancarAnuncio(ana.usuarioId, id)
  }
  const run = getRun(String((await anuncio(id)).workflow_run_id))
  await waitForSleep(run)
  const { id: aprobacionId, costo_estimado_microusd: costo } = escrito.aprobacion as {
    id: string
    costo_estimado_microusd: number
  }
  return { id, run, aprobacionId, costo }
}

const si = (costo: number) => ({ decision: 'aprobada', costo_mostrado_microusd: costo })

beforeAll(async () => {
  await buildWorkflowTests(opciones)
  await setupWorkflowTests(opciones)
  ana = await crearSesionDePrueba(correos[0], env)
  beto = await crearSesionDePrueba(correos[1], env)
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
  app.use('/api', rutasCuentas, rutasGuiones, rutasAprobaciones)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Express reconoce el manejador de errores por sus 4 argumentos.
  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const { estado, cuerpo } = respuestaDeError(error)
    res.status(estado).json(cuerpo)
  })
  // Puerto del rango que el nodo de desarrollo deja conectar.
  do {
    servidor = app.listen(48000 + Math.floor(Math.random() * 1000), '127.0.0.1')
  } while (!(await once(servidor, 'listening').then(() => true, () => false)))
  process.env.TOPE_DIARIO_USD = HOLGADO
  process.env.TOPE_MENSUAL_USD = HOLGADO
}, 120_000)

afterAll(async () => {
  servidor?.close()
  for (const cuenta of [ana, beto]) {
    if (cuenta) await directo(`auth/v1/admin/users/${cuenta.usuarioId}`, 'DELETE')
  }
  await teardownWorkflowTests()
})

describe('APR-003: el «sí» se registra una sola vez', () => {
  it('dos toques a la vez: uno decide y el otro responde 409; el run sigue', async () => {
    // Por la ruta del guion: es ella la que arranca el run.
    const { id, run, aprobacionId, costo } = await porAprobar({ porRuta: true })

    const respuestas = await Promise.all([
      pedir(`/aprobaciones/${aprobacionId}`, si(costo)),
      pedir(`/aprobaciones/${aprobacionId}`, si(costo))
    ])

    expect(respuestas.map((r) => r.estado).sort()).toEqual([200, 409])
    const buena = respuestas.find((r) => r.estado === 200)!.cuerpo
    expect(buena).toMatchObject({ id: aprobacionId, anuncio_id: id, decision: 'aprobada' })
    expect(buena).not.toHaveProperty('hook_token')
    // El run sale de la espera y sigue a generar; lo que pasa después es de tests/flujo/completo.test.ts.
    await expect.poll(async () => (await anuncio(id)).estado, { timeout: 30_000 }).not.toBe('por_aprobar')
    await run.cancel()
    expect(await anuncio(id)).toMatchObject({ costo_aprobado_microusd: costo })
    expect(await directo(`rest/v1/aprobacion?anuncio_id=eq.${id}&motivo=eq.generacion_inicial`)).toHaveLength(1)
  }, 60_000)
})

describe('APR-004: el costo mostrado ya no es el vigente', () => {
  it('rechaza el «sí», dice el costo nuevo y sigue pendiente', async () => {
    const { run, aprobacionId, costo } = await porAprobar()

    const res = await pedir(`/aprobaciones/${aprobacionId}`, si(costo - 1))

    expect(res.estado).toBe(409)
    expect(res.cuerpo.error).toMatchObject({
      codigo: 'CONFLICTO',
      mensaje: expect.stringContaining('El costo cambió'),
      campos: { costo_estimado_microusd: String(costo) }
    })
    expect(await aprobacion(aprobacionId)).toMatchObject({ decision: 'pendiente' })
    await run.cancel()
  }, 60_000)
})

describe('APR-008: los topes', () => {
  it.each([
    ['TOPE_DIARIO_USD', 'hoy'],
    ['TOPE_MENSUAL_USD', 'mes']
  ])('si se supera %s responde 402 y explica por qué', async (variable, palabra) => {
    const { run, aprobacionId, costo } = await porAprobar()
    process.env[variable] = '0'
    try {
      const res = await pedir(`/aprobaciones/${aprobacionId}`, si(costo))
      expect(res.estado).toBe(402)
      expect(res.cuerpo.error).toMatchObject({ codigo: 'TOPE', mensaje: expect.stringContaining(palabra) })
      expect(await aprobacion(aprobacionId)).toMatchObject({ decision: 'pendiente' })
    } finally {
      process.env[variable] = HOLGADO
      await run.cancel()
    }
  }, 60_000)
})

describe('APR-005: «no»', () => {
  it('deja el anuncio rechazado sin llamadas pagas de generación', async () => {
    const { id, run, aprobacionId, costo } = await porAprobar()

    const res = await pedir(`/aprobaciones/${aprobacionId}`, {
      decision: 'rechazada',
      costo_mostrado_microusd: costo
    })

    expect(res.estado).toBe(200)
    expect(await run.returnValue).toBe('rechazada')
    expect(await anuncio(id)).toMatchObject({ estado: 'rechazado' })
    // Solo el guion, que se aprobó aparte.
    expect(await directo(`rest/v1/gasto?anuncio_id=eq.${id}&concepto=neq.guion`)).toEqual([])
  }, 60_000)
})

describe('quién y qué puede entrar', () => {
  it('lo ajeno y lo que no existe responden 404; una entrada inválida, 400', async () => {
    const { run, aprobacionId, costo } = await porAprobar()

    expect((await pedir(`/aprobaciones/${aprobacionId}`, si(costo), beto)).estado).toBe(404)
    expect((await pedir(`/aprobaciones/${randomUUID()}`, si(costo))).estado).toBe(404)
    expect((await pedir('/aprobaciones/no-es-un-id', si(costo))).estado).toBe(404)
    expect((await pedir(`/aprobaciones/${aprobacionId}`, { decision: 'quizas' })).estado).toBe(400)
    expect(await aprobacion(aprobacionId)).toMatchObject({ decision: 'pendiente' })
    await run.cancel()
  }, 60_000)
})
