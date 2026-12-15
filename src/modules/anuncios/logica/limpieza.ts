// ANU-005: la tarea diaria. Borra lo que cumplió 30 días, las fotos sin producto, vence las
// aprobaciones sin respuesta y mueve la fila atascada. Repetirla no cambia nada más.
import { createHash, timingSafeEqual } from 'node:crypto'
import { leerEnvServidor } from '../../../shared/env.server'
import { ErrorApi } from '../../../shared/errores'
import { despertarAnuncio, vencerDecision } from '../../aprobaciones/index.server'
import { tomarSiguiente } from '../datos/estado'
import * as datos from '../datos/limpieza'

const DIA_MS = 86_400_000
const PLAZO_MS = 30 * DIA_MS
const HUERFANA_MS = DIA_MS

const resumen = (texto: string) => createHash('sha256').update(texto).digest()

/** Sin CRON_SECRET configurado nadie pasa. */
export function exigirSecreto(cabecera: string | undefined) {
  const secreto = leerEnvServidor().CRON_SECRET
  if (!secreto || !timingSafeEqual(resumen(cabecera ?? ''), resumen(`Bearer ${secreto}`))) {
    throw new ErrorApi('NO_AUTENTICADO', 'Falta la clave de la tarea diaria.')
  }
}

export type Alcance = {
  ahora?: number
  /** Limita la limpieza a una cuenta. */
  usuario?: string
}

/** `borrados` cuenta los archivos quitados. Un fallo no detiene lo demás; al final se avisa. */
export async function limpiar({ ahora = Date.now(), usuario }: Alcance = {}) {
  const limite = new Date(ahora - PLAZO_MS).toISOString()
  let borrados = 0
  let fallos = 0

  async function cadaUno<T>(que: string, lista: () => Promise<T[]>, hacer: (uno: T) => Promise<unknown>) {
    const intentar = async (tarea: () => Promise<unknown>) => {
      try {
        await tarea()
      } catch (error) {
        fallos++
        // Solo el nombre del error: el mensaje podría traer rutas.
        console.error(`Limpieza, ${que}: ${(error as Error).name}`)
      }
    }
    await intentar(async () => {
      for (const uno of await lista()) await intentar(() => hacer(uno))
    })
  }

  const quitar = async (bucket: datos.Bucket, rutas: string[]) => {
    borrados += await datos.quitar(bucket, rutas)
  }

  await cadaUno('papelera', () => datos.enPapeleraDesdeAntes(limite, usuario), async ({ id, usuario_id }) => {
    for (const bucket of ['clips', 'audios', 'videos'] as const) {
      await quitar(bucket, (await datos.archivos(bucket, `${usuario_id}/${id}`)).map((a) => a.ruta))
    }
    await datos.purgar(usuario_id, id)
  })

  await cadaUno('piezas', () => datos.conPiezas(limite, usuario), async ({ id, usuario_id }) => {
    for (const bucket of ['clips', 'audios'] as const) {
      const viejos = (await datos.archivos(bucket, `${usuario_id}/${id}`))
        .filter((a) => a.creado < ahora - PLAZO_MS)
        .map((a) => a.ruta)
      await quitar(bucket, viejos)
      await datos.olvidarPiezas(usuario_id, id, viejos)
    }
  })

  await cadaUno('videos', () => datos.videosAnteriores(limite, usuario), async ({ id, usuario_id, ruta_mp4 }) => {
    await quitar('videos', [ruta_mp4!])
    await datos.marcarVideoBorrado(usuario_id, id)
  })

  await cadaUno('productos', () => datos.productosBorrados(limite, usuario), async ({ id, usuario_id }) => {
    await quitar('fotos', (await datos.archivos('fotos', `${usuario_id}/${id}`)).map((a) => a.ruta))
    await datos.retirarProducto(usuario_id, id)
  })

  const cuentas = async () => (usuario ? [usuario] : datos.carpetas('fotos', ''))
  await cadaUno('fotos sueltas', cuentas, async (cuenta) => {
    const sueltas: string[] = []
    for (const producto of await datos.carpetas('fotos', cuenta)) {
      for (const foto of await datos.archivos('fotos', `${cuenta}/${producto}`)) {
        if (foto.creado < ahora - HUERFANA_MS) sueltas.push(foto.ruta)
      }
    }
    if (!sueltas.length) return
    // Se lee después de listar: un producto guardado entre tanto no pierde su foto.
    const anotadas = await datos.fotosAnotadas(cuenta)
    await quitar('fotos', sueltas.filter((ruta) => !anotadas.has(ruta)))
  })

  await cadaUno(
    'aprobaciones',
    () => datos.aprobacionesVencidas(new Date(ahora).toISOString(), usuario),
    ({ id, usuario_id }) => vencerDecision(usuario_id, id)
  )

  await cadaUno('fila', () => datos.cuentasConFila(usuario), async (cuenta) => {
    for (let id = await tomarSiguiente(cuenta); id; id = await tomarSiguiente(cuenta)) {
      await despertarAnuncio(cuenta, id)
    }
  })

  if (fallos) throw new Error(`La limpieza terminó con ${fallos} fallos.`)
  return { borrados }
}
