// El libro de gasto en la base (masterplan/datos.md › gasto). Solo servidor.
import { createClient } from '@supabase/supabase-js'
import { leerEnvServidor } from '../../../shared/env.server'
import type { Database, Json } from '../../../shared/supabase-tipos'

export type Paso = {
  usuarioId: string
  anuncioId: string
  escenaId?: string
  proveedor: 'apimart' | 'elevenlabs' | 'texto'
  concepto: 'guion' | 'imagen' | 'video' | 'voz' | 'efecto' | 'musica'
  modelo: string
  /** Única por llamada paga: anuncio:escena_o_anuncio:concepto:modelo:intento */
  clavePaso: string
}

export type FilaGasto = Database['public']['Tables']['gasto']['Row']

export type Reserva =
  | { resultado: 'ok' | 'ya_existia'; gasto: FilaGasto }
  | { resultado: 'sobrecosto'; contado_microusd: number; limite_microusd: number }
  | {
      resultado:
        | 'datos_invalidos'
        | 'no_encontrado'
        | 'clave_de_otro_anuncio'
        | 'aprobacion_pendiente'
        | 'en_papelera'
        | 'estado_no_admite'
        | 'escena_no_encontrada'
        | 'sin_aprobacion'
    }

let cliente: ReturnType<typeof crear> | undefined

function crear() {
  const env = leerEnvServidor()
  return createClient<Database>(env.VITE_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  })
}

const base = () => (cliente ??= crear())

export async function reservar(paso: Paso, montoMicrousd: number): Promise<Reserva> {
  const { data, error } = await base().rpc('reservar_gasto', {
    p_usuario_id: paso.usuarioId,
    p_anuncio_id: paso.anuncioId,
    p_escena_id: paso.escenaId,
    p_proveedor: paso.proveedor,
    p_concepto: paso.concepto,
    p_modelo: paso.modelo,
    p_clave_paso: paso.clavePaso,
    p_monto_microusd: montoMicrousd
  })
  if (error) throw error
  return data as unknown as Reserva
}

/** Solo un ejecutor envía: false si la fila ya no estaba `reservado`. */
export async function marcarEnviado(usuarioId: string, gastoId: string): Promise<boolean> {
  const { data, error } = await base()
    .from('gasto')
    .update({ estado: 'enviado', enviado_en: new Date().toISOString() })
    .eq('id', gastoId)
    .eq('usuario_id', usuarioId)
    .eq('estado', 'reservado')
    .select('id')
  if (error) throw error
  return data.length === 1
}

/** La tarea quedó aceptada por el proveedor: la fila sigue `enviado`, ahora con su id. */
export async function anotarIdExterno(usuarioId: string, gastoId: string, idExterno: string) {
  const { error } = await base()
    .from('gasto')
    .update({ id_externo: idExterno })
    .eq('id', gastoId)
    .eq('usuario_id', usuarioId)
    .eq('estado', 'enviado')
  if (error) throw error
}

/**
 * Lo que `reservar_gasto` revisa antes de crear la fila y no vuelve a revisar si ya existe. Devuelve
 * por qué ya no se puede enviar, o null.
 */
export async function motivoParaNoEnviar({ usuarioId, anuncioId, concepto }: Paso) {
  const anuncio = await base()
    .from('anuncio')
    .select('estado, borrado_en')
    .eq('id', anuncioId)
    .eq('usuario_id', usuarioId)
    .single()
  if (anuncio.error) throw anuncio.error
  const pendientes = await base()
    .from('aprobacion')
    .select('id', { count: 'exact', head: true })
    .eq('anuncio_id', anuncioId)
    .eq('usuario_id', usuarioId)
    .eq('decision', 'pendiente')
  if (pendientes.error) throw pendientes.error
  if (pendientes.count) return 'aprobacion_pendiente' as const
  if (anuncio.data.borrado_en) return 'en_papelera' as const
  const admite = concepto === 'guion' ? ['borrador', 'guion'] : ['generando']
  return admite.includes(anuncio.data.estado) ? null : ('estado_no_admite' as const)
}

export type Cierre = {
  estado: 'confirmado' | 'fallido' | 'dudoso'
  montoRealMicrousd?: number
  resultado?: Json
  idExterno?: string
  errorCodigo?: string
}

/** Devuelve la fila como quedó, que puede ser la que otro ejecutor ya había cerrado. */
export async function cerrar(usuarioId: string, gastoId: string, cierre: Cierre): Promise<FilaGasto> {
  const { data, error } = await base().rpc('cerrar_gasto', {
    p_usuario_id: usuarioId,
    p_gasto_id: gastoId,
    p_estado: cierre.estado,
    p_monto_real_microusd: cierre.montoRealMicrousd,
    p_resultado: cierre.resultado,
    p_id_externo: cierre.idExterno,
    p_error_codigo: cierre.errorCodigo
  })
  if (error) throw error
  const respuesta = data as unknown as { resultado: string; gasto?: FilaGasto }
  if ((respuesta.resultado !== 'ok' && respuesta.resultado !== 'ya_cerrado') || !respuesta.gasto) {
    throw new Error(`No se pudo cerrar el gasto: ${respuesta.resultado}`)
  }
  return respuesta.gasto
}
