// GUI-001, 002, 006, 009 y 010: crear el anuncio, escribir su guion y editar las escenas.
import { z } from 'zod'
import { escribirGuion, ErrorGuion } from '../../../ia/guion'
import { MODELOS, type ModeloGuion } from '../../../ia/modelos'
import { ErrorApi } from '../../../shared/errores'
import { cotizarAnuncio, maximoGuionMicrousd } from '../../aprobaciones/index'
import { pagar, SinCobro } from '../../aprobaciones/index.server'
import type { Almacen, EscenaNueva } from '../datos/anuncios'

/** Los demás estilos salen «Pronto» hasta tener su guía en src/ia/guias/. */
export const ESTILOS_CON_GUIA: readonly string[] = ['ugc']
const ESTILOS = ['ugc', 'realista_narrador', 'esqueleto'] as const

// Los mismos límites que valida src/ia/guion.ts en lo que responde el modelo.
const MAX_POR_ESCENA = 150
const MIN_TOTAL = 700
const MAX_TOTAL = 1050

// Lo máximo que dura una función (api.md): pasado eso, una llamada «enviada» ya no está viva.
const LLAMADA_VIVA_MS = 300_000

// guid y no uuid: la base acepta cualquier 8-4-4-4-12, y guarda en minúsculas.
const id = z.guid('El identificador no es válido.').transform((texto) => texto.toLowerCase())
const modelo = z.enum(Object.keys(MODELOS) as [ModeloGuion, ...ModeloGuion[]], 'Elige una IA de la lista.')

const esquemaAnuncio = z.object({
  id,
  producto_id: id,
  estilo: z.enum(ESTILOS, 'Ese estilo no existe.')
})
const esquemaCotizacion = z.object({ modelo })
const esquemaPedido = z.object({
  modelo,
  maximo_mostrado_microusd: z.number('Falta el máximo que viste.').int().positive()
})
const esquemaEscena = z.object({
  texto_voz: z.string('Falta el texto.').trim().min(1, 'La escena no puede quedar sin texto.')
})

function validar<T extends z.ZodType>(esquema: T, entrada: unknown): z.output<T> {
  const resultado = esquema.safeParse(entrada ?? {})
  if (resultado.success) return resultado.data
  const campos: Record<string, string> = {}
  for (const { path, message } of resultado.error.issues) campos[path.join('.')] ??= message
  throw new ErrorApi('VALIDACION', [...new Set(Object.values(campos))].join(' '), campos)
}

const conflicto = (mensaje: string) => new ErrorApi('CONFLICTO', mensaje)
const noExiste = () => new ErrorApi('NO_ENCONTRADO', 'Ese anuncio no existe.')
const escribiendose = () => conflicto('El guion ya se está escribiendo. Espera un momento.')
const estiloPronto = () =>
  new ErrorApi('VALIDACION', 'Ese estilo llega pronto. Por ahora elige UGC.', {
    estilo: 'Ese estilo llega pronto.'
  })

// Lo que las funciones de la base responden cuando no dejan avanzar.
function rechazo(resultado: string): ErrorApi {
  if (resultado === 'tope_diario') return new ErrorApi('TOPE', 'Se llegó al tope de gasto de hoy.')
  if (resultado === 'tope_mensual') return new ErrorApi('TOPE', 'Se llegó al tope de gasto del mes.')
  if (resultado === 'tope_sin_configurar') return new ErrorApi('TOPE', 'Falta configurar el tope de gasto.')
  if (resultado === 'no_encontrado') return noExiste()
  if (resultado === 'producto_borrado') return conflicto('El producto de este anuncio se borró.')
  return conflicto('Este anuncio ya no admite ese cambio.')
}

async function anuncioDe(almacen: Almacen, usuarioId: string, ruta: string) {
  const valido = id.safeParse(ruta)
  const anuncio = valido.success ? await almacen.anuncio(usuarioId, valido.data) : null
  if (!anuncio) throw noExiste()
  return anuncio
}

type Anuncio = Awaited<ReturnType<typeof anuncioDe>>

const publico = (anuncio: Anuncio) => {
  const { borrado_en, ...resto } = anuncio
  void borrado_en
  return resto
}

