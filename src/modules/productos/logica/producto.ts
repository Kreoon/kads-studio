// PROD-001, 002, 003 y 007: contrato de entrada y reglas de los productos.
import { z } from 'zod'
import { ErrorApi } from '../../../shared/errores'
import type { Almacen, DatosProducto, Producto } from '../datos/productos'

export const MAX_BYTES_FOTO = 10 * 1024 * 1024
const extensiones = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const

// guid y no uuid: la base acepta cualquier 8-4-4-4-12, y guarda en minúsculas.
const id = z.guid('El identificador no es válido.').transform((texto) => texto.toLowerCase())

const texto = (falta: string, maximo: number, largo: string) =>
  z.string(falta).trim().min(1, falta).max(maximo, largo)

export const esquemaProducto = z.object({
  nombre: texto('Falta el nombre del producto.', 120, 'El nombre admite hasta 120 caracteres.'),
  precio: z
    .number('Falta el precio.')
    .positive('El precio debe ser mayor que cero.')
    .max(9_999_999_999.99, 'El precio es demasiado grande.')
    .multipleOf(0.01, 'El precio admite hasta dos decimales.'),
  moneda: z.string('Falta la moneda.').regex(/^[A-Z]{3}$/, 'La moneda no es válida.'),
  pais: z.string('Falta el país.').regex(/^[A-Z]{2}$/, 'El país no es válido.'),
  oferta: texto('Falta la oferta.', 500, 'La oferta admite hasta 500 caracteres.'),
  fotos: z
    .array(z.string(), 'Falta al menos una foto.')
    .min(1, 'Falta al menos una foto.')
    .max(8, 'Puedes subir hasta 8 fotos.')
})

export const esquemaProductoNuevo = esquemaProducto.extend({ id })

const tipoNoAdmitido = 'La foto debe ser JPG, PNG o WebP.'
export const esquemaSubida = z.object({
  producto_id: id,
  tipo: z.enum(['image/jpeg', 'image/png', 'image/webp'], tipoNoAdmitido),
  bytes: z
    .number('Falta el peso de la foto.')
    .int('El peso de la foto no es válido.')
    .positive('La foto está vacía.')
    .max(MAX_BYTES_FOTO, 'La foto pesa más de 10 MB.')
})

function validar<T extends z.ZodType>(esquema: T, entrada: unknown): z.output<T> {
  const resultado = esquema.safeParse(entrada ?? {})
  if (resultado.success) return resultado.data
  const campos: Record<string, string> = {}
  for (const { path, message } of resultado.error.issues) campos[path.join('.')] ??= message
  throw new ErrorApi('VALIDACION', [...new Set(Object.values(campos))].join(' '), campos)
}

const noExiste = () => new ErrorApi('NO_ENCONTRADO', 'Ese producto no existe.')
const yaBorrado = () => new ErrorApi('CONFLICTO', 'Ese producto ya se borró.')

function idDeRuta(valor: string) {
  const resultado = id.safeParse(valor)
  if (!resultado.success) throw noExiste()
  return resultado.data
}

const publico = ({ id, nombre, precio, moneda, pais, oferta, fotos, creado_en, actualizado_en }: Producto) => ({
  id,
  nombre,
  precio,
  moneda,
  pais,
  oferta,
  fotos,
  creado_en,
  actualizado_en
})

