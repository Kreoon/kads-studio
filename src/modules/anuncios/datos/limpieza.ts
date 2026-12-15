// Lo que la limpieza diaria lee y borra (masterplan/datos.md). Solo servidor. Recorre todas las
// cuentas; `usuario` la limita a una. Los cambios filtran siempre por el dueño de la fila.
import { createClient } from '@supabase/supabase-js'
import { leerEnvServidor } from '../../../shared/env.server'
import type { Database } from '../../../shared/supabase-tipos'

export type Bucket = 'fotos' | 'clips' | 'audios' | 'videos'
export type Archivo = { ruta: string; creado: number }

const PAGINA = 1000

let cliente: ReturnType<typeof crear> | undefined

function crear() {
  const env = leerEnvServidor()
  return createClient<Database>(env.VITE_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  })
}

const base = () => (cliente ??= crear())

function sinError<T>({ data, error }: { data: T; error: unknown }): NonNullable<T> {
  if (error) throw error
  return data as NonNullable<T>
}

// ---------- Storage ----------

/** Lo que hay en una carpeta. Las subcarpetas vienen sin fecha. */
async function listar(bucket: Bucket, carpeta: string) {
  const todo: { name: string; id: string | null; created_at: string | null }[] = []
  for (let offset = 0; ; offset += PAGINA) {
    const pagina = sinError(await base().storage.from(bucket).list(carpeta, { limit: PAGINA, offset }))
    todo.push(...pagina)
    if (pagina.length < PAGINA) return todo
  }
}

export async function carpetas(bucket: Bucket, carpeta: string): Promise<string[]> {
  return (await listar(bucket, carpeta)).filter((e) => !e.id).map((e) => e.name)
}

export async function archivos(bucket: Bucket, carpeta: string): Promise<Archivo[]> {
  return (await listar(bucket, carpeta))
    .filter((e) => e.id)
    .map((e) => ({ ruta: `${carpeta}/${e.name}`, creado: Date.parse(e.created_at!) }))
}

/** Quitar lo que ya no está no es un error. */
export async function quitar(bucket: Bucket, rutas: string[]): Promise<number> {
  if (!rutas.length) return 0
  return sinError(await base().storage.from(bucket).remove(rutas)).length
}

// ---------- Anuncios ----------

export async function enPapeleraDesdeAntes(limite: string, usuario?: string) {
  let consulta = base()
    .from('anuncio')
    .select('id, usuario_id')
    .lt('borrado_en', limite)
    .is('purgado_en', null)
  if (usuario) consulta = consulta.eq('usuario_id', usuario)
  return sinError(await consulta)
}

/** Anuncios quietos, creados antes del límite, que aún anotan alguna pieza guardada. */
export async function conPiezas(limite: string, usuario?: string) {
  let consulta = base()
    .from('anuncio')
    .select('id, usuario_id, escena!inner(id)')
    .lt('creado_en', limite)
    .is('purgado_en', null)
    .not('estado', 'in', '("por_aprobar","en_fila","generando","montando")')
    .or('ruta_imagen.not.is.null,ruta_clip.not.is.null,ruta_audio.not.is.null,ruta_efecto.not.is.null', {
      referencedTable: 'escena'
    })
  if (usuario) consulta = consulta.eq('usuario_id', usuario)
  return sinError(await consulta)
}

/** Las columnas que apuntaban a un archivo borrado quedan vacías. */
export async function olvidarPiezas(usuarioId: string, anuncioId: string, rutas: string[]) {
  if (!rutas.length) return
  const columnas = ['ruta_imagen', 'ruta_clip', 'ruta_audio', 'ruta_efecto'] as const
  for (const columna of columnas) {
    const vacia: Database['public']['Tables']['escena']['Update'] = {}
    vacia[columna] = null
    sinError(
      await base()
        .from('escena')
        .update(vacia)
        .eq('usuario_id', usuarioId)
        .eq('anuncio_id', anuncioId)
        .in(columna, rutas)
        .select('id')
    )
  }
  sinError(
    await base()
      .from('anuncio')
      .update({ ruta_musica: null })
      .eq('usuario_id', usuarioId)
      .eq('id', anuncioId)
      .in('ruta_musica', rutas)
      .select('id')
  )
  sinError(
    await base()
      .from('tarea_apimart')
      .update({ ruta_storage: null })
      .eq('usuario_id', usuarioId)
      .eq('anuncio_id', anuncioId)
      .in('ruta_storage', rutas)
      .select('id')
  )
}

