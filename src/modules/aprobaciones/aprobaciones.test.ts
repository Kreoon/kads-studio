import { describe, it, expect } from 'vitest'
import { MODELOS, type ModeloGuion } from '../../ia/modelos'
import {
  aprobaciones,
  cotizarAnuncio,
  maximoGuionMicrousd,
  segundosDeClip,
  PRECIOS,
  PRECIOS_TEXTO,
  type EntradaCotizacion
} from './index'

const escena = (letras: number, efecto_sonido: string | null = null) => ({
  texto_voz: 'a'.repeat(letras),
  efecto_sonido
})

const entrada: EntradaCotizacion = {
  estilo: 'ugc',
  escenas: [escena(10, 'clic'), escena(100), escena(300)],
  guionMicrousd: 4_500
}

describe('aprobaciones', () => {
  it('expone su contrato público', () => {
    expect(aprobaciones.nombre).toBe('aprobaciones')
  })
})

describe('cotizarAnuncio', () => {
  it('devuelve el desglose por concepto y un total igual a la suma', () => {
    const { desglose, totalMicrousd } = cotizarAnuncio(entrada)
    expect(desglose).toEqual({
      guion: 4_500,
      imagen: 4 * 30_000, // 3 escenas y el personaje
      video: 26 * 112_000,
      voz: 410 * 80,
      efecto: 40_000,
      musica: 50_000
    })
    expect(totalMicrousd).toBe(Object.values(desglose).reduce((a, b) => a + b, 0))
  })

  it('usa SkyReels si la persona habla a cámara y Omni en los demás estilos', () => {
    expect(cotizarAnuncio({ ...entrada, estilo: 'realista_narrador' }).desglose.video).toBe(
      26 * 112_000
    )
    expect(cotizarAnuncio({ ...entrada, estilo: 'esqueleto' }).desglose.video).toBe(26 * 60_000)
  })

  it('cotiza la imagen del personaje solo donde hay personaje', () => {
    expect(cotizarAnuncio({ ...entrada, estilo: 'esqueleto' }).desglose.imagen).toBe(3 * 30_000)
  })

  it('falla si el modelo de la escena no tiene precio, en vez de cotizar en cero', () => {
    const sinVideo: Record<string, (typeof PRECIOS)[string]> = { ...PRECIOS }
    delete sinVideo['skyreels-v4-std']
    expect(() => cotizarAnuncio(entrada, sinVideo)).toThrow(/skyreels-v4-std/)
  })

  it('falla si un precio está en cero', () => {
    const enCero = { ...PRECIOS, suno: { ...PRECIOS.suno!, microusd: 0 } }
    expect(() => cotizarAnuncio(entrada, enCero)).toThrow(/suno/)
  })

  it('falla con un estilo desconocido, sin escenas o con un costo de guion inválido', () => {
    expect(() => cotizarAnuncio({ ...entrada, estilo: 'otro' as never })).toThrow(/otro/)
    expect(() => cotizarAnuncio({ ...entrada, escenas: [] })).toThrow(/escenas/)
    for (const guionMicrousd of [-1, 1.5, Number.NaN]) {
      expect(() => cotizarAnuncio({ ...entrada, guionMicrousd })).toThrow(/guion/)
    }
  })

  it('anota fuente y fecha en cada precio', () => {
    for (const precio of [...Object.values(PRECIOS), ...Object.values(PRECIOS_TEXTO)]) {
      expect(precio.fuente).toMatch(/evidencia\//)
      expect(precio.fecha).toBe('2026-12-14')
    }
  })
})

describe('segundosDeClip', () => {
  it('estima letras/14 hacia arriba, entre 3 y 15', () => {
    expect([0, 42, 43, 140, 141, 400].map(segundosDeClip)).toEqual([3, 3, 4, 10, 11, 15])
  })
})

describe('maximoGuionMicrousd', () => {
  it('cubre dos intentos con el techo de salida del modelo más caro de la cadena', () => {
    // 2 × (10.000 de entrada × 2 + 8.000 de salida × 10)
    for (const modelo of Object.keys(MODELOS) as ModeloGuion[]) {
      expect(maximoGuionMicrousd(modelo)).toBe(200_000)
    }
  })

  it('falla si un modelo de la cadena no tiene precio', () => {
    const sinRespaldo: Record<string, (typeof PRECIOS_TEXTO)[string]> = { ...PRECIOS_TEXTO }
    delete sinRespaldo[MODELOS.gpt.id]
    expect(() => maximoGuionMicrousd('claude', sinRespaldo)).toThrow(/gpt/)
  })
})
