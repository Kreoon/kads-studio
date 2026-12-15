// Las respuestas de «proveedor» de estas pruebas son SINTÉTICAS: ninguna salió de APIMart.
import { RenderInternals } from '@remotion/renderer'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  consultar,
  crearClip,
  crearImagen,
  crearMusica,
  descargar,
  ErrorProveedor,
  type TipoTarea
} from './apimart'

const CLAVE = 'clave-falsa-de-prueba'
const FOTOS = ['https://ejemplo.test/foto-1.jpg', 'https://ejemplo.test/foto-2.jpg']

const json = (cuerpo: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(cuerpo), { status, headers })

const creada = () => json({ code: 200, data: [{ status: 'submitted', task_id: 'task_1' }] })

let red = vi.fn<typeof fetch>()

beforeEach(() => {
  red = vi.fn<typeof fetch>(async () => {
    throw new Error('sin red')
  })
  vi.stubGlobal('fetch', red)
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const gastoReal = () => {
  vi.stubEnv('MODO_PRUEBA', '0')
  vi.stubEnv('APIMART_API_KEY', CLAVE)
}

const enviado = () => {
  const [url, opciones] = red.mock.calls[0]
  return { url: String(url), cuerpo: JSON.parse(String(opciones?.body)), opciones: opciones! }
}

const sondear = async (bytes: Uint8Array, extension = 'mp4') => {
  const carpeta = await mkdtemp(join(tmpdir(), 'sonda-'))
  try {
    const ruta = join(carpeta, `pieza.${extension}`)
    await writeFile(ruta, bytes)
    const { stdout } = await RenderInternals.callFf({
      bin: 'ffprobe',
      args: ['-v', 'error', '-show_entries', 'stream=codec_name,width,height:format=duration', '-of', 'json', ruta],
      indent: false,
      logLevel: 'error',
      binariesDirectory: null,
      cancelSignal: undefined
    })
    const datos = JSON.parse(stdout)
    return { ...datos.streams[0], duracion: Number(datos.format.duration) }
  } finally {
    await rm(carpeta, { recursive: true, force: true })
  }
}

const terminar = async (taskId: string, tipo: TipoTarea) => {
  const tarea = await consultar(taskId, tipo)
  if (tarea.estado !== 'terminada') throw new Error(`quedó ${tarea.estado}`)
  return { ...tarea, ...(await descargar(tarea.url)) }
}

describe('MODO_PRUEBA', () => {
  it.each([undefined, '1'])('con MODO_PRUEBA=%s entrega una imagen 9:16 sin salir a la red', async (modo) => {
    vi.stubEnv('MODO_PRUEBA', modo)
    const { taskId } = await crearImagen({ prompt: 'frasco', fotos: FOTOS })
    const imagen = await terminar(taskId, 'imagen')
    expect(imagen.tipoMime).toBe('image/png')
    expect(imagen.costoMicrousd).toBe(0)
    expect(await sondear(imagen.bytes, 'png')).toMatchObject({ codec_name: 'png', width: 720, height: 1280 })
    expect(red).not.toHaveBeenCalled()
  }, 30_000)

  it('entrega un clip MP4 vertical de la duración pedida, en segundos enteros', async () => {
    const { taskId } = await crearClip({ prompt: 'frasco', fotos: FOTOS, duracion_s: 4.2 })
    const clip = await terminar(taskId, 'video')
    expect(clip.tipoMime).toBe('video/mp4')
    const datos = await sondear(clip.bytes)
    expect(datos).toMatchObject({ codec_name: 'h264', width: 720, height: 1280 })
    expect(datos.duracion).toBeCloseTo(5, 1)
    expect(red).not.toHaveBeenCalled()
  }, 60_000)

  it('entrega música de la duración pedida', async () => {
    const { taskId } = await crearMusica({ prompt: 'pop alegre', duracion_s: 20 })
    const musica = await terminar(taskId, 'musica')
    expect(musica.tipoMime).toBe('audio/wav')
    expect((await sondear(musica.bytes, 'wav')).duracion).toBeCloseTo(20, 1)
    expect(red).not.toHaveBeenCalled()
  }, 30_000)

  it('no repite el identificador de tarea', async () => {
    const pedir = () => crearImagen({ prompt: 'frasco', fotos: FOTOS })
    expect((await pedir()).taskId).not.toBe((await pedir()).taskId)
  })

  it('no descarga enlaces de la red', async () => {
    await expect(descargar('https://ejemplo.test/a.png')).rejects.toThrow(ErrorProveedor)
    expect(red).not.toHaveBeenCalled()
  })
})

describe('fotos como referencia (MODO_PRUEBA=0)', () => {
  beforeEach(gastoReal)

  it('la imagen 9:16 las incluye', async () => {
    red.mockResolvedValueOnce(creada())
    await expect(crearImagen({ prompt: 'frasco', fotos: FOTOS })).resolves.toEqual({
      taskId: 'task_1',
      modelo: 'gpt-image-2.5-ext'
    })
    const { url, cuerpo, opciones } = enviado()
    expect(url).toBe('https://api.apimart.ai/v1/images/generations')
    expect(cuerpo).toMatchObject({ size: '9:16', resolution: '2K', n: 1, image_urls: FOTOS })
    expect(new Headers(opciones.headers).get('authorization')).toBe(`Bearer ${CLAVE}`)
    expect(opciones.signal).toBeInstanceOf(AbortSignal)
  })

  it('el clip sin voz usa Omni, las incluye y no pasa de 15 s', async () => {
    red.mockResolvedValueOnce(creada())
    await crearClip({ prompt: 'frasco', fotos: FOTOS, duracion_s: 22 })
    expect(enviado().cuerpo).toMatchObject({
      model: 'gemini-omni-1.2-flash',
      duration: 15,
      resolution: '720p',
      aspect_ratio: '9:16',
      image_urls: FOTOS
    })
  })

  it('el clip hablado usa SkyReels con el audio y las fotos, y nombra cada referencia', async () => {
    red.mockResolvedValueOnce(creada())
    await crearClip({
      prompt: 'muestra el frasco',
      fotos: FOTOS,
      duracion_s: 2,
      vozUrl: 'https://ejemplo.test/voz.mp3',
      personajeUrl: 'https://ejemplo.test/persona.png'
    })
    const { cuerpo } = enviado()
    expect(cuerpo).toMatchObject({ model: 'skyreels-v4-std', duration: 3, resolution: '720p' })
    expect(cuerpo.ref_images).toEqual([
      {
        tag: '@Actor-1',
        type: 'image',
        image_urls: ['https://ejemplo.test/persona.png'],
        audio_url: 'https://ejemplo.test/voz.mp3'
      },
      { tag: '@Producto-1', type: 'image', image_urls: FOTOS }
    ])
    expect(cuerpo.prompt).toContain('@Actor-1')
    expect(cuerpo.prompt).toContain('@Producto-1')
  })

  it('la imagen de la escena es el primer cuadro del clip sin voz', async () => {
    red.mockResolvedValueOnce(creada())
    await crearClip({ prompt: 'frasco', fotos: FOTOS, duracion_s: 5, escenaUrl: 'https://ejemplo.test/escena.png' })
    expect(enviado().cuerpo).toMatchObject({ first_frame_image: 'https://ejemplo.test/escena.png', image_urls: FOTOS })
  })

  it('en el clip hablado es una referencia más: no admite primer cuadro', async () => {
    red.mockResolvedValueOnce(creada())
    await crearClip({
      prompt: 'muestra el frasco',
      fotos: FOTOS,
      duracion_s: 5,
      vozUrl: 'https://ejemplo.test/voz.mp3',
      personajeUrl: 'https://ejemplo.test/persona.png',
      escenaUrl: 'https://ejemplo.test/escena.png'
    })
    const { cuerpo } = enviado()
    expect(cuerpo).not.toHaveProperty('first_frame_image')
    expect((cuerpo.ref_images as unknown[]).at(-1)).toEqual({
      tag: '@Escena-1',
      type: 'image',
      image_urls: ['https://ejemplo.test/escena.png']
    })
    expect(cuerpo.prompt).toContain('@Escena-1')
  })

  it('sin fotos no llama', async () => {
    await expect(crearImagen({ prompt: 'x', fotos: [] })).rejects.toThrow('foto')
    await expect(crearClip({ prompt: 'x', fotos: [], duracion_s: 5 })).rejects.toThrow('foto')
    expect(red).not.toHaveBeenCalled()
  })

  it('la música va a su propia ruta, instrumental y con duración', async () => {
    red.mockResolvedValueOnce(creada())
    await crearMusica({ prompt: 'pop alegre', duracion_s: 60 })
    const { url, cuerpo } = enviado()
    expect(url).toBe('https://api.apimart.ai/v1/music/generations')
    expect(cuerpo).toMatchObject({ model: 'suno', custom: true, instrumental: true, duration: 60 })
  })
})

describe('respuestas de APIMart (MODO_PRUEBA=0)', () => {
  beforeEach(gastoReal)

  const falloAlCrear = async () => {
    const error = await crearImagen({ prompt: 'x', fotos: FOTOS }).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ErrorProveedor)
    expect(`${String(error)} ${JSON.stringify(error)}`).not.toContain(CLAVE)
    return error as ErrorProveedor
  }

  it('429 al crear o al consultar señala espera, no falla', async () => {
    red.mockResolvedValueOnce(json({ error: { message: 'Rate limit' } }, 429, { 'retry-after': '7' }))
    expect(await falloAlCrear()).toMatchObject({ tipo: 'espera', reintentarEn_s: 7 })
    red.mockResolvedValueOnce(json({ error: { message: 'Rate limit' } }, 429))
    await expect(consultar('task_1', 'imagen')).rejects.toMatchObject({ tipo: 'espera' })
  })

  it.each([
    [401, 'Authentication failed', 'clave'],
    [402, 'Insufficient balance', 'saldo'],
    [400, 'Invalid request parameters', 'falla'],
    [400, 'Rejected by content moderation', 'contenido'],
    [500, 'Internal server error', 'incierto'],
    [502, 'Bad gateway', 'incierto']
  ])('%i «%s» al crear', async (status, message, tipo) => {
    red.mockResolvedValueOnce(json({ error: { message } }, status))
    expect(await falloAlCrear()).toMatchObject({ tipo, estado: status })
  })

  it('si no se sabe si el pedido llegó, es incierto', async () => {
    expect(await falloAlCrear()).toMatchObject({ tipo: 'incierto' })
    red.mockResolvedValueOnce(new Response('<html>', { status: 200 }))
    expect(await falloAlCrear()).toMatchObject({ tipo: 'incierto' })
  })

  it('consultar es gratis: un corte o un 500 se espera', async () => {
    await expect(consultar('task_1', 'video')).rejects.toMatchObject({ tipo: 'espera' })
    red.mockResolvedValueOnce(json({}, 500))
    await expect(consultar('task_1', 'video')).rejects.toMatchObject({ tipo: 'espera' })
  })

  it('sin clave no llama', async () => {
    vi.stubEnv('APIMART_API_KEY', '')
    expect(await falloAlCrear()).toMatchObject({ tipo: 'clave' })
    expect(red).not.toHaveBeenCalled()
  })

  it('lee una tarea terminada con su costo en micro-USD', async () => {
    red.mockResolvedValueOnce(
      json({
        code: 200,
        data: {
          status: 'completed',
          cost: 0.030001,
          result: { images: [{ url: ['https://ejemplo.test/a.png'], expires_at: 1763174708 }] }
        }
      })
    )
    await expect(consultar('task_1', 'imagen')).resolves.toEqual({
      estado: 'terminada',
      url: 'https://ejemplo.test/a.png',
      expiraEn: 1763174708,
      costoMicrousd: 30_001
    })
    expect(String(red.mock.calls[0][0])).toBe('https://api.apimart.ai/v1/tasks/task_1?language=es')
  })

  it.each([
    ['pending', { estado: 'en_proceso' }],
    ['processing', { estado: 'en_proceso' }],
    ['unknown', { estado: 'en_proceso' }],
    ['cancelled', { estado: 'fallida', motivo: 'falla' }]
  ])('estado %s de una tarea de música', async (status, esperado) => {
    red.mockResolvedValueOnce(json({ code: 200, data: { status } }))
    await expect(consultar('task_1', 'musica')).resolves.toEqual(esperado)
    expect(String(red.mock.calls[0][0])).toContain('/v1/music/tasks/task_1')
  })

  it('distingue una tarea rechazada por contenido', async () => {
    const error = { message: 'Contenido no permitido por la política' }
    red.mockResolvedValueOnce(json({ code: 200, data: { status: 'failed', error } }))
    await expect(consultar('task_1', 'video')).resolves.toEqual({ estado: 'fallida', motivo: 'contenido' })
  })

  it('descarga el resultado sin mandar la clave', async () => {
    red.mockResolvedValueOnce(new Response('abc', { headers: { 'content-type': 'video/mp4' } }))
    const archivo = await descargar('https://ejemplo.test/a.mp4')
    expect(archivo.tipoMime).toBe('video/mp4')
    expect(archivo.bytes).toHaveLength(3)
    expect(new Headers(red.mock.calls[0][1]?.headers).has('authorization')).toBe(false)
  })
})
