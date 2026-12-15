// ANU-006: con 10 en marcha el siguiente espera en fila y arranca cuando se libera un lugar, con el
// run real de workflows/anuncio.ts contra la Supabase de pruebas de .env.local.
import { buildWorkflowTests, setupWorkflowTests, teardownWorkflowTests } from '@workflow/vitest'
import { loadEnv } from 'vite'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { arrancarAnuncio } from '../../src/modules/aprobaciones/index.server'
import { crearRun, type Banco } from './run'

Object.assign(process.env, { ...loadEnv('test', process.cwd(), ''), ...process.env, MODO_PRUEBA: '1' })

const opciones = { rootDir: 'node_modules/.cache/workflow-fila' }

let banco: Banco

beforeAll(async () => {
  await buildWorkflowTests(opciones)
  await setupWorkflowTests(opciones)
  banco = await crearRun('fila')
}, 120_000)

afterAll(async () => {
  await banco?.borrar()
  await teardownWorkflowTests()
})

// Cada caso empieza con la cuenta sin nada en marcha.
afterEach(async () => {
  await banco.cancelarRuns()
  await banco.cuenta.api(
    `rest/v1/anuncio?usuario_id=eq.${banco.usuarioId}&estado=in.(en_fila,generando,montando)`,
    'PATCH',
    { estado: 'error', en_fila_desde: null }
  )
})

const ESCENAS = Array.from({ length: 8 }, () => ({ prompt: 'una mesa', texto_voz: 'a'.repeat(100), efecto_sonido: null }))

const enMarcha = async () =>
  (await banco.cuenta.api(`rest/v1/anuncio?usuario_id=eq.${banco.usuarioId}&estado=in.(generando,montando)&select=id`))
    .length

/** Ocupa lugares sin run: solo cuentan para la fila. */
async function ocupar(cuantos: number) {
  for (let i = 0; i < cuantos; i++) await banco.crearAnuncio({ estado: 'generando' })
}

/** El 11.º: con su «sí» dado cuando ya no hay lugar. */
async function encolado() {
  const id = await banco.anuncioPorAprobar(ESCENAS)
  await banco.decirQueSi(id)
  await banco.hasta(id, async () => (await banco.anuncio(id)).estado === 'en_fila')
  expect((await banco.anuncio(id)).en_fila_desde).not.toBeNull()
  expect(await banco.gastos(id)).toEqual([])
  expect(await enMarcha()).toBe(10)
  return id
}

async function arranca(id: string) {
  await banco.hasta(id, async () => (await banco.gastos(id)).length > 0)
  expect(await banco.anuncio(id)).toMatchObject({ estado: 'generando', en_fila_desde: null })
  expect(await enMarcha()).toBe(10)
}

describe('ANU-006: la fila de 10', () => {
  it('el siguiente espera sin gastar y arranca cuando otro termina en error', async () => {
    await ocupar(9)
    // El décimo está montando sin piezas: su run falla el montaje y suelta el lugar.
    const decimo = await banco.cuenta.anuncio(ESCENAS)
    await banco.cuenta.api(`rest/v1/anuncio?id=eq.${decimo}`, 'PATCH', { estado: 'montando' })
    const siguiente = await encolado()

    await arrancarAnuncio(banco.usuarioId, decimo)
    expect(await (await banco.run(decimo)).returnValue).toBe('error')

    await arranca(siguiente)
  }, 180_000)

  it('pedir un «sí» nuevo libera el lugar, y al darlo vuelve a la fila', async () => {
    await ocupar(9)
    const decimo = await banco.cuenta.anuncio(ESCENAS, { aprobado: 100_000 })
    const siguiente = await encolado()

    await arrancarAnuncio(banco.usuarioId, decimo)
    await banco.hasta(decimo, async () => (await banco.anuncio(decimo)).estado === 'por_aprobar')
    await arranca(siguiente)

    await banco.decirQueSi(decimo)
    await banco.hasta(decimo, async () => (await banco.anuncio(decimo)).estado === 'en_fila')
    expect(await enMarcha()).toBe(10)
  }, 180_000)
})
