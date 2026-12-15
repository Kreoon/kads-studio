// GEN-004, 005 y 013 contra la Supabase de pruebas de .env.local, en modo prueba.
import { loadEnv } from 'vite'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { pedirNuevoSi } from '../../src/modules/aprobaciones/index.server'
import { generar, type Generacion } from '../../src/modules/generacion/index.server'
import { crearCuenta, hastaElFinal, type Cuenta } from './piezas'

Object.assign(process.env, { ...loadEnv('test', process.cwd(), ''), ...process.env, MODO_PRUEBA: '1' })

const fallas = vi.hoisted(() => ({
  /** Modelos de voz pedidos, en orden. */
  voces: [] as string[],
  clips: [] as (string | undefined)[],
  vozCaida: false,
  videoCaido: false,
  esperasAlCrear: 0,
  esperasAlConsultar: 0,
  musicaIncierta: false,
  /** Tipos de tarea que no terminan. */
  calladas: [] as string[],
  musicas: 0
}))

vi.mock('../../src/modules/generacion/datos/elevenlabs', async (original) => {
  const real = await original<typeof import('../../src/modules/generacion/datos/elevenlabs')>()
  const { ErrorProveedor } = await import('../../src/modules/generacion/datos/apimart')
  return {
    ...real,
    generarVoz: async (pedido: Parameters<typeof real.generarVoz>[0]) => {
      const modelo = pedido.modelo ?? real.MODELOS_ELEVENLABS.voz
      fallas.voces.push(modelo)
      if (fallas.vozCaida && modelo === real.MODELOS_ELEVENLABS.voz) {
        throw new ErrorProveedor('elevenlabs', 'falla', 400)
      }
      return real.generarVoz(pedido)
    }
  }
})

vi.mock('../../src/modules/generacion/datos/apimart', async (original) => {
  const real = await original<typeof import('../../src/modules/generacion/datos/apimart')>()
  const pideEsperar = () => new real.ErrorProveedor('apimart', 'espera', 429, 7)
  return {
    ...real,
    crearImagen: async (pedido: Parameters<typeof real.crearImagen>[0]) => {
      if (fallas.esperasAlCrear-- > 0) throw pideEsperar()
      return real.crearImagen(pedido)
    },
    crearClip: async (pedido: Parameters<typeof real.crearClip>[0]) => {
      fallas.clips.push(pedido.modelo)
      if (fallas.videoCaido && pedido.modelo === real.MODELOS_APIMART.video) {
        throw new real.ErrorProveedor('apimart', 'falla', 400)
      }
      return real.crearClip({ ...pedido, duracion_s: 3 })
    },
    crearMusica: async (pedido: Parameters<typeof real.crearMusica>[0]) => {
      fallas.musicas++
      if (fallas.musicaIncierta) {
        fallas.musicaIncierta = false
        throw new real.ErrorProveedor('apimart', 'incierto')
      }
      return real.crearMusica(pedido)
    },
    consultar: async (...args: Parameters<typeof real.consultar>) => {
      if (fallas.esperasAlConsultar-- > 0) throw pideEsperar()
      if (fallas.calladas.includes(args[1])) return { estado: 'en_proceso' as const }
      return real.consultar(...args)
    }
  }
})

let cuenta: Cuenta

beforeAll(async () => {
  cuenta = await crearCuenta('fallas')
}, 30_000)

afterAll(async () => {
  await cuenta?.borrar()
})

// Un anuncio a medias deja tareas en vuelo, y esas ocupan los lugares de la cuenta (GEN-006).
afterEach(async () => {
  await cuenta.api(`rest/v1/anuncio?usuario_id=eq.${cuenta.usuarioId}&estado=eq.generando`, 'PATCH', { estado: 'error' })
})

beforeEach(() => {
  fallas.voces.length = 0
  fallas.clips.length = 0
  Object.assign(fallas, {
    vozCaida: false,
    videoCaido: false,
    esperasAlCrear: 0,
    esperasAlConsultar: 0,
    musicaIncierta: false,
    calladas: [],
    musicas: 0
  })
})

const ESCENA = { prompt: 'toma', texto_voz: 'Hola a todos.', efecto_sonido: null }

type FilaGasto = {
  id: string
  concepto: string
  modelo: string
  clave_paso: string
  estado: string
  error_codigo: string | null
  monto_reservado_microusd: number
  monto_real_microusd: number | null
}

const filas = (id: string, concepto: string) =>
  cuenta.api<FilaGasto[]>(`rest/v1/gasto?anuncio_id=eq.${id}&concepto=eq.${concepto}&order=creado_en`)

