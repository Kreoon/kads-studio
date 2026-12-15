// GEN-012: primero la voz; el clip se pide de los segundos del audio, hacia arriba, entre 3 y 15.
import { loadEnv } from 'vite'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { generar } from '../../src/modules/generacion/index.server'
import { crearCuenta, hastaElFinal, type Cuenta } from './piezas'

Object.assign(process.env, { ...loadEnv('test', process.cwd(), ''), ...process.env, MODO_PRUEBA: '1' })

/** Lo que dura la voz de cada escena, según su texto. */
const DURACIONES: Record<string, number> = { uno: 1.2, dos: 4, tres: 4.001, cuatro: 9.5, cinco: 22 }

const clips = vi.hoisted(() => [] as { prompt: string; duracion_s: number; vozUrl?: string }[])

vi.mock('../../src/modules/generacion/datos/elevenlabs', async (original) => {
  const real = await original<typeof import('../../src/modules/generacion/datos/elevenlabs')>()
  return {
    ...real,
    generarVoz: async ({ texto }: { texto: string }) => ({
      ...(await real.generarVoz({ texto })),
      duracion_s: DURACIONES[texto]
    })
  }
})

vi.mock('../../src/modules/generacion/datos/apimart', async (original) => {
  const real = await original<typeof import('../../src/modules/generacion/datos/apimart')>()
  return {
    ...real,
    crearClip: (pedido: Parameters<typeof real.crearClip>[0]) => {
      clips.push(pedido)
      // La muestra dura lo mínimo: aquí solo importa lo que se pidió.
      return real.crearClip({ ...pedido, duracion_s: 3 })
    }
  }
})

let cuenta: Cuenta

beforeAll(async () => {
  cuenta = await crearCuenta('duracion')
}, 30_000)

afterAll(async () => {
  await cuenta?.borrar()
})

describe('GEN-012: el clip dura lo que dura la voz', () => {
  it('redondea hacia arriba entre 3 y 15 y lo cobra por esos segundos', async () => {
    const textos = Object.keys(DURACIONES)
    const id = await cuenta.anuncio(textos.map((texto_voz) => ({ prompt: texto_voz, texto_voz, efecto_sonido: null })))

    expect(await hastaElFinal(() => generar(cuenta.usuarioId, id))).toEqual({ estado: 'listo' })

    const pedidos = Object.fromEntries(clips.map((c) => [c.prompt, c.duracion_s]))
    expect(pedidos).toEqual({ uno: 3, dos: 4, tres: 5, cuatro: 10, cinco: 15 })
    // El audio ya existía al pedir el clip: viaja en el pedido para sincronizar los labios.
    expect(clips.every((c) => c.vozUrl?.includes('/audios/'))).toBe(true)
    const videos = await cuenta.api<{ monto_reservado_microusd: number }[]>(
      `rest/v1/gasto?anuncio_id=eq.${id}&concepto=eq.video&select=monto_reservado_microusd`
    )
    expect(videos.map((v) => v.monto_reservado_microusd / 112_000).sort((a, b) => a - b)).toEqual([3, 4, 5, 10, 15])
  }, 120_000)
})
