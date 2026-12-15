// GEN-001, 006, 009, 010 y 011 contra la Supabase de pruebas de .env.local, en modo prueba.
import { loadEnv } from 'vite'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { pagar, type Paso } from '../../src/modules/aprobaciones/index.server'
import { generar, MAXIMOS } from '../../src/modules/generacion/index.server'
import { crearCuenta, hastaElFinal, type Cuenta } from './piezas'

Object.assign(process.env, { ...loadEnv('test', process.cwd(), ''), ...process.env, MODO_PRUEBA: '1' })

const vigia = vi.hoisted(() => ({
  imagenes: [] as { prompt: string; fotos: string[] }[],
  clips: [] as { prompt: string; personajeUrl?: string; escenaUrl?: string }[],
  // A la vez ahora y lo más que hubo, por tipo.
  ahora: { imagen: 0, video: 0, audio: 0 },
  maximo: { imagen: 0, video: 0, audio: 0 },
  tareas: new Map<string, { tipo: 'imagen' | 'video'; consultas: number }>(),
  sinDescarga: false
}))

vi.mock('../../src/modules/generacion/datos/elevenlabs', async (original) => {
  const real = await original<typeof import('../../src/modules/generacion/datos/elevenlabs')>()
  const contar =
    <P, R>(llamada: (pedido: P) => Promise<R>) =>
    async (pedido: P) => {
      vigia.maximo.audio = Math.max(vigia.maximo.audio, ++vigia.ahora.audio)
      try {
        await new Promise((listo) => setTimeout(listo, 100))
        return await llamada(pedido)
      } finally {
        vigia.ahora.audio--
      }
    }
  return { ...real, generarVoz: contar(real.generarVoz), generarEfecto: contar(real.generarEfecto) }
})

vi.mock('../../src/modules/generacion/datos/apimart', async (original) => {
  const real = await original<typeof import('../../src/modules/generacion/datos/apimart')>()
  const anotar = (tipo: 'imagen' | 'video', tarea: { taskId: string; modelo: string }) => {
    vigia.maximo[tipo] = Math.max(vigia.maximo[tipo], ++vigia.ahora[tipo])
    vigia.tareas.set(tarea.taskId, { tipo, consultas: 0 })
    return tarea
  }
  return {
    ...real,
    crearImagen: async (pedido: Parameters<typeof real.crearImagen>[0]) => {
      vigia.imagenes.push(pedido)
      return anotar('imagen', await real.crearImagen(pedido))
    },
    crearClip: async (pedido: Parameters<typeof real.crearClip>[0]) => {
      vigia.clips.push(pedido)
      return anotar('video', await real.crearClip({ ...pedido, duracion_s: 3 }))
    },
    // La primera consulta de cada tarea responde que sigue en proceso.
    consultar: async (...args: Parameters<typeof real.consultar>) => {
      const tarea = vigia.tareas.get(args[0])
      if (tarea && ++tarea.consultas === 1) return { estado: 'en_proceso' as const }
      const estado = await real.consultar(...args)
      if (tarea) vigia.ahora[tarea.tipo]--
      return estado
    },
    descargar: async (url: string) => {
      if (vigia.sinDescarga && url.startsWith('muestra://video')) throw new Error('no llegó')
      return real.descargar(url)
    }
  }
})

let cuenta: Cuenta

beforeAll(async () => {
  cuenta = await crearCuenta('genera')
}, 30_000)

afterAll(async () => {
  await cuenta?.borrar()
})

beforeEach(() => {
  vigia.imagenes.length = 0
  vigia.clips.length = 0
  vigia.tareas.clear()
  Object.assign(vigia.ahora, { imagen: 0, video: 0, audio: 0 })
  Object.assign(vigia.maximo, { imagen: 0, video: 0, audio: 0 })
  vigia.sinDescarga = false
})

const escenas = (cuantas: number) =>
  Array.from({ length: cuantas }, (_, i) => ({
    prompt: `toma ${i + 1}`,
    texto_voz: `Escena ${i + 1}.`,
    efecto_sonido: i % 2 === 0 ? 'clic' : null
  }))

type FilaEscena = {
  orden: number
  estado: string
  duracion_s: number
  alineacion: { letras: string[] }
  ruta_imagen: string
  ruta_clip: string | null
  ruta_audio: string
  ruta_efecto: string | null
}
type FilaGasto = { concepto: string; estado: string; monto_reservado_microusd: number }

const filasEscena = (id: string) => cuenta.api<FilaEscena[]>(`rest/v1/escena?anuncio_id=eq.${id}&order=orden`)
const filasGasto = (id: string) => cuenta.api<FilaGasto[]>(`rest/v1/gasto?anuncio_id=eq.${id}&order=creado_en`)

