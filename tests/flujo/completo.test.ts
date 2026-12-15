// MON-005, GEN-001 y GEN-003: del «sí» al MP4 con el run real de workflows/anuncio.ts, contra la
// Supabase de pruebas de .env.local y montando de verdad en este equipo.
import { buildWorkflowTests, setupWorkflowTests, teardownWorkflowTests } from '@workflow/vitest'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { loadEnv } from 'vite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { arrancarAnuncio } from '../../src/modules/aprobaciones/index.server'
import { crearRun, type Banco } from './run'

Object.assign(process.env, { ...loadEnv('test', process.cwd(), ''), ...process.env, MODO_PRUEBA: '1' })

const opciones = { rootDir: 'node_modules/.cache/workflow-completo' }

let banco: Banco

beforeAll(async () => {
  await buildWorkflowTests(opciones)
  await setupWorkflowTests(opciones)
  banco = await crearRun('completo')
}, 120_000)

afterAll(async () => {
  await banco?.borrar()
  await teardownWorkflowTests()
})

const GUION = [
  'Se te enfría el café antes del primer sorbo',
  'A mí me pasaba todas las mañanas',
  'Hasta que probé este termo',
  'Lo llenas a las siete y sigue caliente',
  'No gotea aunque lo metas en el bolso',
  'Se lava en un minuto y no guarda olor',
  'Hoy llevas dos por el precio de uno',
  'Pídelo ya y pagas cuando llegue'
].map((texto_voz, i) => ({
  prompt: `toma ${i + 1}: una mujer muestra el termo en su cocina`,
  texto_voz,
  efecto_sonido: i === 0 ? 'clic' : null
}))

describe('del «sí» al MP4', () => {
  it('termina listo con su video, aunque el proceso se corte a mitad, sin repetir pasos ni cobros', async () => {
    const id = await banco.anuncioPorAprobar(GUION)
    await banco.decirQueSi(id)

    // Se corta mientras duerme entre dos vueltas: ya hay cobros hechos y tareas en vuelo.
    const primero = await banco.run(id)
    await banco.hastaQueRepose(id)
    const antes = await banco.gastos(id)
    expect(antes.length).toBeGreaterThan(0)
    expect(await banco.anuncio(id)).toMatchObject({ estado: 'generando' })
    await primero.cancel()

    await arrancarAnuncio(banco.usuarioId, id)
    const segundo = await banco.run(id)
    expect(segundo.runId).not.toBe(primero.runId)
    await banco.hasta(id, async () => (await banco.anuncio(id)).estado === 'listo')
    expect(await segundo.returnValue).toBe('listo')

    expect(await banco.anuncio(id)).toMatchObject({ estado: 'listo', progreso: 100, error_mensaje: null })
    const gastos = await banco.gastos(id)
    // Personaje, música, 8 × (voz, imagen, clip) y un efecto: uno de cada y todos confirmados.
    expect(gastos).toHaveLength(1 + 1 + 8 * 3 + 1)
    expect(new Set(gastos.map((g) => `${g.concepto}:${g.escena_id}`)).size).toBe(gastos.length)
    expect(gastos.every((g) => g.estado === 'confirmado')).toBe(true)
    expect(gastos.map((g) => g.id)).toEqual(expect.arrayContaining(antes.map((g) => g.id)))
    expect(await banco.aprobaciones(id)).toHaveLength(1)

    const versiones = await banco.versiones(id)
    expect(versiones).toEqual([expect.objectContaining({ numero: 1, ruta_mp4: `${banco.usuarioId}/${id}/1.mp4` })])
    const mp4 = await banco.descargar(versiones[0].ruta_mp4)
    expect(mp4.tipo).toBe('video/mp4')
    expect(mp4.bytes.subarray(4, 8).toString()).toBe('ftyp')
    expect(mp4.bytes.byteLength).toBeGreaterThan(100_000)
    if (process.env.MP4_SALIDA) {
      await mkdir(dirname(process.env.MP4_SALIDA), { recursive: true })
      await writeFile(process.env.MP4_SALIDA, mp4.bytes)
    }

    // Arrancar otra vez un anuncio terminado no hace ni cobra nada.
    await arrancarAnuncio(banco.usuarioId, id)
    await (await banco.run(id)).returnValue
    expect(await banco.gastos(id)).toHaveLength(gastos.length)
    expect(await banco.versiones(id)).toHaveLength(1)
  }, 600_000)

  it('si lo aprobado no alcanza, espera el «sí» nuevo y termina', async () => {
    const id = await banco.cuenta.anuncio([{ prompt: 'un termo', texto_voz: 'Hola a todos.', efecto_sonido: null }], {
      aprobado: 100_000
    })
    await arrancarAnuncio(banco.usuarioId, id)
    await banco.hasta(id, async () => (await banco.anuncio(id)).estado === 'por_aprobar')

    const pedidas = (await banco.aprobaciones(id)).filter((a) => a.decision === 'pendiente')
    expect(pedidas).toEqual([expect.objectContaining({ motivo: 'sobrecosto' })])
    await banco.decirQueSi(id)

    await banco.hasta(id, async () => (await banco.anuncio(id)).estado === 'listo')
    expect(await (await banco.run(id)).returnValue).toBe('listo')
    const gastos = await banco.gastos(id)
    expect(new Set(gastos.map((g) => `${g.concepto}:${g.escena_id}`)).size).toBe(gastos.length)
    expect(await banco.versiones(id)).toHaveLength(1)
  }, 300_000)
})