// Por contenido, no por extensión ni por lo que diga el navegador.
function esImagen(inicio: Uint8Array) {
  const empieza = (firma: number[], desde = 0) => firma.every((byte, i) => inicio[desde + i] === byte)
  return (
    empieza([0xff, 0xd8, 0xff]) ||
    empieza([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) ||
    (empieza([0x52, 0x49, 0x46, 0x46]) && empieza([0x57, 0x45, 0x42, 0x50], 8))
  )
}

const archivo = /^[0-9a-f-]{36}\.(jpg|png|webp)$/

/** Comprueba las fotos de `revisar`; las que no sirven se borran de Storage. */
async function comprobarFotos(
  almacen: Almacen,
  carpeta: string,
  fotos: string[],
  revisar: (ruta: string) => boolean = () => true
) {
  // Primero las rutas: nada fuera de la carpeta del producto se lee ni se borra.
  if (fotos.some((ruta) => !ruta.startsWith(carpeta) || !archivo.test(ruta.slice(carpeta.length)))) {
    throw new ErrorApi('VALIDACION', 'Hay una foto que no es de este producto.', {
      fotos: 'Hay una foto que no es de este producto.'
    })
  }
  const campos: Record<string, string> = {}
  const malas: string[] = []
  await Promise.all(
    fotos.map(async (ruta, i) => {
      if (!revisar(ruta)) return
      const foto = await almacen.leerFoto(ruta)
      if (!foto) {
        campos[`fotos.${i}`] = 'La foto no llegó. Súbela de nuevo.'
        return
      }
      const motivo =
        foto.bytes > MAX_BYTES_FOTO
          ? 'La foto pesa más de 10 MB.'
          : esImagen(foto.inicio)
            ? undefined
            : 'El archivo no es JPG, PNG ni WebP.'
      if (!motivo) return
      campos[`fotos.${i}`] = motivo
      malas.push(ruta)
    })
  )
  if (malas.length) await almacen.quitarFotos(malas)
  const motivos = [...new Set(Object.values(campos))]
  if (motivos.length) throw new ErrorApi('VALIDACION', motivos.join(' '), campos)
}

export async function prepararSubida(almacen: Almacen, usuarioId: string, entrada: unknown) {
  const { producto_id, tipo } = validar(esquemaSubida, entrada)
  return almacen.firmarSubida(`${usuarioId}/${producto_id}/${crypto.randomUUID()}.${extensiones[tipo]}`)
}

/** Idempotente por el id que manda el cliente. */
export async function crearProducto(almacen: Almacen, usuarioId: string, entrada: unknown) {
  const datos = validar(esquemaProductoNuevo, entrada)
  const previo = await almacen.buscar(usuarioId, datos.id)
  if (previo) {
    if (previo.borrado_en) throw yaBorrado()
    return publico(previo)
  }
  await comprobarFotos(almacen, `${usuarioId}/${datos.id}/`, datos.fotos)
  const creado = await almacen.crear(usuarioId, datos)
  if (creado !== 'id_ocupado') return publico(creado)
  // Otra petición igual llegó primero, o el id es de otra cuenta.
  const otro = await almacen.buscar(usuarioId, datos.id)
  if (!otro) throw noExiste()
  return publico(otro)
}

export async function actualizarProducto(almacen: Almacen, usuarioId: string, ruta: string, entrada: unknown) {
  const productoId = idDeRuta(ruta)
  const cambios: DatosProducto = validar(esquemaProducto, entrada)
  const previo = await almacen.buscar(usuarioId, productoId)
  if (!previo) throw noExiste()
  if (previo.borrado_en) throw yaBorrado()
  // Las que ya estaban guardadas se comprobaron al entrar.
  await comprobarFotos(
    almacen,
    `${usuarioId}/${productoId}/`,
    cambios.fotos,
    (foto) => !previo.fotos.includes(foto)
  )
  const actualizado = await almacen.actualizar(usuarioId, productoId, cambios)
  if (!actualizado) throw yaBorrado()
  return publico(actualizado)
}

export async function borrarProducto(almacen: Almacen, usuarioId: string, ruta: string) {
  const resultado = await almacen.borrar(usuarioId, idDeRuta(ruta))
  if (resultado === 'no_encontrado') throw noExiste()
  if (resultado === 'anuncios_en_marcha') {
    throw new ErrorApi('CONFLICTO', 'Este producto tiene anuncios en marcha. Bórralo cuando terminen.')
  }
}

// Contador en memoria por instancia (api.md): el freno real del gasto está en la base.
const usos = new Map<string, { desde: number; cuantos: number }>()

export function contarUso(clave: string, porMinuto: number, ahora = Date.now()) {
  const uso = usos.get(clave)
  if (!uso || ahora - uso.desde >= 60_000) {
    usos.set(clave, { desde: ahora, cuantos: 1 })
    return
  }
  if (++uso.cuantos > porMinuto) throw new ErrorApi('LIMITE', 'Vas muy rápido. Espera un minuto.')
}
