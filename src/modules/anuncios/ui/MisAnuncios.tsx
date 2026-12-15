// EXPERIENCE.md › 8. Mis anuncios y papelera, y lo que comparten las pantallas de un anuncio. Lee con
// RLS; continuar y la papelera van por la API (masterplan/api.md).
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { formatearUSD } from '../../../shared/formato'
import { base, pedirApi } from '../../../shared/supabase'
import {
  Aviso,
  Boton,
  EnlaceBoton,
  Estudio,
  Etiqueta,
  Renglones,
  Vacio,
  VistaPrevia,
  type Estado
} from '../../../shared/ui'

export const DIAS_GUARDADOS = 30
export const EN_MARCHA = ['en_fila', 'generando', 'montando']

export const ETIQUETAS: Record<string, Estado> = {
  borrador: 'Borrador',
  guion: 'Guion',
  por_aprobar: 'Falta tu sí',
  en_fila: 'En fila',
  generando: 'Generando',
  montando: 'Montando',
  listo: 'Listo',
  rechazado: 'Rechazado',
  vencido: 'Vencido',
  error: 'No se pudo'
}

const ESTILOS: Record<string, string> = {
  ugc: 'UGC',
  realista_narrador: 'Realista con narrador',
  esqueleto: 'Esqueleto'
}

const dia = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'long' })
export const fecha = (iso: string | number) => dia.format(new Date(iso))
export const sumarDias = (iso: string, dias: number) => Date.parse(iso) + dias * 86_400_000

type Fallido = {
  error_mensaje: string | null
  escenas: number
  gastos: { error_codigo: string | null }[]
}

/** El {mensaje claro} de EXPERIENCE.md, según lo que quedó anotado. */
export function causa({ error_mensaje, escenas, gastos }: Fallido): string {
  if (!escenas) return 'No pudimos escribir el guion'
  if (error_mensaje?.startsWith('No pudimos montar')) return 'No pudimos unir las piezas'
  if (!error_mensaje?.startsWith('No se pudo generar')) return 'Algo falló de nuestro lado'
  return gastos.some((g) => g.error_codigo === 'contenido')
    ? 'El sistema no aceptó una imagen o un texto. Cambia la foto o la escena'
    : 'El sistema que crea las piezas no respondió'
}

export const fraseDeError = (anuncio: Fallido, gastado: number) =>
  `No pudimos terminar este video. ${causa(anuncio)}. Se gastaron ${formatearUSD(gastado)}.`

/** «Continuar»: el servidor decide si monta, pide un «sí» o vuelve al guion. */
export function useContinuar() {
  const navegar = useNavigate()
  const consultas = useQueryClient()
  const [continuando, setContinuando] = useState('')
  const [fallo, setFallo] = useState('')
  const enviado = useRef(false)

  async function continuar(id: string) {
    if (enviado.current) return
    enviado.current = true
    setContinuando(id)
    setFallo('')
    try {
      const { estado } = await pedirApi<{ estado: string }>(`/anuncios/${id}/continuar`, { metodo: 'POST' })
      consultas.removeQueries({ queryKey: ['costo', id] })
      await consultas.invalidateQueries({ queryKey: ['anuncios'] })
      const paso = estado === 'por_aprobar' ? 'costo' : estado === 'borrador' ? 'guion' : 'avance'
      navegar(`/anuncios/${id}/${paso}`)
    } catch {
      setFallo('No pudimos continuar. No se cobró nada. Vuelve a intentar.')
    }
    enviado.current = false
    setContinuando('')
  }

  return { continuar, continuando, fallo }
}

/** Enlaces de una hora a imágenes propias; se piden una vez por conjunto de rutas. */
export function useImagenes(bucket: 'clips' | 'fotos', rutas: (string | null | undefined)[]) {
  const pedidas = [...new Set(rutas.filter((r): r is string => Boolean(r)))].sort()
  const { data } = useQuery({
    queryKey: ['imagenes', bucket, ...pedidas],
    enabled: pedidas.length > 0,
    staleTime: 30 * 60_000,
    placeholderData: (previo) => previo,
    queryFn: async () => {
      const { data, error } = await base().storage.from(bucket).createSignedUrls(pedidas, 3600)
      if (error) throw error
      return Object.fromEntries(data.flatMap((e) => (e.path && e.signedUrl ? [[e.path, e.signedUrl]] : [])))
    }
  })
  return (ruta: string | null | undefined): string | undefined => (ruta ? data?.[ruta] : undefined)
}