/** Borra el contenido; quedan la fila, sus aprobaciones y su gasto como registro de dinero. */
export async function purgar(usuarioId: string, anuncioId: string) {
  for (const tabla of ['tarea_apimart', 'escena', 'version'] as const) {
    sinError(
      await base().from(tabla).delete().eq('usuario_id', usuarioId).eq('anuncio_id', anuncioId).select('id')
    )
  }
  sinError(
    await base()
      .from('gasto')
      .update({ resultado: null })
      .eq('usuario_id', usuarioId)
      .eq('anuncio_id', anuncioId)
      .select('id')
  )
  // Va de último: si algo falla antes, mañana se vuelve a intentar.
  sinError(
    await base()
      .from('anuncio')
      .update({ purgado_en: new Date().toISOString(), ruta_musica: null })
      .eq('usuario_id', usuarioId)
      .eq('id', anuncioId)
      .select('id')
  )
}

// ---------- Videos ----------

export async function videosAnteriores(limite: string, usuario?: string) {
  let consulta = base()
    .from('version')
    .select('id, usuario_id, ruta_mp4')
    .lt('creado_en', limite)
    .is('archivo_borrado_en', null)
    .not('ruta_mp4', 'is', null)
  if (usuario) consulta = consulta.eq('usuario_id', usuario)
  return sinError(await consulta)
}

export async function marcarVideoBorrado(usuarioId: string, versionId: string) {
  sinError(
    await base()
      .from('version')
      .update({ ruta_mp4: null, archivo_borrado_en: new Date().toISOString() })
      .eq('usuario_id', usuarioId)
      .eq('id', versionId)
      .select('id')
  )
}

// ---------- Productos ----------

export async function productosBorrados(limite: string, usuario?: string) {
  let consulta = base().from('producto').select('id, usuario_id').lt('borrado_en', limite).not('fotos', 'eq', '{}')
  if (usuario) consulta = consulta.eq('usuario_id', usuario)
  return sinError(await consulta)
}

/** La fila se va si no tiene anuncios; si los tiene, queda sin fotos. */
export async function retirarProducto(usuarioId: string, productoId: string) {
  const { count, error } = await base()
    .from('anuncio')
    .select('id', { count: 'exact', head: true })
    .eq('usuario_id', usuarioId)
    .eq('producto_id', productoId)
  if (error) throw error
  const tabla = base().from('producto')
  const cambio = count ? tabla.update({ fotos: [] }) : tabla.delete()
  sinError(await cambio.eq('usuario_id', usuarioId).eq('id', productoId).select('id'))
}

export async function fotosAnotadas(usuarioId: string): Promise<Set<string>> {
  // Por páginas: una lista cortada haría borrar fotos en uso.
  const anotadas = new Set<string>()
  for (let desde = 0; ; desde += PAGINA) {
    const pagina = sinError(
      await base()
        .from('producto')
        .select('fotos')
        .eq('usuario_id', usuarioId)
        .order('id')
        .range(desde, desde + PAGINA - 1)
    )
    for (const producto of pagina) for (const foto of producto.fotos) anotadas.add(foto)
    if (pagina.length < PAGINA) return anotadas
  }
}

// ---------- Aprobaciones y fila ----------

export async function aprobacionesVencidas(ahora: string, usuario?: string) {
  let consulta = base()
    .from('aprobacion')
    .select('id, usuario_id')
    .eq('decision', 'pendiente')
    .lt('expira_en', ahora)
  if (usuario) consulta = consulta.eq('usuario_id', usuario)
  return sinError(await consulta)
}

export async function cuentasConFila(usuario?: string): Promise<string[]> {
  let consulta = base().from('anuncio').select('usuario_id').eq('estado', 'en_fila')
  if (usuario) consulta = consulta.eq('usuario_id', usuario)
  return [...new Set(sinError(await consulta).map((a) => a.usuario_id))]
}
