// Lo que guiones le pide a la base. La clave secreta salta RLS: cada consulta filtra por el
// usuario_id del token.
import { createClient } from '@supabase/supabase-js'
import type { Database, Json } from '../../../shared/supabase-tipos'

const columnasAnuncio =
  'id, producto_id, estilo, estado, modelo_guion, modelo_guion_usado, costo_estimado_microusd, costo_aprobado_microusd, costo_real_microusd, error_mensaje, creado_en, actualizado_en, borrado_en'
const columnasEscena = 'id, orden, prompt, texto_voz, efecto_sonido'

type FilaAprobacion = Database['public']['Tables']['aprobacion']['Row']
type RespuestaAprobacion = { resultado: string; aprobacion?: FilaAprobacion }
export type EscenaNueva = { prompt: string; texto_voz: string; efecto_sonido: string | null }

// hook_token es secreto del servidor y nunca sale en una respuesta.
function sinSecretos({ resultado, aprobacion }: RespuestaAprobacion) {
  if (!aprobacion) return { resultado, aprobacion: undefined }
  const { id, anuncio_id, motivo, costo_estimado_microusd, incremento_microusd } = aprobacion
  const { desglose, decision, decidida_en, expira_en, creado_en } = aprobacion
  return {
    resultado,
    aprobacion: {
      id,
      anuncio_id,
      motivo,
      costo_estimado_microusd,
      incremento_microusd,
      desglose,
      decision,
      decidida_en,
      expira_en,
      creado_en
    }
  }
}

export function crearAlmacen(url: string, claveSecreta: string) {
  const base = createClient<Database>(url, claveSecreta, {
    auth: { persistSession: false, autoRefreshToken: false }
  })

  return {
    async producto(usuarioId: string, id: string) {
      const { data, error } = await base
        .from('producto')
        .select('nombre, oferta, precio, moneda, pais, borrado_en')
        .eq('id', id)
        .eq('usuario_id', usuarioId)
        .maybeSingle()
      if (error) throw error
      return data
    },
    async anuncio(usuarioId: string, id: string) {
      const { data, error } = await base
        .from('anuncio')
        .select(columnasAnuncio)
        .eq('id', id)
        .eq('usuario_id', usuarioId)
        .maybeSingle()
      if (error) throw error
      return data
    },
    async crear(usuarioId: string, datos: { id: string; producto_id: string; estilo: string }) {
      const { data, error } = await base
        .from('anuncio')
        .insert({ ...datos, usuario_id: usuarioId })
        .select(columnasAnuncio)
        .single()
      if (error?.code === '23505') return 'id_ocupado' as const
      if (error) throw error
      return data
    },
    async aprobarGuion(
      usuarioId: string,
      anuncioId: string,
      maximoMicrousd: number,
      topes: { diario: number; mensual: number }
    ) {
      const { data, error } = await base.rpc('aprobar_guion', {
        p_usuario_id: usuarioId,
        p_anuncio_id: anuncioId,
        p_maximo_microusd: maximoMicrousd,
        p_desglose: { guion: maximoMicrousd },
        p_tope_diario_microusd: topes.diario,
        p_tope_mensual_microusd: topes.mensual
      })
      if (error) throw error
      return sinSecretos(data as unknown as RespuestaAprobacion)
    },
    async anotarModelo(usuarioId: string, anuncioId: string, modelo: string) {
      const { error } = await base
        .from('anuncio')
        .update({ modelo_guion: modelo })
        .eq('id', anuncioId)
        .eq('usuario_id', usuarioId)
      if (error) throw error
    },
    /** Solo lectura del libro de gasto: lo escribe aprobaciones. */
    async gasto(usuarioId: string, clavePaso: string) {
      const { data, error } = await base
        .from('gasto')
        .select('estado, enviado_en')
        .eq('clave_paso', clavePaso)
        .eq('usuario_id', usuarioId)
        .maybeSingle()
      if (error) throw error
      return data
    },
    /** datos.md: solo un anuncio en borrador pasa a error porque su guion falló. */
    async marcarError(usuarioId: string, anuncioId: string, mensaje: string) {
      const { error } = await base
        .from('anuncio')
        .update({ estado: 'error', error_mensaje: mensaje })
        .eq('id', anuncioId)
        .eq('usuario_id', usuarioId)
        .eq('estado', 'borrador')
      if (error) throw error
    },
    async guardarGuion(usuarioId: string, anuncioId: string, escenas: EscenaNueva[], modeloUsado: string) {
      const { data, error } = await base.rpc('guardar_guion', {
        p_usuario_id: usuarioId,
        p_anuncio_id: anuncioId,
        p_escenas: escenas,
        p_modelo_usado: modeloUsado
      })
      if (error) throw error
      return (data as { resultado: string }).resultado
    },
    async escenas(usuarioId: string, anuncioId: string) {
      const { data, error } = await base
        .from('escena')
        .select(columnasEscena)
        .eq('anuncio_id', anuncioId)
        .eq('usuario_id', usuarioId)
        .order('orden')
      if (error) throw error
      return data
    },
    async editarEscena(usuarioId: string, anuncioId: string, orden: number, textoVoz: string) {
      const { data, error } = await base
        .from('escena')
        .update({ texto_voz: textoVoz })
        .eq('anuncio_id', anuncioId)
        .eq('usuario_id', usuarioId)
        .eq('orden', orden)
        .select(columnasEscena)
        .single()
      if (error) throw error
      return data
    },
    /** Un «sí» de generación es cualquier aprobada que no sea la del guion. */
    async haySiDeGeneracion(usuarioId: string, anuncioId: string) {
      const { count, error } = await base
        .from('aprobacion')
        .select('id', { count: 'exact', head: true })
        .eq('anuncio_id', anuncioId)
        .eq('usuario_id', usuarioId)
        .eq('decision', 'aprobada')
        .neq('motivo', 'guion')
      if (error) throw error
      return count !== 0
    },
    async pedirSiDeGeneracion(usuarioId: string, anuncioId: string, total: number, desglose: Json & object) {
      const { data, error } = await base.rpc('registrar_aprobacion', {
        p_usuario_id: usuarioId,
        p_anuncio_id: anuncioId,
        p_motivo: 'generacion_inicial',
        p_costo_estimado_microusd: total,
        p_desglose: desglose
      })
      if (error) throw error
      return sinSecretos(data as unknown as RespuestaAprobacion)
    }
  }
}

export type Almacen = ReturnType<typeof crearAlmacen>