/** Todo lo que Avance y Detalle muestran de un anuncio; null si no existe o no es de la cuenta. */
export async function leerAnuncio(id: string) {
  const anuncio = await base()
    .from('anuncio')
    .select(
      'estado, producto_id, progreso, ruta_musica, error_mensaje, costo_aprobado_microusd, costo_real_microusd, borrado_en, purgado_en'
    )
    .eq('id', id)
    .is('purgado_en', null)
    .maybeSingle()
  // 22P02: lo que venía en la dirección no es un identificador.
  if (anuncio.error && anuncio.error.code !== '22P02') throw anuncio.error
  if (!anuncio.data) return null
  const [escenas, gastos, producto, aprobacion, version] = await Promise.all([
    base()
      .from('escena')
      .select('id, orden, texto_voz, efecto_sonido, estado, ruta_imagen, ruta_clip, ruta_audio, ruta_efecto')
      .eq('anuncio_id', id)
      .order('orden'),
    base().from('gasto').select('concepto, escena_id, estado, error_codigo').eq('anuncio_id', id).order('creado_en'),
    base().from('producto').select('nombre, fotos').eq('id', anuncio.data.producto_id).maybeSingle(),
    base().from('aprobacion').select('expira_en').eq('anuncio_id', id).eq('decision', 'pendiente').maybeSingle(),
    base()
      .from('version')
      .select('id, numero, ruta_mp4, duracion_s, creado_en, archivo_borrado_en')
      .eq('anuncio_id', id)
      .order('numero', { ascending: false })
      .limit(1)
      .maybeSingle()
  ])
  const error = escenas.error ?? gastos.error ?? producto.error ?? aprobacion.error ?? version.error
  if (error) throw error
  return {
    ...anuncio.data,
    escenas: escenas.data!,
    gastos: gastos.data!,
    nombre: producto.data?.nombre ?? 'tu producto',
    foto: producto.data?.fotos[0],
    expira_en: aprobacion.data?.expira_en,
    version: version.data
  }
}

export type AnuncioLeido = NonNullable<Awaited<ReturnType<typeof leerAnuncio>>>

export const NoEncontrado = () => (
  <Aviso
    tono="info"
    titulo="No encontramos este anuncio."
    accion={<EnlaceBoton a="/anuncios">Ir a mis anuncios</EnlaceBoton>}
  >
    Puede que se haya borrado.
  </Aviso>
)

// ---------- La lista ----------

const PAGINA = 50

async function leerLista(papelera: boolean, hasta: number) {
  const consulta = base()
    .from('anuncio')
    .select(
      'id, estado, estilo, progreso, producto_id, creado_en, borrado_en, error_mensaje, costo_real_microusd, producto(nombre, fotos), escena(orden, ruta_imagen), gasto(error_codigo), aprobacion(decision, expira_en)'
    )
    .is('purgado_en', null)
    .order('creado_en', { ascending: false })
    .order('orden', { referencedTable: 'escena' })
    .range(0, hasta - 1)
  const limite = new Date(Date.now() - DIAS_GUARDADOS * 86_400_000).toISOString()
  const { data, error, status } = await (papelera
    ? consulta.gt('borrado_en', limite)
    : consulta.is('borrado_en', null))
  if (error) throw Object.assign(new Error(error.message), { status })
  return data
}

type Fila = Awaited<ReturnType<typeof leerLista>>[number]

// Primero lo que espera a la persona, luego lo que está en marcha, luego el resto por fecha.
const orden = ({ estado }: Fila) => (estado === 'por_aprobar' ? 0 : EN_MARCHA.includes(estado) ? 1 : 2)

