// Las piezas de un anuncio: por escena voz, imagen, clip y efecto; una sola vez el personaje y la
// música. Cada llamada avanza un paso y deja todo en la base, así que repetirla no repite cobros. Todo
// pago pasa por pagar() y nada se usa sin copiarlo antes a Storage (GEN-009).
import { hablaACamara, MODELOS_PIEZA, PRECIOS, segundosDeClip } from '../../aprobaciones/index'
import { cerrarPago, pagar, SinCobro, type Aceptada, type Paso, type Respuesta } from '../../aprobaciones/index.server'
import { consultar, crearClip, crearImagen, crearMusica, descargar, ErrorProveedor, type TipoTarea } from '../datos/apimart'
import { generarEfecto, generarVoz, type Voz } from '../datos/elevenlabs'
import * as datos from '../datos/piezas'

/** Lo más que la cuenta tiene haciéndose a la vez (GEN-006). Voz y efectos comparten lugar. */
export const MAXIMOS = { imagen: 4, video: 4, voz: 3 } as const

const ESPERA_S = 10
const INTENTOS_COPIA = 3
const PROMPT_MUSICA = 'Música instrumental de fondo para un anuncio vertical, alegre, sin voces.'
const PROMPT_PERSONAJE =
  'Retrato vertical de la persona que protagoniza el anuncio, de frente y mirando a cámara, con luz ' +
  'natural, como grabada en casa con el celular. Así aparece en la primera escena: '

export type Generacion =
  /** Repetir la llamada después de esperar. */
  | { estado: 'generando'; esperar_s: number }
  | { estado: 'listo' }
  | { estado: 'error'; mensaje: string }
  /** El anuncio no está para generar (hay una pendiente, está en papelera o cambió de estado). */
  | { estado: 'detenido'; motivo: string }

type Concepto = 'imagen' | 'video' | 'voz' | 'efecto' | 'musica'
type Estado = Awaited<ReturnType<typeof datos.leer>>
type Pieza = { concepto: Concepto; escena: datos.Escena | null }
type Contexto = Estado & { usuarioId: string; anuncioId: string; personaje: string | null }

/** Lo que dejó el intento de avanzar una pieza. Sin nada que informar, sigue su camino. */
type Aviso = { error: string } | { detenido: string } | void

const rutaDe = (ctx: Contexto, nombre: string) => `${ctx.usuarioId}/${ctx.anuncioId}/${nombre}`

const nombreDe = ({ concepto, escena }: Pieza) =>
  escena ? `la escena ${escena.orden} (${concepto})` : concepto === 'musica' ? 'la música' : 'el personaje'

const conPersonaje = (ctx: Contexto) => hablaACamara(ctx.anuncio.estilo)

const esAudio = (concepto: Concepto) => concepto === 'voz' || concepto === 'efecto'

function piezasDe(ctx: Contexto): Pieza[] {
  const piezas: Pieza[] = []
  if (conPersonaje(ctx)) piezas.push({ concepto: 'imagen', escena: null })
  piezas.push({ concepto: 'musica', escena: null })
  // Las voces primero: de ellas depende el clip.
  for (const escena of ctx.escenas) piezas.push({ concepto: 'voz', escena })
  for (const escena of ctx.escenas) {
    if (escena.efecto_sonido?.trim()) piezas.push({ concepto: 'efecto', escena })
    piezas.push({ concepto: 'imagen', escena }, { concepto: 'video', escena })
  }
  return piezas
}

const COLUMNAS = { imagen: 'ruta_imagen', video: 'ruta_clip', voz: 'ruta_audio', efecto: 'ruta_efecto' } as const

function hecha(ctx: Contexto, { concepto, escena }: Pieza): boolean {
  if (concepto === 'musica') return !!ctx.anuncio.ruta_musica
  return escena ? !!escena[COLUMNAS[concepto]] : !!ctx.personaje
}