const avanzar = (id: string) => hastaElFinal(() => generar(cuenta.usuarioId, id))

function pedidoDe(resultado: Generacion) {
  if (resultado.estado !== 'necesita_si') throw new Error(`Se esperaba pedir un «sí», llegó ${resultado.estado}`)
  return resultado.pedido
}

/** Lo que hará el workflow con un pedido: registrarlo, recibir el «sí» y volver a la fila. */
async function decirQueSi(id: string, pedido: ReturnType<typeof pedidoDe>) {
  const { id: aprobacionId } = await pedirNuevoSi(cuenta.usuarioId, id, pedido)
  const decidida = await cuenta.api<{ resultado: string }>('rest/v1/rpc/decidir_aprobacion', 'POST', {
    p_usuario_id: cuenta.usuarioId,
    p_aprobacion_id: aprobacionId,
    p_decision: 'aprobada',
    p_costo_mostrado_microusd: pedido.totalMicrousd,
    p_tope_diario_microusd: 1_000_000_000_000,
    p_tope_mensual_microusd: 1_000_000_000_000
  })
  expect(decidida.resultado).toBe('ok')
  await cuenta.api('rest/v1/rpc/arrancar_o_encolar', 'POST', { p_usuario_id: cuenta.usuarioId, p_anuncio_id: id })
}

describe('GEN-005: dos fallas del mismo paso', () => {
  it('propone el alterno con su precio y solo lo usa con el «sí»', async () => {
    const id = await cuenta.anuncio([ESCENA])
    fallas.vozCaida = true

    const pedido = pedidoDe(await avanzar(id))

    expect(pedido.motivo).toBe('modelo_alterno')
    expect(pedido.desglose.alterno).toMatchObject({
      concepto: 'voz',
      modelo_anterior: 'eleven_multilingual_v2',
      anterior_microusd: ESCENA.texto_voz.length * 80,
      modelo: 'eleven_flash_v2_5',
      microusd: ESCENA.texto_voz.length * 40
    })
    expect(fallas.voces).toEqual(['eleven_multilingual_v2', 'eleven_multilingual_v2'])
    // Sin «sí» no se usa, por más veces que se repita.
    expect(await avanzar(id)).toMatchObject({ estado: 'necesita_si' })
    expect(fallas.voces).toHaveLength(2)
    const voz = await filas(id, 'voz')
    expect(voz.map((f) => [f.modelo, f.estado])).toEqual([
      ['eleven_multilingual_v2', 'fallido'],
      ['eleven_multilingual_v2', 'fallido']
    ])

    await decirQueSi(id, pedido)

    expect(await avanzar(id)).toEqual({ estado: 'listo' })
    expect(fallas.voces.at(-1)).toBe('eleven_flash_v2_5')
    expect((await filas(id, 'voz')).at(-1)).toMatchObject({ modelo: 'eleven_flash_v2_5', estado: 'confirmado' })
  }, 120_000)

  it('en un video sin labios propone el otro modelo de video', async () => {
    const id = await cuenta.anuncio([ESCENA], { estilo: 'esqueleto' })
    fallas.videoCaido = true

    const pedido = pedidoDe(await avanzar(id))

    expect(pedido.desglose.alterno).toMatchObject({ concepto: 'video', modelo: 'gemini-omni-1.1-flash' })
    expect(fallas.clips).toEqual(['gemini-omni-1.2-flash', 'gemini-omni-1.2-flash'])

    await decirQueSi(id, pedido)
    expect(await avanzar(id)).toEqual({ estado: 'listo' })
    expect(fallas.clips.at(-1)).toBe('gemini-omni-1.1-flash')
  }, 120_000)
})

describe('GEN-013: un 429 se espera', () => {
  it('al pedir y al consultar espera lo que dice el proveedor sin contarlo como falla', async () => {
    const id = await cuenta.anuncio([ESCENA])
    fallas.esperasAlCrear = 3

    // El personaje recibe 429 tres veces: con dos fallas ya se habría pausado.
    for (let vuelta = 0; vuelta < 3; vuelta++) {
      expect(await generar(cuenta.usuarioId, id)).toMatchObject({ estado: 'generando' })
    }
    fallas.esperasAlConsultar = 1
    expect(await generar(cuenta.usuarioId, id)).toMatchObject({ estado: 'generando' })

    expect(await avanzar(id)).toEqual({ estado: 'listo' })
    const imagenes = await filas(id, 'imagen')
    const esperas = imagenes.filter((f) => f.error_codigo === 'espera')
    expect(esperas).toHaveLength(3)
    expect(esperas.every((f) => f.estado === 'fallido' && f.monto_real_microusd === null)).toBe(true)
    expect(imagenes.every((f) => f.modelo === 'gpt-image-2.5-ext')).toBe(true)
  }, 120_000)

  it('dice cuánto esperar', async () => {
    const id = await cuenta.anuncio([ESCENA])
    await generar(cuenta.usuarioId, id)
    fallas.esperasAlConsultar = 10

    expect(await generar(cuenta.usuarioId, id)).toEqual({ estado: 'generando', esperar_s: 7 })
  }, 60_000)
})