function frase(fila: Fila): string {
  const expira = fila.aprobacion.find((a) => a.decision === 'pendiente')?.expira_en
  const textos: Record<string, string> = {
    borrador: 'Falta escribir el guion.',
    guion: 'Revisa el guion y mira el costo.',
    por_aprobar: `No se genera nada hasta que respondas.${expira ? ` Tienes hasta el ${fecha(expira)}.` : ''}`,
    en_fila: 'Empieza cuando termine otro de tus videos.',
    generando: `Estamos creando imágenes, clips y sonido. ${fila.progreso} %`,
    montando: `Estamos uniendo todo y poniendo subtítulos. ${fila.progreso} %`,
    listo: 'Tu video está listo.',
    rechazado: 'Dijiste que no. No se generó nada más.',
    vencido: 'Pasaron 8 días sin respuesta. No se generó nada más.'
  }
  return (
    textos[fila.estado] ??
    fraseDeError(
      { error_mensaje: fila.error_mensaje, escenas: fila.escena.length, gastos: fila.gasto },
      fila.costo_real_microusd
    )
  )
}

const DESTINOS: Record<string, [texto: string, paso: string]> = {
  borrador: ['Seguir', '/guion'],
  guion: ['Revisar guion', '/guion'],
  por_aprobar: ['Ver el costo', '/costo'],
  en_fila: ['Ver avance', '/avance'],
  generando: ['Ver avance', '/avance'],
  montando: ['Ver avance', '/avance'],
  listo: ['Descargar video', '']
}

