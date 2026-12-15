// Pagar una sola vez (GEN-002, GEN-003, GEN-004, APR-007): reserva, marca enviado, llama y cierra.
// Quien llama decide qué hacer con cada estado; el «sí» nuevo lo registra el workflow.
import type { Json } from '../../../shared/supabase-tipos'
import {
  anotarIdExterno,
  cerrar,
  marcarEnviado,
  motivoParaNoEnviar,
  reservar,
  type FilaGasto,
  type Paso,
  type Reserva
} from '../datos/gasto'

export type { Paso }

export type Respuesta = {
  /** Lo necesario para repetir el paso sin llamar: sin binarios ni URL del proveedor. */
  resultado: NonNullable<Json>
  montoRealMicrousd?: number
  idExterno?: string
}

/**
 * El proveedor aceptó una tarea que termina después: la fila queda `enviado` con su id y la cierra
 * `cerrarPago` cuando se sepa cómo terminó.
 */
export type Aceptada = { idExterno: string; enCurso: true }

/**
 * La `llamada` la lanza solo cuando consta que no se cobró. Cualquier otro error deja el cobro
 * `dudoso`.
 */
export class SinCobro extends Error {
  constructor(readonly codigo: string) {
    super(`El proveedor no cobró la llamada: ${codigo}`)
    this.name = 'SinCobro'
  }
}

export type Pago =
  | { estado: 'confirmado'; resultado: Json }
  /** No se sabe si llegó: no se reenvía; hace falta un «sí» con motivo `cobro_dudoso`. */
  | { estado: 'dudoso'; gastoId: string }
  /** No se cobró; reintentar pide otra clave_paso (otro intento). */
  | { estado: 'fallido'; errorCodigo: string | null }
  /** El proveedor ya la tiene (hay id) o la está enviando otro ejecutor. */
  | { estado: 'en_curso'; idExterno: string | null }
  /** Pasaría el margen del 10 %: no se llamó; hace falta un «sí» con motivo `sobrecosto`. */
  | { estado: 'sobrecosto'; contadoMicrousd: number; limiteMicrousd: number }
  | {
      estado: 'rechazado'
      motivo: Exclude<Reserva['resultado'], 'ok' | 'ya_existia' | 'sobrecosto'>
    }

function segunFila(fila: FilaGasto): Pago {
  if (fila.estado === 'confirmado') return { estado: 'confirmado', resultado: fila.resultado }
  if (fila.estado === 'fallido') return { estado: 'fallido', errorCodigo: fila.error_codigo }
  if (fila.estado === 'dudoso') return { estado: 'dudoso', gastoId: fila.id }
  return { estado: 'en_curso', idExterno: fila.id_externo }
}

export async function pagar(
  paso: Paso,
  montoMicrousd: number,
  llamada: () => Promise<Respuesta | Aceptada>
): Promise<Pago> {
  const reserva = await reservar(paso, montoMicrousd)
  if (reserva.resultado === 'sobrecosto') {
    return {
      estado: 'sobrecosto',
      contadoMicrousd: reserva.contado_microusd,
      limiteMicrousd: reserva.limite_microusd
    }
  }
  if (reserva.resultado !== 'ok' && reserva.resultado !== 'ya_existia') {
    return { estado: 'rechazado', motivo: reserva.resultado }
  }

  const { gasto } = reserva
  const { usuarioId } = paso
  // Enviado sin respuesta ni id: pudo cobrarse.
  if (gasto.estado === 'enviado' && !gasto.id_externo) {
    return segunFila(await cerrar(usuarioId, gasto.id, { estado: 'dudoso', errorCodigo: 'sin_respuesta' }))
  }
  if (gasto.estado !== 'reservado') return segunFila(gasto)
  // Entre la reserva anterior y este reintento el anuncio pudo cambiar.
  if (reserva.resultado === 'ya_existia') {
    const motivo = await motivoParaNoEnviar(paso)
    if (motivo) return { estado: 'rechazado', motivo }
  }
  if (!(await marcarEnviado(usuarioId, gasto.id))) return { estado: 'en_curso', idExterno: null }

  let respuesta: Respuesta | Aceptada
  try {
    respuesta = await llamada()
  } catch (error) {
    const cierre =
      error instanceof SinCobro
        ? { estado: 'fallido' as const, errorCodigo: error.codigo }
        : { estado: 'dudoso' as const, errorCodigo: 'sin_respuesta' }
    return segunFila(await cerrar(usuarioId, gasto.id, cierre))
  }

  if ('enCurso' in respuesta) {
    await anotarIdExterno(usuarioId, gasto.id, respuesta.idExterno)
    return { estado: 'en_curso', idExterno: respuesta.idExterno }
  }
  return segunFila(await cerrar(usuarioId, gasto.id, { estado: 'confirmado', ...respuesta }))
}