describe('GEN-001 y GEN-006: todas las piezas, en paralelo y con máximos', () => {
  it('deja todo en Storage, con un solo personaje, sin pasar los máximos ni repetir cobros', async () => {
    const id = await cuenta.anuncio(escenas(8))

    expect(await hastaElFinal(() => generar(cuenta.usuarioId, id))).toEqual({ estado: 'listo' })

    const carpeta = `${cuenta.usuarioId}/${id}`
    for (const fila of await filasEscena(id)) {
      const n = fila.orden
      expect(fila).toMatchObject({
        estado: 'lista',
        ruta_imagen: `${carpeta}/escena-${n}.png`,
        ruta_clip: `${carpeta}/escena-${n}.mp4`,
        ruta_audio: `${carpeta}/escena-${n}-voz.wav`,
        ruta_efecto: n % 2 ? `${carpeta}/escena-${n}-efecto.wav` : null
      })
      expect(fila.duracion_s).toBeGreaterThan(0)
      expect(fila.alineacion.letras.join('')).toBe(`Escena ${n}.`)
    }
    const [anuncio] = await cuenta.api(`rest/v1/anuncio?id=eq.${id}&select=ruta_musica,proveedor_musica,estado`)
    // Pasar a `montando` es del workflow (T25).
    expect(anuncio).toEqual({ ruta_musica: `${carpeta}/musica.wav`, proveedor_musica: 'apimart', estado: 'generando' })
    expect(await cuenta.archivos('clips', id)).toHaveLength(8 + 8 + 1)
    expect(await cuenta.archivos('audios', id)).toHaveLength(8 + 4 + 1)

    // GEN-006: a la vez, hasta el máximo y no más.
    expect(vigia.maximo).toEqual({ imagen: MAXIMOS.imagen, video: MAXIMOS.video, audio: MAXIMOS.voz })

    // GEN-010 y 011: el personaje se hace una vez y es referencia de cada imagen y clip.
    expect(vigia.imagenes).toHaveLength(9)
    expect(vigia.imagenes[0].fotos.every((f) => f.includes('/fotos/'))).toBe(true)
    for (const pedido of vigia.imagenes.slice(1)) {
      expect(pedido.fotos[0]).toContain('personaje.png')
      expect(pedido.fotos[1]).toContain('/fotos/')
    }
    expect(vigia.clips).toHaveLength(8)
    expect(vigia.clips.every((c) => c.personajeUrl?.includes('personaje.png'))).toBe(true)
    // La imagen que se paga por escena es referencia de su clip.
    for (const clip of vigia.clips) expect(clip.escenaUrl).toContain(`/escena-${clip.prompt.split(' ')[1]}.png`)

    // Un cobro por pieza, todos confirmados. La grabación informa costo 0: cuenta lo reservado.
    const gastos = await filasGasto(id)
    expect(gastos).toHaveLength(1 + 1 + 8 * 3 + 4)
    expect(gastos.every((g) => g.estado === 'confirmado')).toBe(true)
    const [{ costo_real_microusd }] = await cuenta.api(`rest/v1/anuncio?id=eq.${id}&select=costo_real_microusd`)
    expect(costo_real_microusd).toBe(gastos.reduce((suma, g) => suma + g.monto_reservado_microusd, 0))

    expect(await generar(cuenta.usuarioId, id)).toEqual({ estado: 'listo' })
    expect(await filasGasto(id)).toHaveLength(gastos.length)
  }, 180_000)

  it('si el anuncio no está generando no pide nada', async () => {
    const id = await cuenta.anuncio(escenas(1))
    await cuenta.api(`rest/v1/anuncio?id=eq.${id}`, 'PATCH', { estado: 'por_aprobar' })

    expect(await generar(cuenta.usuarioId, id)).toEqual({ estado: 'detenido', motivo: 'estado_no_admite' })
    expect(await filasGasto(id)).toEqual([])
  })
})

describe('GEN-009: lo que no se puede copiar no se usa', () => {
  it('deja la escena en error, sin URL del proveedor; al repetir lo copia sin volver a cobrar', async () => {
    const id = await cuenta.anuncio(escenas(1))
    vigia.sinDescarga = true

    const final = await hastaElFinal(() => generar(cuenta.usuarioId, id))

    expect(final).toMatchObject({ estado: 'error', mensaje: expect.stringContaining('escena 1') })
    const [escena] = await filasEscena(id)
    expect(escena).toMatchObject({ estado: 'error', ruta_clip: null })
    expect(JSON.stringify([escena, await filasGasto(id)])).not.toContain('muestra://')
    const cobros = (await filasGasto(id)).length

    vigia.sinDescarga = false
    expect(await hastaElFinal(() => generar(cuenta.usuarioId, id))).toEqual({ estado: 'listo' })
    expect((await filasEscena(id))[0]).toMatchObject({ estado: 'lista' })
    expect(await filasGasto(id)).toHaveLength(cobros)
  }, 120_000)
})

describe('una fila reservada que se reintenta', () => {
  it('no se envía si el anuncio dejó de estar generando', async () => {
    const id = await cuenta.anuncio(escenas(1))
    const paso: Paso = {
      usuarioId: cuenta.usuarioId,
      anuncioId: id,
      proveedor: 'apimart',
      concepto: 'musica',
      modelo: 'suno',
      clavePaso: `${id}:${id}:musica:suno:1`
    }
    await cuenta.api('rest/v1/rpc/reservar_gasto', 'POST', {
      p_usuario_id: paso.usuarioId,
      p_anuncio_id: id,
      p_proveedor: paso.proveedor,
      p_concepto: paso.concepto,
      p_modelo: paso.modelo,
      p_clave_paso: paso.clavePaso,
      p_monto_microusd: 50_000
    })
    await cuenta.api(`rest/v1/anuncio?id=eq.${id}`, 'PATCH', { estado: 'por_aprobar' })
    const llamada = vi.fn(async () => ({ resultado: {} }))

    expect(await pagar(paso, 50_000, llamada)).toEqual({ estado: 'rechazado', motivo: 'estado_no_admite' })
    expect(llamada).not.toHaveBeenCalled()
    expect((await filasGasto(id))[0].estado).toBe('reservado')
  })
})
