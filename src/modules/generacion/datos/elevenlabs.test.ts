// Las respuestas de «proveedor» de estas pruebas son SINTÉTICAS: ninguna salió de ElevenLabs.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { paginas } from '../../../../montaje/subtitulos'
import { ErrorProveedor } from './apimart'
import { generarEfecto, generarVoz } from './elevenlabs'

const CLAVE = 'clave-falsa-de-prueba'
const TEXTO = 'Pídelo hoy, con envío gratis.'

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
  vi.stubEnv('ELEVENLABS_API_KEY', CLAVE)
  vi.stubEnv('ELEVENLABS_VOCES', ' voz-latina , voz-2')
}

// Duración de un WAV mono de 16 bits, leída de su cabecera.
const segundosDe = (audio: Uint8Array) => {
  const vista = new DataView(audio.buffer, audio.byteOffset, audio.byteLength)
  expect(new TextDecoder().decode(audio.subarray(0, 4))).toBe('RIFF')
  return vista.getUint32(40, true) / vista.getUint32(28, true)
}

describe('MODO_PRUEBA', () => {
  it.each([undefined, '1'])('con MODO_PRUEBA=%s da voz con tiempos por carácter, sin red', async (modo) => {
    vi.stubEnv('MODO_PRUEBA', modo)
    const voz = await generarVoz({ texto: TEXTO })
    const { letras, inicios_s, fines_s } = voz.alineacion
    expect(letras.join('')).toBe(TEXTO)
    expect(inicios_s).toHaveLength(letras.length)
    expect(fines_s).toHaveLength(letras.length)
    expect(inicios_s.every((t, i) => t < fines_s[i] && (i === 0 || t >= fines_s[i - 1]))).toBe(true)
    expect(voz.tipoMime).toBe('audio/wav')
    expect(voz.duracion_s).toBeGreaterThanOrEqual(fines_s.at(-1)!)
    expect(segundosDe(voz.audio)).toBeCloseTo(voz.duracion_s, 2)
    expect(voz.caracteresCobrados).toBe(0)
    expect(paginas(voz.alineacion).length).toBeGreaterThan(0)
    expect(red).not.toHaveBeenCalled()
  })

  it('la duración crece con el texto y una escena de 150 caracteres cabe en 15 s', async () => {
    const corto = await generarVoz({ texto: 'Hola.' })
    const largo = await generarVoz({ texto: 'palabra '.repeat(19).slice(0, 150) })
    expect(largo.duracion_s).toBeGreaterThan(corto.duracion_s * 4)
    expect(largo.duracion_s).toBeLessThanOrEqual(15)
  })

  it('da un efecto de la duración pedida', async () => {
    const efecto = await generarEfecto({ texto: 'golpe seco', duracion_s: 1.5 })
    expect(efecto.tipoMime).toBe('audio/wav')
    expect(segundosDe(efecto.audio)).toBeCloseTo(1.5, 2)
    expect(red).not.toHaveBeenCalled()
  })
})

describe('ElevenLabs (MODO_PRUEBA=0)', () => {
  beforeEach(gastoReal)

  const alignment = {
    characters: ['H', 'o'],
    character_start_times_seconds: [0, 0.2],
    character_end_times_seconds: [0.2, 0.5]
  }

  it('pide voz con marcas de tiempo y lee el costo de la cabecera', async () => {
    red.mockResolvedValueOnce(
      new Response(JSON.stringify({ audio_base64: btoa('mp3'), alignment }), {
        headers: { 'character-cost': '2', 'request-id': 'req-1' }
      })
    )
    const voz = await generarVoz({ texto: 'Ho' })
    expect(voz).toMatchObject({
      tipoMime: 'audio/mpeg',
      duracion_s: 0.5,
      caracteresCobrados: 2,
      requestId: 'req-1',
      alineacion: { letras: ['H', 'o'], inicios_s: [0, 0.2], fines_s: [0.2, 0.5] }
    })
    expect(new TextDecoder().decode(voz.audio)).toBe('mp3')
    const [url, opciones] = red.mock.calls[0]
    expect(String(url)).toBe(
      'https://api.elevenlabs.io/v1/text-to-speech/voz-latina/with-timestamps?output_format=mp3_44100_128'
    )
    expect(JSON.parse(String(opciones?.body))).toEqual({ text: 'Ho', model_id: 'eleven_multilingual_v2' })
    expect(new Headers(opciones?.headers).get('xi-api-key')).toBe(CLAVE)
    expect(opciones?.signal).toBeInstanceOf(AbortSignal)
  })

  it('pide el efecto con el modelo v3; sin cabecera de costo queda en null', async () => {
    red.mockResolvedValueOnce(new Response('mp3'))
    await expect(generarEfecto({ texto: 'golpe', duracion_s: 60 })).resolves.toMatchObject({
      tipoMime: 'audio/mpeg',
      caracteresCobrados: null,
      requestId: null
    })
    const [url, opciones] = red.mock.calls[0]
    expect(String(url)).toContain('https://api.elevenlabs.io/v1/sound-generation?')
    expect(JSON.parse(String(opciones?.body))).toEqual({
      text: 'golpe',
      model_id: 'eleven_text_to_sound_v3',
      duration_seconds: 30
    })
  })

  const falloDe = async (pedido: Promise<unknown>) => {
    const error = await pedido.catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ErrorProveedor)
    expect(`${String(error)} ${JSON.stringify(error)} ${(error as Error).stack}`).not.toContain(CLAVE)
    return error as ErrorProveedor
  }

  it.each([
    [401, 'clave'],
    [402, 'saldo'],
    [422, 'falla'],
    [429, 'espera'],
    [500, 'incierto'],
    [503, 'incierto']
  ])('HTTP %i es %s', async (status, tipo) => {
    // Un proveedor que devuelve la clave en el cuerpo no debe colarse en el error.
    red.mockResolvedValueOnce(new Response(CLAVE, { status }))
    const error = await falloDe(generarVoz({ texto: 'x' }))
    expect(error).toMatchObject({ proveedor: 'elevenlabs', tipo, estado: status })
  })

  it('un corte o una respuesta sin tiempos es incierto: no se sabe si cobró', async () => {
    expect(await falloDe(generarEfecto({ texto: 'x' }))).toMatchObject({ tipo: 'incierto' })
    red.mockResolvedValueOnce(new Response(JSON.stringify({ audio_base64: btoa('mp3') })))
    expect(await falloDe(generarVoz({ texto: 'x' }))).toMatchObject({ tipo: 'incierto' })
  })

  it.each(['ELEVENLABS_API_KEY', 'ELEVENLABS_VOCES'])('sin %s no llama', async (nombre) => {
    vi.stubEnv(nombre, '')
    await falloDe(generarVoz({ texto: 'x' }))
    expect(red).not.toHaveBeenCalled()
  })
})