describe('GEN-013: la espera máxima', () => {
  const haceMinutos = (id: string, concepto: string, minutos: number) =>
    cuenta.api(`rest/v1/gasto?anuncio_id=eq.${id}&concepto=eq.${concepto}&estado=eq.enviado`, 'PATCH', {
      enviado_en: new Date(Date.now() - minutos * 60_000).toISOString()
    })

  it.each([
    ['imagen', 10],
    ['musica', 10],
    ['video', 20]
  ])('una tarea de %s que pasa de %i minutos cuenta como falla', async (concepto, minutos) => {
    // Sin personaje: el clip solo espera la voz y la imagen de su escena.
    const id = await cuenta.anuncio([ESCENA], { estilo: 'esqueleto' })
    fallas.calladas = [concepto === 'musica' ? 'musica' : concepto === 'video' ? 'video' : 'imagen']
    for (let vuelta = 0; vuelta < 3; vuelta++) await generar(cuenta.usuarioId, id)

    await haceMinutos(id, concepto, minutos - 1)
    await generar(cuenta.usuarioId, id)
    expect((await filas(id, concepto))[0].estado).toBe('enviado')

    await haceMinutos(id, concepto, minutos + 1)
    await generar(cuenta.usuarioId, id)
    const [fila] = await filas(id, concepto)
    expect(fila).toMatchObject({
      estado: 'fallido',
      error_codigo: 'tiempo_agotado',
      // El proveedor aún podría cobrarla.
      monto_real_microusd: fila.monto_reservado_microusd
    })
  }, 90_000)

  it('dos veces sin modelo alterno deja la escena en error', async () => {
    const id = await cuenta.anuncio([ESCENA])
    // Primero el personaje y la imagen de la escena; después solo callan las tareas del clip.
    for (let vuelta = 0; vuelta < 4; vuelta++) await generar(cuenta.usuarioId, id)
    fallas.calladas = ['video']
    await generar(cuenta.usuarioId, id)
    for (let vez = 0; vez < 2; vez++) {
      await haceMinutos(id, 'video', 21)
      await generar(cuenta.usuarioId, id) // la cierra
      await generar(cuenta.usuarioId, id) // reintenta o se rinde
    }

    expect(await generar(cuenta.usuarioId, id)).toMatchObject({ estado: 'error' })
    expect((await filas(id, 'video')).map((f) => f.error_codigo)).toEqual(['tiempo_agotado', 'tiempo_agotado'])
    const [escena] = await cuenta.api(`rest/v1/escena?anuncio_id=eq.${id}&select=estado`)
    expect(escena).toEqual({ estado: 'error' })
  }, 120_000)
})

describe('GEN-004: cobro dudoso', () => {
  it('no reenvía solo; con el «sí» manda un intento nuevo y el dudoso sigue contando', async () => {
    const id = await cuenta.anuncio([ESCENA])
    fallas.musicaIncierta = true

    const pedido = pedidoDe(await avanzar(id))

    expect(pedido.motivo).toBe('cobro_dudoso')
    expect(await avanzar(id)).toMatchObject({ estado: 'necesita_si' })
    expect(fallas.musicas).toBe(1)
    expect(pedido.desglose.musica).toBe(2 * 50_000)

    await decirQueSi(id, pedido)

    expect(await avanzar(id)).toEqual({ estado: 'listo' })
    expect((await filas(id, 'musica')).map((f) => [f.estado, f.clave_paso.split(':').at(-1)])).toEqual([
      ['dudoso', '1'],
      ['confirmado', '2']
    ])
  }, 120_000)
})

describe('APR-007: lo aprobado no alcanza', () => {
  it('pide un «sí» por el total que de verdad hace falta y luego termina', async () => {
    const id = await cuenta.anuncio([ESCENA], { aprobado: 100_000 })

    const pedido = pedidoDe(await avanzar(id))

    expect(pedido.motivo).toBe('sobrecosto')
    expect(pedido.totalMicrousd).toBeGreaterThan(110_000)

    await decirQueSi(id, pedido)
    expect(await avanzar(id)).toEqual({ estado: 'listo' })
  }, 120_000)
})
