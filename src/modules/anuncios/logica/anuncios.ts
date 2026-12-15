// ANU-003, 004 y 008, MON-003 y GUI-011: continuar, papelera, descarga y archivos de Mis anuncios.
import { z } from 'zod'
import { reanudar } from '../../../../workflows/reanudar'
import { ErrorApi } from '../../../shared/errores'
import { loQueFalta } from '../../generacion/index.server'
import * as datos from '../datos/anuncios'

const DIAS_GUARDADOS_MS = 30 * 86_400_000
const ENLACE_S = 300

const noExiste = () => new ErrorApi('NO_ENCONTRADO', 'Ese anuncio no existe.')
const conflicto = (mensaje: string) => new ErrorApi('CONFLICTO', mensaje)
const ocupado = () => conflicto('Este anuncio cambió. Actualiza la pantalla.')
const yaNoEsta = () => new ErrorApi('NO_ENCONTRADO', 'Este video ya no está disponible. Guardamos los videos 30 días.')

// guid y no uuid: la base acepta cualquier 8-4-4-4-12, y guarda en minúsculas.
const identificador = (valor: unknown) => {
  const id = z.guid().safeParse(valor)
  return id.success ? id.data.toLowerCase() : null
}

/** Lo ajeno, lo que no existe y lo ya borrado se ven igual. */
async function propio(usuarioId: string, ruta: unknown) {
  const id = identificador(ruta)
  const anuncio = id ? await datos.leer(usuarioId, id) : null
  if (!anuncio || anuncio.purgado_en) throw noExiste()
  return anuncio
}

function publico(anuncio: Awaited<ReturnType<typeof propio>>) {
  const { purgado_en, workflow_run_id, ...resto } = anuncio
  void purgado_en
  void workflow_run_id
  return resto
}

const releer = async (usuarioId: string, id: string) => publico(await propio(usuarioId, id))

export async function continuarAnuncio(usuarioId: string, ruta: string) {
  const anuncio = await propio(usuarioId, ruta)
  const { id } = anuncio
  if (anuncio.borrado_en) throw conflicto('Está en la papelera. Recupéralo primero.')
  if (anuncio.estado !== 'error') throw conflicto('Este anuncio no necesita continuar.')

  // Sin escenas, lo que falló fue el guion: se vuelve a pedir desde la pantalla, con su propio «sí».
  if ((await datos.cuantasEscenas(usuarioId, id)) === 0) {
    const vuelve = await datos.cambiarDesde(usuarioId, id, 'error', { estado: 'borrador', error_mensaje: null })
    if (!vuelve) throw ocupado()
    return releer(usuarioId, id)
  }

  const falta = await loQueFalta(usuarioId, id)
  if (falta) {
    if (!(await datos.productoVivo(usuarioId, anuncio.producto_id))) {
      throw conflicto('El producto de este anuncio se borró.')
    }
    if ((await datos.pedirReanudar(usuarioId, id, falta.totalMicrousd, falta.desglose)) !== 'ok') throw ocupado()
    await datos.cambiarDesde(usuarioId, id, 'por_aprobar', { error_mensaje: null })
    await reanudar(usuarioId, id, anuncio.workflow_run_id)
  } else {
    // Todo está guardado: solo se vuelve a montar, sin cobrar.
    const vuelve = await datos.cambiarDesde(usuarioId, id, 'error', {
      estado: 'montando',
      progreso: 90,
      error_mensaje: null
    })
    if (!vuelve) throw ocupado()
    try {
      await reanudar(usuarioId, id, anuncio.workflow_run_id)
    } catch (error) {
      // Sin run nadie lo movería: vuelve a error para poder tocar «Continuar» otra vez.
      await datos.cambiarDesde(usuarioId, id, 'montando', { estado: 'error', error_mensaje: anuncio.error_mensaje })
      throw error
    }
  }
  return releer(usuarioId, id)
}

export async function mandarAPapelera(usuarioId: string, ruta: string) {
  const { id } = await propio(usuarioId, ruta)
  await datos.aPapelera(usuarioId, id)
  const anuncio = await releer(usuarioId, id)
  if (!anuncio.borrado_en) throw conflicto('No se puede borrar mientras se hace el video.')
  return anuncio
}

export async function restaurar(usuarioId: string, ruta: string) {
  const { id } = await propio(usuarioId, ruta)
  await datos.sacarDePapelera(usuarioId, id, new Date(Date.now() - DIAS_GUARDADOS_MS).toISOString())
  const anuncio = await releer(usuarioId, id)
  // Pasaron los 30 días y la limpieza aún no lo borró.
  if (anuncio.borrado_en) throw noExiste()
  return anuncio
}

export async function enlaceDeDescarga(usuarioId: string, ruta: string) {
  const id = identificador(ruta)
  const version = id ? await datos.version(usuarioId, id) : null
  if (!version) throw new ErrorApi('NO_ENCONTRADO', 'Ese video no existe.')
  const vencido = Date.now() - Date.parse(version.creado_en) >= DIAS_GUARDADOS_MS
  if (!version.ruta_mp4?.startsWith(`${usuarioId}/`) || version.archivo_borrado_en || vencido) throw yaNoEsta()
  return { url: await datos.firmar('videos', version.ruta_mp4, ENLACE_S, 'anuncio.mp4') }
}

export async function enlacesDeArchivos(usuarioId: string, anuncioId: unknown) {
  const { id } = await propio(usuarioId, anuncioId)
  const escenas = await Promise.all(
    (await datos.imagenesDe(usuarioId, id)).map(async ({ orden, ruta_imagen }) => ({
      orden,
      // Una imagen ya purgada no tumba las demás.
      imagen: ruta_imagen?.startsWith(`${usuarioId}/`)
        ? await datos.firmar('clips', ruta_imagen, ENLACE_S).catch(() => null)
        : null
    }))
  )
  return { urls: { miniatura: escenas.find((e) => e.imagen)?.imagen ?? null, escenas } }
}

// Contador en memoria por instancia (api.md): el freno real del gasto está en la base.
const usos = new Map<string, { desde: number; cuantos: number }>()

export function contarUso(clave: string, porMinuto: number, ahora = Date.now()) {
  const uso = usos.get(clave)
  if (!uso || ahora - uso.desde >= 60_000) usos.set(clave, { desde: ahora, cuantos: 1 })
  else if (++uso.cuantos > porMinuto) throw new ErrorApi('LIMITE', 'Vas muy rápido. Espera un minuto.')
}
