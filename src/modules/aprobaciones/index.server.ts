// Contrato de servidor del módulo aprobaciones. server/app.ts monta este router en /api:
// cada ruta se declara aquí con su camino completo debajo de /api.
import { Router } from 'express'
import { resumeHook, start } from 'workflow/api'
import { HookConflictError, HookNotFoundError } from 'workflow/errors'
import { z } from 'zod'
import { anuncio } from '../../../workflows/anuncio'
import { leerEnvServidor } from '../../shared/env.server'
import { ErrorApi } from '../../shared/errores'
import type { Json } from '../../shared/supabase-tipos'
import { usuarioDe } from '../cuentas/index.server'
import * as datos from './datos/aprobaciones'
import { cotizarAnuncio, type EntradaCotizacion } from './logica/cotizar'

export { pagar, SinCobro, type Aceptada, type Paso, type Pago, type Respuesta } from './logica/pagar'
export { cerrar as cerrarPago } from './datos/gasto'

export type NuevoSi = {
  motivo: 'sobrecosto' | 'cobro_dudoso' | 'modelo_alterno'
  /** Total del anuncio, con lo ya gastado. */
  totalMicrousd: number
  desglose: Record<string, unknown>
}

/** Paso del run: deja la pendiente de un «sí» nuevo y el anuncio en `por_aprobar`. */
export async function pedirNuevoSi(usuarioId: string, anuncioId: string, { motivo, totalMicrousd, desglose }: NuevoSi) {
  const { resultado, aprobacion } = await datos.registrar(
    usuarioId,
    anuncioId,
    motivo,
    totalMicrousd,
    desglose as Json & object,
    tokenDe(anuncioId)
  )
  if (!aprobacion) throw new Error(`No se pudo pedir el «sí»: ${resultado}`)
  return { id: aprobacion.id, expira_en: aprobacion.expira_en }
}

const tokenDe = (anuncioId: string) => `anuncio:${anuncioId}`
const OCHO_DIAS_MS = 8 * 86_400_000

/** Arranca el run del anuncio. Repetirlo mientras hay uno vivo no hace nada. */
export async function arrancarAnuncio(usuarioId: string, anuncioId: string) {
  try {
    const run = await start(anuncio, [usuarioId, anuncioId], { hook: { token: tokenDe(anuncioId) } })
    await datos.anotarRun(usuarioId, anuncioId, run.runId)
  } catch (error) {
    if (!HookConflictError.is(error)) throw error
  }
}

/** Paso del run: cotiza y deja la pendiente si no la hay, y devuelve cómo va la respuesta. */
export async function prepararDecision(usuarioId: string, anuncioId: string) {
  let actual = await datos.ultimaDeGeneracion(usuarioId, anuncioId)
  if (!actual) {
    const { estilo, costo_real_microusd, escenas } = await datos.paraCotizar(usuarioId, anuncioId)
    const { desglose, totalMicrousd } = cotizarAnuncio({
      estilo: estilo as EntradaCotizacion['estilo'],
      escenas,
      guionMicrousd: costo_real_microusd
    })
    const { resultado, aprobacion } = await datos.registrar(
      usuarioId,
      anuncioId,
      'generacion_inicial',
      totalMicrousd,
      desglose,
      tokenDe(anuncioId)
    )
    if (!aprobacion) throw new Error(`No se pudo pedir el «sí»: ${resultado}`)
    actual = aprobacion
  } else if (actual.decision === 'pendiente') {
    await datos.anotarHook(usuarioId, actual.id, tokenDe(anuncioId))
  } else if (actual.decision === 'reemplazada') {
    // Se está escribiendo otro guion: su pendiente aún no existe.
    const plazo = new Date(Date.now() + OCHO_DIAS_MS).toISOString()
    return { id: actual.id, decision: 'pendiente', expira_en: plazo }
  }
  const { id, decision, expira_en } = actual
  return { id, decision, expira_en }
}

/** Paso del run: a los 8 días sin respuesta (APR-006). */
export const vencerDecision = datos.vencer

const esquema = z.object({
  decision: z.enum(['aprobada', 'rechazada'], 'Responde sí o no.'),
  costo_mostrado_microusd: z.number('Falta el costo que viste.').int().positive()
})

// Contador en memoria por instancia (api.md): el freno real del gasto está en la base.
const usos = new Map<string, { desde: number; cuantos: number }>()