/** Idempotente por el id que manda el cliente. */
export async function crearAnuncio(almacen: Almacen, usuarioId: string, entrada: unknown) {
  const datos = validar(esquemaAnuncio, entrada)
  if (!ESTILOS_CON_GUIA.includes(datos.estilo)) throw estiloPronto()
  const previo = await almacen.anuncio(usuarioId, datos.id)
  if (previo) return publico(previo)
  const producto = await almacen.producto(usuarioId, datos.producto_id)
  if (!producto) throw new ErrorApi('NO_ENCONTRADO', 'Ese producto no existe.')
  if (producto.borrado_en) throw conflicto('Ese producto ya se borró.')
  const creado = await almacen.crear(usuarioId, datos)
  if (creado !== 'id_ocupado') return publico(creado)
  // Otra petición igual llegó primero, o el id es de otra cuenta.
  return publico(await anuncioDe(almacen, usuarioId, datos.id))
}

export async function cotizarGuion(almacen: Almacen, usuarioId: string, ruta: string, entrada: unknown) {
  const pedido = validar(esquemaCotizacion, entrada)
  await anuncioDe(almacen, usuarioId, ruta)
  return { maximo_microusd: maximoGuionMicrousd(pedido.modelo) }
}

/** Cotiza el anuncio con las escenas guardadas y deja pendiente el «sí» de generación. */
async function recotizar(almacen: Almacen, usuarioId: string, anuncioId: string) {
  const anuncio = await anuncioDe(almacen, usuarioId, anuncioId)
  const escenas = await almacen.escenas(usuarioId, anuncioId)
  const { desglose, totalMicrousd } = cotizarAnuncio({
    estilo: anuncio.estilo as (typeof ESTILOS)[number],
    escenas,
    guionMicrousd: anuncio.costo_real_microusd
  })
  const { resultado, aprobacion } = await almacen.pedirSiDeGeneracion(usuarioId, anuncioId, totalMicrousd, desglose)
  if (!aprobacion) throw rechazo(resultado)
  return aprobacion
}

export type OpcionesGuion = {
  topes: { diario: number; mensual: number }
  /** Para las pruebas; sin él, src/ia decide entre AI Gateway y el modo prueba. */
  resolverModelo?: NonNullable<Parameters<typeof escribirGuion>[1]>['resolverModelo']
}