/** Las imágenes y los clips usan al personaje de referencia (GEN-011); el clip necesita la voz. */
function lista(ctx: Contexto, { concepto, escena }: Pieza): boolean {
  if (!escena || (concepto !== 'imagen' && concepto !== 'video')) return true
  if (conPersonaje(ctx) && !ctx.personaje) return false
  return concepto === 'imagen' || !!escena.ruta_audio
}

const filasDe = (ctx: Contexto, { concepto, escena }: Pieza) =>
  ctx.gastos.filter((g) => g.concepto === concepto && g.escena_id === (escena?.id ?? null))

function modeloDe(ctx: Contexto, { concepto }: Pieza): string {
  if (concepto !== 'video') return MODELOS_PIEZA[concepto]
  return conPersonaje(ctx) ? MODELOS_PIEZA.videoHablado : MODELOS_PIEZA.video
}

const segundosDe = (escena: datos.Escena) =>
  escena.duracion_s === null
    ? segundosDeClip(escena.texto_voz.length)
    : Math.min(15, Math.max(3, Math.ceil(Number(escena.duracion_s))))

function montoDe(modelo: string, { concepto, escena }: Pieza): number {
  const precio = PRECIOS[modelo]?.microusd
  if (!precio) throw new Error(`No hay precio para el modelo ${modelo}.`)
  if (concepto === 'video') return segundosDe(escena!) * precio
  if (concepto === 'voz') return escena!.texto_voz.length * precio
  return precio
}

// ---------- Copias a Storage ----------

/** Falso si no se pudo subir; subir es gratis y repetible. */
async function copiar(bucket: datos.Bucket, ruta: string, bytes: Uint8Array, tipoMime: string): Promise<boolean> {
  for (let intento = 1; intento <= INTENTOS_COPIA; intento++) {
    try {
      await datos.subir(bucket, ruta, bytes, tipoMime)
      return true
    } catch (error) {
      console.error(`Copia a ${bucket}, intento ${intento}: ${(error as Error).message}`)
    }
  }
  return false
}

const sinCopia = (pieza: Pieza): Aviso => ({ error: `No se pudo guardar ${nombreDe(pieza)}.` })

/** Dónde queda cada archivo de APIMart. */
function destinoDe(ctx: Contexto, { concepto, escena }: Pieza, tipoMime: string) {
  if (concepto === 'musica') {
    const mime = tipoMime === 'audio/wav' ? tipoMime : 'audio/mpeg'
    return { bucket: 'audios' as const, ruta: rutaDe(ctx, `musica.${extension(mime)}`), mime }
  }
  const base = escena ? `escena-${escena.orden}` : 'personaje'
  if (concepto === 'video') return { bucket: 'clips' as const, ruta: rutaDe(ctx, `${base}.mp4`), mime: 'video/mp4' }
  const mime = tipoMime.startsWith('image/') ? tipoMime : 'image/png'
  return { bucket: 'clips' as const, ruta: rutaDe(ctx, `${base}.${mime.slice(6)}`), mime }
}

const extension = (tipoMime: string) => (tipoMime === 'audio/wav' ? 'wav' : 'mp3')

const tipoDe = (concepto: Concepto) => concepto as TipoTarea

/** Trae el resultado de una tarea terminada y lo deja en Storage. */
async function traer(ctx: Contexto, pieza: Pieza, clavePaso: string, url: string): Promise<Aviso> {
  let destino: ReturnType<typeof destinoDe> | undefined
  for (let intento = 1; intento <= INTENTOS_COPIA && !destino; intento++) {
    try {
      const { bytes, tipoMime } = await descargar(url)
      const posible = destinoDe(ctx, pieza, tipoMime)
      await datos.subir(posible.bucket, posible.ruta, bytes, posible.mime)
      destino = posible
    } catch (error) {
      console.error(`Copia de ${nombreDe(pieza)}, intento ${intento}: ${(error as Error).message}`)
    }
  }
  if (!destino) return sinCopia(pieza)

  const { concepto, escena } = pieza
  if (concepto === 'musica') await datos.guardarMusica(ctx.usuarioId, ctx.anuncioId, destino.ruta)
  else if (escena) {
    await datos.guardarEscena(ctx.usuarioId, escena.id, { [COLUMNAS[concepto]]: destino.ruta })
  }
  await datos.cambiarTarea(ctx.usuarioId, clavePaso, { estado: 'terminada', ruta_storage: destino.ruta })
}

