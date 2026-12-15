// ANU-008, MON-003 y GUI-011: «Continuar» con el run real de workflows/anuncio.ts, contra la Supabase
// de pruebas de .env.local y montando de verdad en este equipo.
import { buildWorkflowTests, setupWorkflowTests, teardownWorkflowTests } from '@workflow/vitest'
import { loadEnv } from 'vite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { continuarAnuncio } from '../../src/modules/anuncios/index.server'
import { generar } from '../../src/modules/generacion/index.server'
import { hastaElFinal } from './piezas'
import { crearRun, type Banco } from './run'

Object.assign(process.env, { ...loadEnv('test', process.cwd(), ''), ...process.env, MODO_PRUEBA: '1' })

const opciones = { rootDir: 'node_modules/.cache/workflow-reanudar' }

let banco: Banco

beforeAll(async () => {
  await buildWorkflowTests(opciones)
  await setupWorkflowTests(opciones)
  banco = await crearRun('reanudar')
}, 120_000)

afterAll(async () => {
  await banco?.borrar()
  await teardownWorkflowTests()
})

const ESCENAS = [
  { prompt: 'una mujer muestra el termo', texto_voz: 'Se te enfría el café muy rápido.', efecto_sonido: null }
]

type Monto = { monto_reservado_microusd: number; monto_real_microusd: number | null }

const cambiar = (ruta: string, cambios: object) => banco.cuenta.api(`rest/v1/${ruta}`, 'PATCH', cambios)

/** Un anuncio con todas sus piezas ya pagadas y guardadas, que falló después. */
async function fallado() {
  const id = await banco.cuenta.anuncio(ESCENAS)
  expect(await hastaElFinal(() => generar(banco.usuarioId, id))).toEqual({ estado: 'listo' })
  await cambiar(`anuncio?id=eq.${id}`, { estado: 'error', error_mensaje: 'No pudimos montar tu video.' })
  return id
}

describe('ANU-008: continuar un anuncio en error', () => {
  it('con todas las piezas guardadas monta sin cobrar y termina listo', async () => {
    const id = await fallado()
    const antes = await banco.gastos(id)

    expect(await continuarAnuncio(banco.usuarioId, id)).toMatchObject({ estado: 'montando', error_mensaje: null })
    await banco.hasta(id, async () => (await banco.anuncio(id)).estado === 'listo')

    expect(await banco.gastos(id)).toEqual(antes)
    expect(await banco.aprobaciones(id)).toHaveLength(1)
    expect(await banco.versiones(id)).toHaveLength(1)
  }, 300_000)

  it('si falta una pieza cotiza solo esa, no gasta sin el «sí» y después termina', async () => {
    const id = await fallado()
    const antes = await banco.gastos(id)
    // El clip nunca se hizo: el proveedor no lo cobró.
    const clip = antes.find((g) => g.concepto === 'video')!
    const [{ monto_reservado_microusd: precio }] = await banco.cuenta.api<Monto[]>(`rest/v1/gasto?id=eq.${clip.id}`)
    await cambiar(`gasto?id=eq.${clip.id}`, { estado: 'fallido', monto_real_microusd: 0, id_externo: null })
    await cambiar(`escena?anuncio_id=eq.${id}`, { ruta_clip: null })
    const filas = await banco.cuenta.api<Monto[]>(`rest/v1/gasto?anuncio_id=eq.${id}`)
    const gastado = filas.reduce((total, g) => total + (g.monto_real_microusd ?? g.monto_reservado_microusd), 0)

    expect(await continuarAnuncio(banco.usuarioId, id)).toMatchObject({ estado: 'por_aprobar', error_mensaje: null })
    const pendiente = (await banco.aprobaciones(id)).filter((a) => a.decision === 'pendiente')
    expect(pendiente).toEqual([
      expect.objectContaining({ motivo: 'reanudar', costo_estimado_microusd: gastado + precio })
    ])
    expect(await banco.gastos(id)).toHaveLength(antes.length)
    // Tocar dos veces no crea otra pendiente.
    await expect(continuarAnuncio(banco.usuarioId, id)).rejects.toMatchObject({ codigo: 'CONFLICTO' })
    expect(await banco.aprobaciones(id)).toHaveLength(2)

    await banco.decirQueSi(id)
    await banco.hasta(id, async () => (await banco.anuncio(id)).estado === 'listo')

    const nuevos = (await banco.gastos(id)).filter((g) => !antes.some((a) => a.id === g.id))
    expect(nuevos).toEqual([expect.objectContaining({ concepto: 'video', estado: 'confirmado' })])
  }, 300_000)
})

describe('GUI-011: intentar de nuevo un guion fallido', () => {
  it('devuelve el anuncio de error a borrador sin pedir ni cobrar nada', async () => {
    const id = await banco.crearAnuncio({ estado: 'error', error_mensaje: 'No salió dos veces.' })

    expect(await continuarAnuncio(banco.usuarioId, id)).toMatchObject({ estado: 'borrador', error_mensaje: null })
    expect(await banco.aprobaciones(id)).toEqual([])
    expect(await banco.gastos(id)).toEqual([])
  })
})
