// Costo de un anuncio antes del «sí» (APR-001). Todo en micro-USD enteros. Si falta un precio se
// falla: nunca se cotiza en cero.
import { MAX_TOKENS_GUION, MODELOS, type ModeloGuion } from '../../../ia/modelos'
import { MODELOS_PIEZA, PRECIOS, PRECIOS_TEXTO, type Precio, type PrecioTexto } from './precios'

/** Los estilos donde una persona habla a cámara llevan labios sincronizados (GEN-007). */
const HABLA_A_CAMARA = { ugc: true, realista_narrador: true, esqueleto: false }

/** Quien habla a cámara es el personaje: se le hace una imagen una sola vez (GEN-011). */
export const hablaACamara = (estilo: string): boolean =>
  HABLA_A_CAMARA[estilo as keyof typeof HABLA_A_CAMARA] === true

const LETRAS_POR_SEGUNDO = 14
const CLIP_MIN_S = 3
const CLIP_MAX_S = 15

// Cota holgada de la entrada de un guion (instrucciones, guía del estilo, esquema y producto).
const TOKENS_ENTRADA_MAX = 10_000
// escribirGuion paga como mucho dos respuestas; las llamadas que fallan sin responder no se cuentan.
const INTENTOS_GUION = 2

export type EntradaCotizacion = {
  estilo: keyof typeof HABLA_A_CAMARA
  escenas: { texto_voz: string; efecto_sonido: string | null }[]
  /** Lo que ya costó escribir el guion. */
  guionMicrousd: number
}

export type Desglose = {
  guion: number
  imagen: number
  video: number
  voz: number
  efecto: number
  musica: number
}

export type Cotizacion = { desglose: Desglose; totalMicrousd: number }

export function segundosDeClip(letras: number): number {
  return Math.min(CLIP_MAX_S, Math.max(CLIP_MIN_S, Math.ceil(letras / LETRAS_POR_SEGUNDO)))
}

export function cotizarAnuncio(
  { estilo, escenas, guionMicrousd }: EntradaCotizacion,
  precios: Record<string, Precio> = PRECIOS
): Cotizacion {
  if (!Object.hasOwn(HABLA_A_CAMARA, estilo)) throw new Error(`Estilo desconocido: ${estilo}`)
  if (escenas.length === 0) throw new Error('No hay escenas que cotizar.')
  if (!Number.isSafeInteger(guionMicrousd) || guionMicrousd < 0) {
    throw new Error(`Costo de guion inválido: ${guionMicrousd}`)
  }

  const precioDe = (modelo: string): number => {
    const microusd = precios[modelo]?.microusd
    if (!microusd || microusd < 0) throw new Error(`No hay precio para el modelo ${modelo}.`)
    return microusd
  }
  const modeloVideo = HABLA_A_CAMARA[estilo] ? MODELOS_PIEZA.videoHablado : MODELOS_PIEZA.video

  const desglose: Desglose = {
    guion: guionMicrousd,
    imagen: HABLA_A_CAMARA[estilo] ? precioDe(MODELOS_PIEZA.imagen) : 0,
    video: 0,
    voz: 0,
    efecto: 0,
    musica: precioDe(MODELOS_PIEZA.musica)
  }
  for (const { texto_voz, efecto_sonido } of escenas) {
    desglose.imagen += precioDe(MODELOS_PIEZA.imagen)
    desglose.video += segundosDeClip(texto_voz.length) * precioDe(modeloVideo)
    desglose.voz += texto_voz.length * precioDe(MODELOS_PIEZA.voz)
    if (efecto_sonido?.trim()) desglose.efecto += precioDe(MODELOS_PIEZA.efecto)
  }

  return { desglose, totalMicrousd: Object.values(desglose).reduce((suma, v) => suma + v, 0) }
}

/** El «máx. USD» de escribir el guion con ese modelo, contando su respaldo (GUI-002). */
export function maximoGuionMicrousd(
  modelo: ModeloGuion,
  precios: Record<string, PrecioTexto> = PRECIOS_TEXTO
): number {
  const porIntento = [modelo, MODELOS[modelo].respaldo].map((nombre) => {
    const { id } = MODELOS[nombre]
    const precio = precios[id]
    if (!precio?.entrada || !precio.salida) throw new Error(`No hay precio para el modelo ${id}.`)
    return Math.ceil(TOKENS_ENTRADA_MAX * precio.entrada + MAX_TOKENS_GUION * precio.salida)
  })
  return INTENTOS_GUION * Math.max(...porIntento)
}