/** Una tarea de APIMart que el proveedor ya tiene: se consulta, se cierra su cobro y se copia. */
async function seguir(ctx: Contexto, pieza: Pieza, fila: datos.Gasto): Promise<Aviso> {
  const taskId = fila.id_externo!
  await datos.anotarTarea({
    usuario_id: ctx.usuarioId,
    anuncio_id: ctx.anuncioId,
    escena_id: fila.escena_id,
    task_id: taskId,
    tipo: tipoDe(pieza.concepto),
    modelo: fila.modelo,
    clave_paso: fila.clave_paso
  })

  let tarea: Awaited<ReturnType<typeof consultar>>
  try {
    tarea = await consultar(taskId, tipoDe(pieza.concepto))
  } catch (error) {
    // Consultar es gratis: se vuelve a preguntar en la siguiente vuelta.
    if (error instanceof ErrorProveedor) return
    throw error
  }
  if (tarea.estado === 'en_proceso') return

  if (tarea.estado === 'fallida') {
    if (fila.estado === 'enviado') {
      await cerrarPago(ctx.usuarioId, fila.id, { estado: 'fallido', errorCodigo: tarea.motivo })
    }
    await datos.cambiarTarea(ctx.usuarioId, fila.clave_paso, { estado: 'fallida' })
    return
  }

  if (fila.estado === 'enviado') {
    await cerrarPago(ctx.usuarioId, fila.id, {
      estado: 'confirmado',
      // Sin costo informado (o en cero) cuenta lo reservado: desconocido no es cero.
      montoRealMicrousd: tarea.costoMicrousd || undefined,
      resultado: { task_id: taskId }
    })
  }
  return traer(ctx, pieza, fila.clave_paso, tarea.url)
}

// ---------- Llamadas pagas ----------

/** Lo que consta que no se cobró queda `fallido`; lo incierto, `dudoso` (lo decide pagar). */
async function sinCobrarSiConsta<T>(llamada: () => Promise<T>): Promise<T> {
  try {
    return await llamada()
  } catch (error) {
    if (error instanceof ErrorProveedor && error.tipo !== 'incierto') throw new SinCobro(error.tipo)
    throw error
  }
}

async function pedirAudio(ctx: Contexto, { concepto, escena }: Pieza): Promise<Respuesta> {
  const { orden, texto_voz, efecto_sonido } = escena!
  const audio = await sinCobrarSiConsta(() =>
    concepto === 'voz' ? generarVoz({ texto: texto_voz }) : generarEfecto({ texto: efecto_sonido! })
  )
  const ruta = rutaDe(ctx, `escena-${orden}-${concepto}.${extension(audio.tipoMime)}`)
  const idExterno = audio.requestId ?? undefined
  // Ya se cobró: si no se puede guardar, queda confirmado y sin ruta.
  if (!(await copiar('audios', ruta, audio.audio, audio.tipoMime))) return { resultado: { error: 'copia' }, idExterno }
  if (concepto === 'efecto') return { resultado: { ruta }, idExterno }
  const { duracion_s, alineacion } = audio as Voz
  return { resultado: { ruta, duracion_s, alineacion }, idExterno }
}

/** El audio pagado llega en el resultado guardado; aquí se anota en la escena. */
async function anotarAudio(ctx: Contexto, pieza: Pieza, resultado: unknown): Promise<Aviso> {
  const guardado = resultado as { ruta?: string; duracion_s?: number; alineacion?: Voz['alineacion'] }
  if (!guardado.ruta) return sinCopia(pieza)
  await datos.guardarEscena(
    ctx.usuarioId,
    pieza.escena!.id,
    pieza.concepto === 'efecto'
      ? { ruta_efecto: guardado.ruta }
      : {
          ruta_audio: guardado.ruta,
          // Hacia arriba: el clip nunca queda más corto que la voz.
          duracion_s: Math.ceil(guardado.duracion_s! * 100) / 100,
          alineacion: guardado.alineacion
        }
  )
}