export async function escribirGuionDeAnuncio(
  almacen: Almacen,
  usuarioId: string,
  ruta: string,
  entrada: unknown,
  { topes, resolverModelo }: OpcionesGuion
) {
  const pedido = validar(esquemaPedido, entrada)
  const anuncio = await anuncioDe(almacen, usuarioId, ruta)
  if (!ESTILOS_CON_GUIA.includes(anuncio.estilo)) throw estiloPronto()
  const maximo = maximoGuionMicrousd(pedido.modelo)
  if (pedido.maximo_mostrado_microusd !== maximo) {
    throw conflicto('El costo cambió. Revisa el nuevo máximo y confirma otra vez.')
  }
  const producto = await almacen.producto(usuarioId, anuncio.producto_id)
  if (!producto || producto.borrado_en) throw rechazo('producto_borrado')

  // El «sí» queda registrado con su máximo antes de cualquier llamada al modelo.
  const si = await almacen.aprobarGuion(usuarioId, anuncio.id, maximo, topes)
  if (!si.aprobacion) throw rechazo(si.resultado)
  // Una sola llamada paga por «sí».
  const clavePaso = `${anuncio.id}:${anuncio.id}:guion:texto:${si.aprobacion.id}`
  if (si.resultado === 'ok') {
    await almacen.anotarModelo(usuarioId, anuncio.id, pedido.modelo)
  } else {
    // Un segundo toque mientras se escribe no debe dar por perdida la llamada en curso.
    const previo = await almacen.gasto(usuarioId, clavePaso)
    if (previo?.estado === 'enviado' && Date.now() - Date.parse(previo.enviado_en ?? '') < LLAMADA_VIVA_MS) {
      throw escribiendose()
    }
  }

  let fallo: ErrorGuion | undefined
  const pago = await pagar(
    {
      usuarioId,
      anuncioId: anuncio.id,
      proveedor: 'texto',
      concepto: 'guion',
      modelo: MODELOS[pedido.modelo].id,
      clavePaso
    },
    maximo,
    async () => {
      try {
        const { nombre, oferta, precio, moneda, pais } = producto
        const guion = await escribirGuion(
          { modelo: pedido.modelo, producto: { nombre, oferta, precio: `${precio} ${moneda}`, pais } },
          { resolverModelo }
        )
        // Sin costo informado por un modelo que respondió, cuenta el máximo reservado.
        const sinInformar = guion.llamadas.some((l) => l.resultado !== 'fallo' && l.costoMicrousd === null)
        return {
          resultado: {
            modelo_usado: guion.modeloUsado,
            escenas: guion.escenas.map((e) => ({
              prompt: e.prompt_visual,
              texto_voz: e.texto_voz,
              efecto_sonido: e.efecto_sonido
            }))
          },
          montoRealMicrousd: sinInformar ? undefined : guion.costoMicrousd
        }
      } catch (error) {
        if (error instanceof ErrorGuion) {
          fallo = error
          // Ningún modelo respondió: no hubo cobro. Si alguno respondió, queda dudoso.
          if (error.llamadas.every((l) => l.resultado === 'fallo' && l.costoMicrousd === null)) {
            throw new SinCobro('modelo_no_respondio')
          }
        }
        throw error
      }
    }
  )

  if (pago.estado !== 'confirmado') {
    if (fallo) {
      if (fallo.llamadas.filter((l) => l.resultado === 'no_cumple').length >= 2) {
        await almacen.marcarError(usuarioId, anuncio.id, fallo.message)
      }
      // Si ya había un guion, vuelve a quedar por aprobar.
      if ((await almacen.escenas(usuarioId, anuncio.id)).length) await recotizar(almacen, usuarioId, anuncio.id)
      throw conflicto(fallo.message)
    }
    if (pago.estado === 'en_curso') throw escribiendose()
    throw conflicto('No pudimos confirmar el guion anterior. Confirma de nuevo para escribir otro.')
  }

  const { escenas, modelo_usado } = pago.resultado as { escenas: EscenaNueva[]; modelo_usado: string }
  const guardado = await almacen.guardarGuion(usuarioId, anuncio.id, escenas, modelo_usado)
  if (guardado !== 'ok') throw rechazo(guardado)
  const aprobacion = await recotizar(almacen, usuarioId, anuncio.id)
  return {
    anuncio: publico(await anuncioDe(almacen, usuarioId, anuncio.id)),
    escenas: await almacen.escenas(usuarioId, anuncio.id),
    aprobacion
  }
}

export async function editarEscena(
  almacen: Almacen,
  usuarioId: string,
  ruta: string,
  orden: string,
  entrada: unknown
) {
  const anuncio = await anuncioDe(almacen, usuarioId, ruta)
  if (
    anuncio.estado !== 'por_aprobar' ||
    anuncio.borrado_en ||
    (await almacen.haySiDeGeneracion(usuarioId, anuncio.id))
  ) {
    throw conflicto('El guion ya no se puede editar.')
  }
  const { texto_voz } = validar(esquemaEscena, entrada)
  const escenas = await almacen.escenas(usuarioId, anuncio.id)
  const escena = escenas.find((e) => String(e.orden) === orden)
  if (!escena) throw new ErrorApi('NO_ENCONTRADO', 'Esa escena no existe.')

  const noCabe = (mensaje: string) => new ErrorApi('VALIDACION', mensaje, { texto_voz: mensaje })
  if (texto_voz.length > MAX_POR_ESCENA) {
    throw noCabe(`Sobran ${texto_voz.length - MAX_POR_ESCENA} caracteres en esta escena (máximo ${MAX_POR_ESCENA}).`)
  }
  const total = escenas.reduce((suma, e) => suma + e.texto_voz.length, 0) - escena.texto_voz.length + texto_voz.length
  if (total < MIN_TOTAL) throw noCabe(`Al guion le faltan ${MIN_TOTAL - total} caracteres (mínimo ${MIN_TOTAL}).`)
  if (total > MAX_TOTAL) throw noCabe(`Al guion le sobran ${total - MAX_TOTAL} caracteres (máximo ${MAX_TOTAL}).`)

  const editada = await almacen.editarEscena(usuarioId, anuncio.id, escena.orden, texto_voz)
  return { escena: editada, aprobacion: await recotizar(almacen, usuarioId, anuncio.id) }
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