function contarUso(usuarioId: string, porMinuto: number, ahora = Date.now()) {
  const uso = usos.get(usuarioId)
  if (!uso || ahora - uso.desde >= 60_000) usos.set(usuarioId, { desde: ahora, cuantos: 1 })
  else if (++uso.cuantos > porMinuto) throw new ErrorApi('LIMITE', 'Vas muy rápido. Espera un minuto.')
}

// En pantalla: dos decimales redondeando hacia arriba (datos.md › Dinero y fechas).
const enUsd = (microusd: number) => (Math.ceil(microusd / 10_000) / 100).toFixed(2)

function rechazo({ resultado, costo_estimado_microusd: vigente = 0 }: datos.RespuestaAprobacion): ErrorApi {
  const conflicto = (mensaje: string, campos?: Record<string, string>) =>
    new ErrorApi('CONFLICTO', mensaje, campos)
  switch (resultado) {
    case 'no_encontrada':
      return new ErrorApi('NO_ENCONTRADO', 'Esa aprobación no existe.')
    case 'costo_cambio':
      return conflicto(`El costo cambió: ahora es US$${enUsd(vigente)}. Revísalo y confirma otra vez.`, {
        costo_estimado_microusd: String(vigente)
      })
    case 'tope_diario':
      return new ErrorApi('TOPE', 'Este anuncio pasa el tope de gasto de hoy. Inténtalo mañana.')
    case 'tope_mensual':
      return new ErrorApi('TOPE', 'Este anuncio pasa el tope de gasto del mes.')
    case 'tope_sin_configurar':
      return new ErrorApi('TOPE', 'Falta configurar el tope de gasto.')
    case 'ya_decidida':
      return conflicto('Ya habías respondido.')
    case 'vencida':
      return conflicto('Pasaron 8 días sin respuesta y este costo venció.')
    case 'producto_borrado':
      return conflicto('El producto de este anuncio se borró.')
    default:
      return conflicto('Este anuncio ya no admite esa respuesta.')
  }
}

/** Falso si el anuncio no tiene un run vivo al que avisar. */
async function avisarRun(anuncioId: string): Promise<boolean> {
  try {
    await resumeHook(tokenDe(anuncioId), {})
    return true
  } catch (error) {
    if (!HookNotFoundError.is(error)) throw error
    return false
  }
}

/** Despierta al run del anuncio; si ya no hay uno, arranca otro que lee la base. */
export async function despertarAnuncio(usuarioId: string, anuncioId: string) {
  if (!(await avisarRun(anuncioId))) await arrancarAnuncio(usuarioId, anuncioId)
}

/** Tras la respuesta. Solo un «sí» justifica arrancar un run nuevo. */
async function avisar(usuarioId: string, { anuncio_id, decision }: datos.FilaAprobacion) {
  if (decision === 'aprobada') await despertarAnuncio(usuarioId, anuncio_id)
  else await avisarRun(anuncio_id)
}

export const rutasAprobaciones = Router()

rutasAprobaciones.post('/aprobaciones/:id', async (req, res) => {
  const usuarioId = usuarioDe(res)
  contarUso(usuarioId, 10)
  const id = z.guid().safeParse(req.params.id)
  if (!id.success) throw rechazo({ resultado: 'no_encontrada' })
  const pedido = esquema.safeParse(req.body ?? {})
  if (!pedido.success) {
    const campos = Object.fromEntries(pedido.error.issues.map((i) => [i.path.join('.'), i.message]))
    throw new ErrorApi('VALIDACION', Object.values(campos).join(' '), campos)
  }

  const env = leerEnvServidor()
  const microusd = (usd: number) => Math.round(usd * 1e6)
  const respuesta = await datos.decidir(
    usuarioId,
    id.data,
    pedido.data.decision,
    pedido.data.costo_mostrado_microusd,
    { diario: microusd(env.TOPE_DIARIO_USD), mensual: microusd(env.TOPE_MENSUAL_USD) }
  )

  // También en un segundo toque: si el primer aviso falló, este lo repite.
  const { aprobacion } = respuesta
  if (aprobacion && (aprobacion.decision === 'aprobada' || aprobacion.decision === 'rechazada')) {
    await avisar(usuarioId, aprobacion)
  }
  if (respuesta.resultado !== 'ok' || !aprobacion) throw rechazo(respuesta)

  // hook_token es secreto del servidor y nunca sale en una respuesta.
  const { hook_token, usuario_id, actualizado_en, ...publica } = aprobacion
  void hook_token
  void usuario_id
  void actualizado_en
  res.json(publica)
})