/** Arma el pedido a APIMart con sus enlaces firmados antes de reservar el gasto. */
async function pedirTarea(ctx: Contexto, pieza: Pieza): Promise<() => Promise<Aceptada>> {
  const { concepto, escena } = pieza
  let crear: () => Promise<{ taskId: string }>
  if (concepto === 'musica') {
    const duracion_s = ctx.escenas.reduce((total, e) => total + segundosDe(e), 0)
    crear = () => crearMusica({ prompt: PROMPT_MUSICA, duracion_s })
  } else {
    const fotos = await Promise.all(ctx.fotos.map((foto) => datos.firmar('fotos', foto)))
    const personaje = escena && ctx.personaje ? await datos.firmar('clips', ctx.personaje) : undefined
    if (concepto === 'video') {
      const { prompt, ruta_audio } = escena!
      const vozUrl = conPersonaje(ctx) ? await datos.firmar('audios', ruta_audio!) : undefined
      const duracion_s = segundosDe(escena!)
      crear = () => crearClip({ prompt, fotos, duracion_s, vozUrl, personajeUrl: personaje })
    } else {
      const prompt = escena ? escena.prompt : PROMPT_PERSONAJE + ctx.escenas[0].prompt
      crear = () => crearImagen({ prompt, fotos: personaje ? [personaje, ...fotos] : fotos })
    }
  }
  return async () => ({ idExterno: (await sinCobrarSiConsta(crear)).taskId, enCurso: true })
}

async function pagarPieza(ctx: Contexto, pieza: Pieza, clavePaso: string, modelo: string): Promise<Aviso> {
  const audio = esAudio(pieza.concepto)
  const paso: Paso = {
    usuarioId: ctx.usuarioId,
    anuncioId: ctx.anuncioId,
    escenaId: pieza.escena?.id,
    proveedor: audio ? 'elevenlabs' : 'apimart',
    concepto: pieza.concepto,
    modelo,
    clavePaso
  }
  const llamada = audio ? () => pedirAudio(ctx, pieza) : await pedirTarea(ctx, pieza)
  const pago = await pagar(paso, montoDe(modelo, pieza), llamada)

  if (pago.estado === 'confirmado') return audio ? anotarAudio(ctx, pieza, pago.resultado) : undefined
  if (pago.estado === 'rechazado') return { detenido: pago.motivo }
  if (pago.estado === 'sobrecosto') return { error: `Generar ${nombreDe(pieza)} pasa el costo aprobado.` }
}

// ---------- El avance ----------

/** Cómo pedir lo que falta de una pieza, o por qué no se puede. */
function intentar(ctx: Contexto, pieza: Pieza): (() => Promise<Aviso>) | Aviso {
  const ultima = filasDe(ctx, pieza).at(-1)
  if (!ultima) {
    const modelo = modeloDe(ctx, pieza)
    const clave = `${ctx.anuncioId}:${pieza.escena?.id ?? ctx.anuncioId}:${pieza.concepto}:${modelo}:1`
    return () => pagarPieza(ctx, pieza, clave, modelo)
  }
  if (ultima.estado === 'reservado' || ultima.estado === 'enviado') {
    return () => pagarPieza(ctx, pieza, ultima.clave_paso, ultima.modelo)
  }
  return { error: `No se pudo generar ${nombreDe(pieza)}.` }
}

async function leerContexto(usuarioId: string, anuncioId: string): Promise<Contexto> {
  const estado = await datos.leer(usuarioId, anuncioId)
  // El personaje no tiene columna propia: es la imagen sin escena, ya copiada.
  const personaje =
    estado.gastos
      .filter((g) => g.concepto === 'imagen' && g.escena_id === null)
      .map((g) => estado.tareas.find((t) => t.clave_paso === g.clave_paso)?.ruta_storage)
      .find(Boolean) ?? null
  return { ...estado, usuarioId, anuncioId, personaje }
}

