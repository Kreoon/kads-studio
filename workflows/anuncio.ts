// Un run por anuncio (masterplan/api.md › Trabajo en segundo plano). Se arranca con
// arrancarAnuncio(): del «sí» al MP4. Todo lo que decide lo lee de la base, así que un run nuevo
// retoma donde quedó el anterior, y el libro de gasto impide pagar dos veces.
import { createHook, sleep } from 'workflow'
import {
  arrancarOEncolar,
  completar,
  dejarEnError,
  estadoDe,
  pasarAMontar,
  tomarSiguiente
} from '../src/modules/anuncios/index.server'
import {
  despertarAnuncio,
  pedirNuevoSi,
  prepararDecision,
  vencerDecision,
  type NuevoSi
} from '../src/modules/aprobaciones/index.server'
import { generar } from '../src/modules/generacion/index.server'
import { montar, type Trabajo } from '../src/modules/montaje/index.server'

const MENSAJE_ERROR = 'No pudimos terminar tu video. Lo que ya se generó está guardado.'
/** Red por si se pierde el aviso de que se liberó un lugar. */
const REVISAR_FILA_MS = 10 * 60_000
const REVISAR_MONTAJE = '5s'

export async function anuncio(usuarioId: string, anuncioId: string) {
  'use workflow'

  // Lo que llega por el hook es solo un aviso de «mira la base»: la decisión vale la que quedó ahí.
  const hook = createHook({ token: `anuncio:${anuncioId}` })
  const avisos = hook[Symbol.asyncIterator]()
  // Se pide el siguiente solo cuando este llega: uno abandonado se llevaría el aviso.
  let aviso = avisos.next()

  /** Hasta un aviso o hasta el plazo. Devuelve si llegó el aviso. */
  async function esperar(plazo: Date) {
    const avisado = await Promise.race([aviso.then(() => true), sleep(plazo).then(() => false)])
    if (avisado) aviso = avisos.next()
    return avisado
  }

  // Cada vuelta empieza con una respuesta: el primer «sí» y los que haga falta pedir después.
  for (;;) {
    const actual = await preparar(usuarioId, anuncioId)
    if (actual.decision === 'pendiente') {
      // El plazo son los 8 días de la base; el mínimo evita girar en falso si los relojes difieren.
      const plazo = new Date(Math.max(Date.parse(actual.expira_en), Date.now() + 60_000))
      if (!(await esperar(plazo))) await vencer(usuarioId, actual.id)
      continue
    }
    if (actual.decision !== 'aprobada') return actual.decision

    try {
      let turno = await tomarTurno(usuarioId, anuncioId)
      while (turno === 'en_fila') {
        await esperar(new Date(Date.now() + REVISAR_FILA_MS))
        turno = await tomarTurno(usuarioId, anuncioId)
      }
      if (turno !== 'generando' && turno !== 'montando') return turno

      if (turno === 'generando') {
        let avance = await avanzarGeneracion(usuarioId, anuncioId)
        while (avance.estado === 'generando') {
          await sleep(avance.esperar_s * 1000)
          avance = await avanzarGeneracion(usuarioId, anuncioId)
        }
        if (avance.estado === 'necesita_si') {
          await pedir(usuarioId, anuncioId, avance.pedido)
          // Mientras responde no ocupa lugar.
          await liberar(usuarioId)
          continue
        }
        if (avance.estado === 'detenido') {
          await liberar(usuarioId)
          return avance.estado
        }
        if (avance.estado === 'error') {
          await fallar(usuarioId, anuncioId, avance.mensaje)
          await liberar(usuarioId)
          return avance.estado
        }
        await empezarMontaje(usuarioId, anuncioId)
      }

      let montaje = await avanzarMontaje(usuarioId, anuncioId)
      while (montaje.estado === 'montando') {
        await sleep(REVISAR_MONTAJE)
        montaje = await avanzarMontaje(usuarioId, anuncioId, montaje.trabajo)
      }
      await cerrar(usuarioId, anuncioId)
      await liberar(usuarioId)
      return montaje.estado
    } catch (error) {
      // Un paso agotó sus reintentos: el anuncio no puede quedarse ocupando un lugar.
      await fallar(usuarioId, anuncioId, MENSAJE_ERROR)
      await liberar(usuarioId)
      throw error
    }
  }
}

async function preparar(usuarioId: string, anuncioId: string) {
  'use step'

  return prepararDecision(usuarioId, anuncioId)
}

async function vencer(usuarioId: string, aprobacionId: string) {
  'use step'

  await vencerDecision(usuarioId, aprobacionId)
}

/** El estado en que queda el anuncio; si la base no lo deja arrancar, por qué. */
async function tomarTurno(usuarioId: string, anuncioId: string) {
  'use step'

  const turno = await arrancarOEncolar(usuarioId, anuncioId)
  if (turno.estado !== 'en_fila') return turno.estado ?? turno.resultado
  await darPaso(usuarioId)
  const despues = await arrancarOEncolar(usuarioId, anuncioId)
  return despues.estado ?? despues.resultado
}

async function darPaso(usuarioId: string) {
  const siguiente = await tomarSiguiente(usuarioId)
  if (siguiente) await despertarAnuncio(usuarioId, siguiente)
}

async function liberar(usuarioId: string) {
  'use step'

  await darPaso(usuarioId)
}

// Repetirlo no paga de nuevo: cada llamada queda reservada en el libro antes de enviarse, y la que
// quedó sin respuesta pasa a `dudoso` en vez de reenviarse.
async function avanzarGeneracion(usuarioId: string, anuncioId: string) {
  'use step'

  return generar(usuarioId, anuncioId)
}

async function pedir(usuarioId: string, anuncioId: string, pedido: NuevoSi) {
  'use step'

  // Si ya quedó pedido, el anuncio dejó de estar `generando`: repetirlo no crea otra pendiente.
  if ((await estadoDe(usuarioId, anuncioId)) === 'generando') await pedirNuevoSi(usuarioId, anuncioId, pedido)
}

async function empezarMontaje(usuarioId: string, anuncioId: string) {
  'use step'

  await pasarAMontar(usuarioId, anuncioId)
}

async function avanzarMontaje(usuarioId: string, anuncioId: string, trabajo?: Trabajo) {
  'use step'

  return montar(usuarioId, anuncioId, trabajo)
}

async function cerrar(usuarioId: string, anuncioId: string) {
  'use step'

  await completar(usuarioId, anuncioId)
}

async function fallar(usuarioId: string, anuncioId: string, mensaje: string) {
  'use step'

  await dejarEnError(usuarioId, anuncioId, mensaje)
}