export default function MisAnuncios() {
  const [parametros] = useSearchParams()
  const papelera = parametros.get('ver') === 'papelera'
  const [hasta, setHasta] = useState(PAGINA)
  const lista = useQuery({
    queryKey: ['anuncios', 'lista', papelera, hasta],
    queryFn: () => leerLista(papelera, hasta),
    placeholderData: (previo, consulta) => (consulta?.queryKey[2] === papelera ? previo : undefined),
    refetchInterval: ({ state: { data } }) => (data?.some((f) => EN_MARCHA.includes(f.estado)) ? 5000 : false),
    retry: 1
  })
  const { continuar, continuando, fallo } = useContinuar()
  const [restaurando, setRestaurando] = useState('')
  const [aviso, setAviso] = useState<{ texto: string; error?: boolean }>()
  const filas = [...(lista.data ?? [])].sort((a, b) => orden(a) - orden(b))

  const escenaDe = (fila: Fila) => fila.escena.find((e) => e.ruta_imagen)?.ruta_imagen
  const deEscena = useImagenes('clips', filas.map(escenaDe))
  const deProducto = useImagenes(
    'fotos',
    filas.map((f) => f.producto?.fotos[0])
  )
  const miniatura = (fila: Fila) => deEscena(escenaDe(fila)) ?? deProducto(fila.producto?.fotos[0])

  async function restaurar(id: string) {
    setRestaurando(id)
    setAviso(undefined)
    try {
      await pedirApi(`/anuncios/${id}/restaurar`, { metodo: 'POST' })
      await lista.refetch()
      setAviso({ texto: 'Anuncio recuperado.' })
    } catch {
      setAviso({ texto: 'No pudimos recuperarlo. Vuelve a intentar.', error: true })
    }
    setRestaurando('')
  }

  const acciones = (fila: Fila): ReactNode => {
    if (papelera) {
      return (
        <Boton cargando={restaurando === fila.id ? 'Recuperando…' : undefined} onClick={() => void restaurar(fila.id)}>
          Recuperar
        </Boton>
      )
    }
    const otro = <EnlaceBoton a={`/productos/${fila.producto_id}/estilo`}>Crear otro anuncio</EnlaceBoton>
    if (fila.estado === 'error') {
      return (
        <>
          <Boton cargando={continuando === fila.id ? 'Continuando…' : undefined} onClick={() => void continuar(fila.id)}>
            Continuar
          </Boton>
          {otro}
        </>
      )
    }
    const destino = DESTINOS[fila.estado]
    return destino ? <EnlaceBoton a={`/anuncios/${fila.id}${destino[1]}`}>{destino[0]}</EnlaceBoton> : otro
  }

  const pestana = (activa: boolean) =>
    `flex min-h-11 items-center border-b-2 px-3 ${activa ? 'border-acento font-semibold' : 'border-transparent'}`
  const sinPermiso = [401, 403].includes((lista.error as { status?: number } | null)?.status ?? 0)
  const primero = filas[0]

  return (
    <Estudio
      titulo={papelera ? 'Papelera' : 'Mis anuncios'}
      vista={
        primero && (
          <VistaPrevia
            imagen={miniatura(primero)}
            alt={`Vista previa de ${primero.producto?.nombre ?? 'tu anuncio'}`}
            pie={primero.producto?.nombre}
          />
        )
      }
      accion={
        !papelera &&
        filas.length > 0 && (
          <EnlaceBoton a="/productos" variante="primario">
            Crear anuncio
          </EnlaceBoton>
        )
      }
    >
      <nav aria-label="Vista" className="flex gap-2 border-b border-borde">
        <Link to="/anuncios" aria-current={papelera ? undefined : 'page'} className={pestana(!papelera)}>
          Mis anuncios
        </Link>
        <Link to="/anuncios?ver=papelera" aria-current={papelera ? 'page' : undefined} className={pestana(papelera)}>
          Papelera
        </Link>
      </nav>
      {fallo && (
        <Aviso tono="error" titulo="No se pudo continuar">
          {fallo}
        </Aviso>
      )}
      {aviso && (
        <p
          role={aviso.error ? 'alert' : 'status'}
          className={`rounded-lg p-4 font-semibold ${aviso.error ? 'bg-error-fondo' : 'bg-exito-fondo'}`}
        >
          {aviso.texto}
        </p>
      )}
      {lista.isPending ? (
        <Renglones texto="Cargando tus anuncios…" alReintentar={() => void lista.refetch()} />
      ) : sinPermiso ? (
        <Aviso tono="aviso" titulo="Entra para ver tus anuncios." accion={<EnlaceBoton a="/entrar">Entrar</EnlaceBoton>}>
          Tu sesión se cerró.
        </Aviso>
      ) : lista.isError && !lista.data ? (
        <Aviso
          tono="error"
          titulo="No pudimos cargar tus anuncios."
          accion={<Boton onClick={() => void lista.refetch()}>Volver a intentar</Boton>}
        >
          Vuelve a intentar.
        </Aviso>
      ) : filas.length === 0 ? (
        papelera ? (
          <Vacio
            titulo="La papelera está vacía."
            frase="Lo que borres se guarda aquí 30 días."
            accion={<EnlaceBoton a="/anuncios">Volver a mis anuncios</EnlaceBoton>}
          />
        ) : (
          <Vacio
            titulo="Aún no tienes anuncios."
            frase="Elige un producto y haz el primero."
            accion={
              <EnlaceBoton a="/productos" variante="primario">
                Crear anuncio
              </EnlaceBoton>
            }
          />
        )
      ) : (
        <>
          <ul>
            {filas.map((fila) => {
              const nombre = fila.producto?.nombre ?? 'Producto'
              const imagen = miniatura(fila)
              return (
                <li key={fila.id} className="flex gap-4 border-b border-borde py-3">
                  {/* El título de al lado ya lleva al detalle: la imagen no se repite para el teclado. */}
                  <Link
                    to={`/anuncios/${fila.id}`}
                    tabIndex={-1}
                    aria-hidden="true"
                    className="aspect-9/16 w-20 shrink-0 self-start overflow-hidden rounded-sm bg-superficie2"
                  >
                    {imagen && (
                      <img
                        src={imagen}
                        alt=""
                        width={80}
                        height={142}
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    )}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
                    <div>
                      <h2 className="break-words">
                        <Link to={`/anuncios/${fila.id}`} className="hover:underline">
                          {nombre}
                        </Link>
                      </h2>
                      <p className="text-sm text-texto-suave">
                        {ESTILOS[fila.estilo]} · {fecha(fila.creado_en)}
                      </p>
                    </div>
                    <Etiqueta estado={ETIQUETAS[fila.estado]!} />
                    <p className="text-sm">
                      {papelera
                        ? `Se borra el ${fecha(sumarDias(fila.borrado_en!, DIAS_GUARDADOS))}.`
                        : frase(fila)}
                    </p>
                    <div className="flex flex-wrap gap-2">{acciones(fila)}</div>
                  </div>
                </li>
              )
            })}
          </ul>
          {filas.length === hasta && (
            <Boton onClick={() => setHasta(hasta + PAGINA)} cargando={lista.isFetching ? 'Cargando' : undefined}>
              Ver más
            </Boton>
          )}
        </>
      )}
    </Estudio>
  )
}
