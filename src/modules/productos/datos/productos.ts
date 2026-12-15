// Lo único que productos le pide a la base y a Storage. La clave secreta salta RLS: cada consulta
// filtra por el usuario_id del token.
import { createClient } from '@supabase/supabase-js'
import type { Database } from '../../../shared/supabase-tipos'

export type DatosProducto = {
  nombre: string
  precio: number
  moneda: string
  pais: string
  oferta: string
  fotos: string[]
}

export type Producto = DatosProducto & {
  id: string
  creado_en: string
  actualizado_en: string
  borrado_en: string | null
}

export type Almacen = {
  buscar(usuarioId: string, id: string): Promise<Producto | null>
  crear(usuarioId: string, datos: DatosProducto & { id: string }): Promise<Producto | 'id_ocupado'>
  /** null si ya no hay un producto vivo que cambiar. */
  actualizar(usuarioId: string, id: string, cambios: DatosProducto): Promise<Producto | null>
  borrar(usuarioId: string, id: string): Promise<'ok' | 'no_encontrado' | 'anuncios_en_marcha'>
  firmarSubida(ruta: string): Promise<{ ruta: string; token: string }>
  /** Peso y primeros bytes; null si el archivo no existe. */
  leerFoto(ruta: string): Promise<{ bytes: number; inicio: Uint8Array } | null>
  quitarFotos(rutas: string[]): Promise<void>
}

const columnas = 'id, nombre, precio, moneda, pais, oferta, fotos, creado_en, actualizado_en, borrado_en'

export function crearAlmacen(url: string, claveSecreta: string): Almacen {
  const base = createClient<Database>(url, claveSecreta, {
    auth: { persistSession: false, autoRefreshToken: false }
  })
  const tabla = () => base.from('producto')
  const fotos = () => base.storage.from('fotos')

  return {
    async buscar(usuarioId, id) {
      const { data, error } = await tabla().select(columnas).eq('id', id).eq('usuario_id', usuarioId).maybeSingle()
      if (error) throw error
      return data
    },
    async crear(usuarioId, datos) {
      const { data, error } = await tabla()
        .insert({ ...datos, usuario_id: usuarioId })
        .select(columnas)
        .single()
      if (error?.code === '23505') return 'id_ocupado'
      if (error) throw error
      return data
    },
    async actualizar(usuarioId, id, cambios) {
      const { data, error } = await tabla()
        .update(cambios)
        .eq('id', id)
        .eq('usuario_id', usuarioId)
        .is('borrado_en', null)
        .select(columnas)
        .maybeSingle()
      if (error) throw error
      return data
    },
    // La función de la base bloquea el producto y mira sus anuncios en la misma transacción.
    async borrar(usuarioId, id) {
      const { data, error } = await base.rpc('borrar_producto', { p_usuario_id: usuarioId, p_producto_id: id })
      if (error) throw error
      const { resultado } = data as { resultado: string }
      return resultado === 'no_encontrado' || resultado === 'anuncios_en_marcha' ? resultado : 'ok'
    },
    async firmarSubida(ruta) {
      const { data, error } = await fotos().createSignedUploadUrl(ruta)
      if (error) throw error
      return { ruta: data.path, token: data.token }
    },
    async leerFoto(ruta) {
      const info = await fotos().info(ruta)
      if (info.error) {
        const { status, statusCode } = info.error as { status?: number; statusCode?: string }
        if (status === 404 || statusCode === '404' || statusCode === 'NoSuchKey') return null
        throw info.error
      }
      const enlace = await fotos().createSignedUrl(ruta, 60)
      if (enlace.error) throw enlace.error
      const res = await fetch(enlace.data.signedUrl, {
        headers: { range: 'bytes=0-11' },
        signal: AbortSignal.timeout(15_000)
      })
      if (!res.ok) throw new Error(`Storage respondió ${res.status} al leer una foto`)
      const inicio = new Uint8Array(await res.arrayBuffer()).slice(0, 12)
      return { bytes: info.data.size ?? 0, inicio }
    },
    async quitarFotos(rutas) {
      const { error } = await fotos().remove(rutas)
      if (error) throw error
    }
  }
}
