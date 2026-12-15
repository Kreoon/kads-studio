// APR-002, 005 y 006: el run real de workflows/anuncio.ts contra la Supabase de pruebas de .env.local.
import { buildWorkflowTests, setupWorkflowTests, teardownWorkflowTests, waitForSleep } from '@workflow/vitest'
import { randomUUID } from 'node:crypto'
import { loadEnv } from 'vite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getRun, resumeHook } from 'workflow/api'
import { arrancarAnuncio, pagar } from '../../src/modules/aprobaciones/index.server'

Object.assign(process.env, { ...loadEnv('test', process.cwd(), ''), ...process.env, MODO_PRUEBA: '1' })

// Carpeta propia: la otra prueba con workflows compila a la vez.
const opciones = { rootDir: 'node_modules/.cache/workflow-decision' }
const DIA_MS = 86_400_000

type Fila = Record<string, unknown>

// Supabase por HTTP: el SDK solo se importa dentro de datos/.
async function api<T = Fila[]>(ruta: string, method = 'GET', cuerpo?: object): Promise<T> {
  const clave = process.env.SUPABASE_SECRET_KEY!
  const res = await fetch(`${process.env.VITE_SUPABASE_URL}/${ruta}`, {
    method,
    headers: {
      apikey: clave,
      authorization: `Bearer ${clave}`,
      'content-type': 'application/json',
      prefer: 'return=representation'
    },
    body: cuerpo && JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(10_000)
  })
  if (!res.ok) throw new Error(`${method} ${ruta.split('?')[0]} respondió ${res.status}`)
  return res.json() as Promise<T>
}

let usuarioId: string
const productoId = randomUUID()

beforeAll(async () => {
  await buildWorkflowTests(opciones)
  await setupWorkflowTests(opciones)
  const usuario = await api<{ id: string }>('auth/v1/admin/users', 'POST', {
    email: `decision-${randomUUID()}@prueba.local`,
    password: randomUUID(),
    email_confirm: true
  })
  usuarioId = usuario.id
  await api('rest/v1/producto', 'POST', {
    id: productoId,
    usuario_id: usuarioId,
    nombre: 'Termo',
    precio: 10,
    moneda: 'USD',
    pais: 'CO',
    oferta: '2x1',
    fotos: [`${usuarioId}/${productoId}/foto.jpg`]
  })
}, 120_000)

afterAll(async () => {
  if (usuarioId) await api(`auth/v1/admin/users/${usuarioId}`, 'DELETE')
  await teardownWorkflowTests()
})

/** Un anuncio con su guion guardado y el run esperando la respuesta. */
async function anuncioEsperando() {
  const id = randomUUID()
  await api('rest/v1/anuncio', 'POST', { id, usuario_id: usuarioId, producto_id: productoId, estilo: 'ugc' })
  await api('rest/v1/rpc/guardar_guion', 'POST', {
    p_usuario_id: usuarioId,
    p_anuncio_id: id,
    p_escenas: Array.from({ length: 8 }, () => ({ prompt: 'una mesa', texto_voz: 'a'.repeat(100) }))
  })
  await arrancarAnuncio(usuarioId, id)
  const [{ workflow_run_id }] = await api(`rest/v1/anuncio?id=eq.${id}`)
  const run = getRun(String(workflow_run_id))
  const siesta = await waitForSleep(run)
  return { id, run, siesta }
}

const anuncio = async (id: string) => (await api(`rest/v1/anuncio?id=eq.${id}`))[0]
const aprobaciones = (id: string) => api(`rest/v1/aprobacion?anuncio_id=eq.${id}`)
const gastos = (id: string) => api(`rest/v1/gasto?anuncio_id=eq.${id}`)

describe('el run cotiza y espera', () => {
  it('deja una sola pendiente con su token y su plazo de 8 días, sin gastar', async () => {
    const { id, run } = await anuncioEsperando()
    const filas = await aprobaciones(id)

    expect(filas).toEqual([
      expect.objectContaining({
        motivo: 'generacion_inicial',
        decision: 'pendiente',
        hook_token: `anuncio:${id}`
      })
    ])
    expect(filas[0].costo_estimado_microusd).toBeGreaterThan(0)
    const plazo = Date.parse(String(filas[0].expira_en)) - Date.now()
    expect(plazo).toBeGreaterThan(8 * DIA_MS - 120_000)
    expect(plazo).toBeLessThanOrEqual(8 * DIA_MS + 120_000)
    expect(await anuncio(id)).toMatchObject({ estado: 'por_aprobar' })
    expect(await gastos(id)).toEqual([])

    // Arrancar otra vez no crea un segundo run.
    await arrancarAnuncio(usuarioId, id)
    expect(await anuncio(id)).toMatchObject({ workflow_run_id: run.runId })
    await run.cancel()
  }, 60_000)
})

describe('APR-005: «no» deja el anuncio rechazado', () => {
  it('el run termina y no queda ninguna llamada paga ni forma de hacerla', async () => {
    const { id, run } = await anuncioEsperando()
    const [pendiente] = await aprobaciones(id)
    const { resultado } = await api<{ resultado: string }>('rest/v1/rpc/decidir_aprobacion', 'POST', {
      p_usuario_id: usuarioId,
      p_aprobacion_id: pendiente.id,
      p_decision: 'rechazada',
      p_costo_mostrado_microusd: pendiente.costo_estimado_microusd,
      p_tope_diario_microusd: 0,
      p_tope_mensual_microusd: 0
    })
    expect(resultado).toBe('ok')
    await resumeHook(`anuncio:${id}`, {})

    expect(await run.returnValue).toBe('rechazada')
    expect(await anuncio(id)).toMatchObject({ estado: 'rechazado' })
    expect(await gastos(id)).toEqual([])

    let llamadas = 0
    const paso = {
      usuarioId,
      anuncioId: id,
      proveedor: 'apimart' as const,
      concepto: 'imagen' as const,
      modelo: 'modelo-de-prueba',
      clavePaso: `${id}:${id}:imagen:modelo-de-prueba:1`
    }
    const pago = await pagar(paso, 1000, async () => ({ resultado: { n: ++llamadas } }))
    expect(pago.estado).toBe('rechazado')
    expect(llamadas).toBe(0)
  }, 60_000)

  it('un aviso sin decisión registrada no cuenta como respuesta', async () => {
    const { id, run, siesta } = await anuncioEsperando()
    await resumeHook(`anuncio:${id}`, {})
    await run.wakeUp({ correlationIds: [siesta] })
    await waitForSleep(run)

    expect(await run.status).toBe('running')
    expect(await aprobaciones(id)).toEqual([expect.objectContaining({ decision: 'pendiente' })])
    await run.cancel()
  }, 60_000)
})

describe('APR-006: a los 8 días vence', () => {
  it('marca vencidos la aprobación y el anuncio, sin gastar', async () => {
    const { id, run, siesta } = await anuncioEsperando()
    // Que hayan pasado los 8 días: el plazo en la base y el temporizador del run.
    await api(`rest/v1/aprobacion?anuncio_id=eq.${id}`, 'PATCH', {
      expira_en: new Date(Date.now() - 1000).toISOString()
    })
    await run.wakeUp({ correlationIds: [siesta] })

    expect(await run.returnValue).toBe('vencida')
    expect(await anuncio(id)).toMatchObject({ estado: 'vencido' })
    expect(await aprobaciones(id)).toEqual([expect.objectContaining({ decision: 'vencida' })])
    expect(await gastos(id)).toEqual([])
  }, 60_000)
})
