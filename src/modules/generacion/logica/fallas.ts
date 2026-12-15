// Qué hacer con un paso según lo que ya le pasó (GEN-004, 005 y 013). Solo decide, leyendo el libro
// de gasto y los «sí» ya dados: el nuevo «sí» lo pide el workflow.
import { MODELOS_PIEZA } from '../../aprobaciones/index'
import type { Gasto } from '../datos/piezas'

/** masterplan/api.md: lo más que se espera una tarea desde que se envió. */
export const ESPERA_MAXIMA_MS: Record<string, number> = {
  imagen: 10 * 60_000,
  video: 20 * 60_000,
  musica: 10 * 60_000
}

/** Cuando el proveedor pide esperar y no dice cuánto. */
export const ESPERA_429_S = 30

const FALLAS_ANTES_DE_PROPONER = 2

/**
 * Modelo parecido para cada uno (api.md). No tienen: el video con labios (ningún otro sincroniza con
 * un audio), los efectos y la música (no hay cliente de música de ElevenLabs).
 */
export const ALTERNOS: Record<string, { modelo: string; maximo_s?: number }> = {
  [MODELOS_PIEZA.imagen]: { modelo: 'gpt-image-2.5-ext@sunburst' },
  // 1.1 solo llega a 10 s.
  [MODELOS_PIEZA.video]: { modelo: 'gemini-omni-1.1-flash', maximo_s: 10 },
  [MODELOS_PIEZA.voz]: { modelo: 'eleven_flash_v2_5' }
}

export type Si = { motivo: string; decidida_en: string | null; desglose: unknown }

export type Decision =
  /** `clave` viene cuando se retoma la misma fila; sin ella es un intento nuevo. */
  | { accion: 'pagar'; modelo: string; clave?: string }
  /** No se sabe si el anterior se cobró: no se reenvía sin un «sí». */
  | { accion: 'dudoso' }
  /** Falló dos veces: hay otro modelo, que necesita un «sí». */
  | { accion: 'proponer'; anterior: string; modelo: string }
  | { accion: 'rendirse' }

const despues = (si: Si, instante: string | null) =>
  Date.parse(si.decidida_en ?? '') > Date.parse(instante ?? '')

/** El alterno que la persona ya aprobó para este paso. */
export function alternoAprobado(aprobaciones: Si[], concepto: string, escenaId: string | null) {
  return aprobaciones
    .filter((si) => si.motivo === 'modelo_alterno')
    .map((si) => (si.desglose as { alterno?: { concepto: string; escena_id: string | null; modelo: string } }).alterno)
    .findLast((a) => a?.concepto === concepto && a.escena_id === escenaId)?.modelo
}

/** `filas`: los intentos de un paso, del más viejo al más nuevo. */
export function decidir(filas: Gasto[], modeloBase: string, aprobaciones: Si[], maximoAlterno_s = 0): Decision {
  const ultima = filas.at(-1)
  if (!ultima) return { accion: 'pagar', modelo: modeloBase }
  if (ultima.estado === 'reservado' || ultima.estado === 'enviado') {
    return { accion: 'pagar', modelo: ultima.modelo, clave: ultima.clave_paso }
  }
  const reanudado = aprobaciones.some((si) => si.motivo === 'reanudar' && despues(si, ultima.cerrado_en))
  if (ultima.estado === 'dudoso') {
    const reenviar = aprobaciones.some((si) => si.motivo === 'cobro_dudoso' && despues(si, ultima.cerrado_en))
    return reenviar || reanudado ? { accion: 'pagar', modelo: ultima.modelo } : { accion: 'dudoso' }
  }
  // Un 429 no es falla: se repite con el mismo modelo.
  if (ultima.estado === 'confirmado' || ultima.error_codigo === 'espera') {
    return { accion: 'pagar', modelo: ultima.modelo }
  }

  const modelo = alternoAprobado(aprobaciones, ultima.concepto, ultima.escena_id) ?? modeloBase
  const fallas = filas.filter(
    (f) =>
      f.modelo === modelo &&
      f.estado === 'fallido' &&
      f.error_codigo !== 'espera' &&
      // «Continuar» vuelve a empezar la cuenta.
      !aprobaciones.some((si) => si.motivo === 'reanudar' && despues(si, f.cerrado_en))
  ).length
  if (fallas < FALLAS_ANTES_DE_PROPONER) return { accion: 'pagar', modelo }

  const alterno = ALTERNOS[modelo]
  if (!alterno || (alterno.maximo_s && maximoAlterno_s > alterno.maximo_s)) return { accion: 'rendirse' }
  return { accion: 'proponer', anterior: modelo, modelo: alterno.modelo }
}

/** La tarea lleva más de lo que se le espera. */
export const agotada = ({ concepto, enviado_en }: Gasto, ahora = Date.now()) =>
  ahora - Date.parse(enviado_en ?? '') > ESPERA_MAXIMA_MS[concepto]

/** Cuánto cuenta una fila contra lo aprobado; la misma regla que `gasto_cuenta` en la base. */
export function cuenta({ estado, monto_reservado_microusd, monto_real_microusd }: Gasto): number {
  if (estado === 'confirmado') return monto_real_microusd ?? monto_reservado_microusd
  if (estado === 'fallido') return monto_real_microusd ?? 0
  return monto_reservado_microusd
}