async function marcarEscenas(ctx: Contexto, piezas: Pieza[], conError: Set<string>) {
  await Promise.all(
    ctx.escenas.map((escena) => {
      const completa = piezas.filter((p) => p.escena === escena).every((p) => hecha(ctx, p))
      const estado = conError.has(escena.id) ? 'error' : completa ? 'lista' : 'generando'
      return estado === escena.estado ? undefined : datos.guardarEscena(ctx.usuarioId, escena.id, { estado })
    })
  )
}

/**
 * Avanza la generación de un anuncio en `generando`: recoge lo que ya terminó y pide lo que falta sin
 * pasar los máximos. Se repite, con la espera que diga, mientras responda `generando`.
 */
export async function generar(usuarioId: string, anuncioId: string): Promise<Generacion> {
  const ctx = await leerContexto(usuarioId, anuncioId)
  if (ctx.anuncio.borrado_en) return { estado: 'detenido', motivo: 'en_papelera' }
  if (ctx.anuncio.estado !== 'generando') return { estado: 'detenido', motivo: 'estado_no_admite' }

  const piezas = piezasDe(ctx)
  const faltan = piezas.filter((p) => !hecha(ctx, p))
  if (faltan.length === 0) {
    await marcarEscenas(ctx, piezas, new Set())
    return { estado: 'listo' }
  }

  const avisos: { pieza: Pieza; aviso: Aviso }[] = []
  const anotar = async (pieza: Pieza, tarea: Promise<Aviso>) => {
    avisos.push({ pieza, aviso: await tarea })
  }

  // 1) Lo que el proveedor ya tiene o ya entregó. No cuesta.
  const recoger: Promise<void>[] = []
  const porPedir: Pieza[] = []
  for (const pieza of faltan) {
    const ultima = filasDe(ctx, pieza).at(-1)
    if (esAudio(pieza.concepto) && ultima?.estado === 'confirmado') {
      recoger.push(anotar(pieza, anotarAudio(ctx, pieza, ultima.resultado)))
    } else if (!esAudio(pieza.concepto) && ultima?.id_externo && ['enviado', 'confirmado'].includes(ultima.estado)) {
      recoger.push(anotar(pieza, seguir(ctx, pieza, ultima)))
    } else porPedir.push(pieza)
  }
  await Promise.all(recoger)

  // 2) Lo que falta pedir, hasta llenar los lugares libres de la cuenta.
  const ocupados = await datos.enVuelo(usuarioId)
  const cuantos = (...conceptos: string[]) => ocupados.filter((c) => conceptos.includes(c)).length
  const libres = {
    imagen: MAXIMOS.imagen - cuantos('imagen'),
    video: MAXIMOS.video - cuantos('video'),
    voz: MAXIMOS.voz - cuantos('voz', 'efecto')
  }
  const pedidos: Promise<void>[] = []
  for (const pieza of porPedir) {
    if (!lista(ctx, pieza)) continue
    const accion = intentar(ctx, pieza)
    if (typeof accion !== 'function') {
      avisos.push({ pieza, aviso: accion })
      continue
    }
    const lugar = pieza.concepto === 'musica' ? null : pieza.concepto === 'efecto' ? 'voz' : pieza.concepto
    if (lugar && libres[lugar]-- <= 0) continue
    pedidos.push(anotar(pieza, accion()))
  }
  await Promise.all(pedidos)

  let mensaje: string | undefined
  let motivo: string | undefined
  const conError = new Set<string>()
  for (const { pieza, aviso } of avisos) {
    if (!aviso) continue
    if ('detenido' in aviso) motivo = aviso.detenido
    else {
      mensaje ??= aviso.error
      if (pieza.escena) conError.add(pieza.escena.id)
    }
  }
  await marcarEscenas(ctx, piezas, conError)
  if (mensaje) return { estado: 'error', mensaje }
  if (motivo) return { estado: 'detenido', motivo }
  return { estado: 'generando', esperar_s: ESPERA_S }
}
