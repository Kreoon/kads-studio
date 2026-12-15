// EXPERIENCE.md › 9. Detalle del anuncio. Lee con RLS; la descarga, continuar y la papelera van por la
// API (masterplan/api.md).
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useParams } from 'react-router'
import { formatearUSD } from '../../../shared/formato'
import { base, pedirApi } from '../../../shared/supabase'
import { Aviso, Boton, EnlaceBoton, Estudio, Etiqueta, Renglones, Tira, VistaPrevia } from '../../../shared/ui'
import {
  DIAS_GUARDADOS,
  EN_MARCHA,
  ETIQUETAS,
  fecha,
  fraseDeError,
  leerAnuncio,
  NoEncontrado,
  sumarDias,
  useContinuar,
  useImagenes,
  type AnuncioLeido
} from './MisAnuncios'

const vigente = ({ version }: AnuncioLeido) =>
  version?.ruta_mp4 &&
  !version.archivo_borrado_en &&
  Date.now() < sumarDias(version.creado_en, DIAS_GUARDADOS)
    ? version.ruta_mp4
    : undefined

function frase(datos: AnuncioLeido): string {
  const textos: Record<string, string> = {
    borrador: 'Falta escribir el guion.',
    guion: 'Revisa el guion y mira el costo.',
    por_aprobar: `No se genera nada hasta que respondas.${
      datos.expira_en ? ` Tienes hasta el ${fecha(datos.expira_en)}.` : ''
    }`,
    en_fila: 'Empieza cuando termine otro de tus videos.',
    generando: `Estamos creando imágenes, clips y sonido. ${datos.progreso} %`,
    montando: `Estamos uniendo todo y poniendo subtítulos. ${datos.progreso} %`,
    listo: 'Tu video está listo.',
    rechazado: 'Dijiste que no. No se generó nada más.',
    vencido: 'Pasaron 8 días sin respuesta. No se generó nada más.'
  }
  return (
    textos[datos.estado] ??
    fraseDeError(
      { error_mensaje: datos.error_mensaje, escenas: datos.escenas.length, gastos: datos.gastos },
      datos.costo_real_microusd
    )
  )
}

export default function Detalle() {
  const { id = '' } = useParams()
  const detalle = useQuery({
    queryKey: ['anuncios', 'detalle', id],
    queryFn: () => leerAnuncio(id),
    gcTime: 0,
    retry: 1,
    refetchInterval: ({ state: { data } }) => (data && EN_MARCHA.includes(data.estado) ? 5000 : false)
  })
  const datos = detalle.data
  const ruta = datos ? vigente(datos) : undefined
  const video = useQuery({
    queryKey: ['video', ruta],
    enabled: Boolean(ruta),
    staleTime: 30 * 60_000,
    retry: 1,
    queryFn: async () => {
      const { data, error } = await base().storage.from('videos').createSignedUrl(ruta!, 3600)
      if (error) throw error
      return data.signedUrl
    }
  })
  const imagenDe = useImagenes('clips', datos?.escenas.map((e) => e.ruta_imagen) ?? [])
  const fotoDe = useImagenes('fotos', [datos?.foto])
  const { continuar, continuando, fallo } = useContinuar()
  const [ocupado, setOcupado] = useState<'bajando' | 'moviendo' | ''>('')
  const [aviso, setAviso] = useState<{ texto: string; error?: boolean }>()

  async function descargar() {
    setOcupado('bajando')
    setAviso(undefined)
    try {
      const { url } = await pedirApi<{ url: string }>(`/versiones/${datos!.version!.id}/descarga`)
      // El enlace trae la orden de guardar: la página no cambia.
      const enlace = document.createElement('a')
      enlace.href = url
      enlace.download = 'anuncio.mp4'
      enlace.click()
      setAviso({ texto: 'Descarga iniciada. Búscalo en tus descargas o archivos.' })
    } catch {
      setAviso({ texto: 'No se pudo descargar. Toca de nuevo para crear un enlace nuevo.', error: true })
    }
    setOcupado('')
  }

  async function mover(accion: 'papelera' | 'restaurar') {
    setOcupado('moviendo')
    setAviso(undefined)
    try {
      await pedirApi(`/anuncios/${id}/${accion}`, { metodo: 'POST' })
      await detalle.refetch()
      setAviso({ texto: accion === 'papelera' ? 'Movido a la papelera.' : 'Anuncio recuperado.' })
    } catch {
      setAviso({
        texto:
          accion === 'papelera'
            ? 'No pudimos moverlo a la papelera. Vuelve a intentar.'
            : 'No pudimos recuperarlo. Vuelve a intentar.',
        error: true
      })
    }
    setOcupado('')
  }

  const enPapelera = datos?.borrado_en
  const estado = enPapelera ? undefined : datos?.estado
  const imagen = datos?.escenas.map((e) => imagenDe(e.ruta_imagen)).find(Boolean) ?? fotoDe(datos?.foto)

  const accion = () => {
    if (!datos) return undefined
    if (enPapelera) {
      return (
        <Boton
          variante={aviso?.texto === 'Movido a la papelera.' ? 'secundario' : 'primario'}
          cargando={ocupado === 'moviendo' ? 'Recuperando…' : undefined}
          onClick={() => void mover('restaurar')}
        >
          {aviso?.texto === 'Movido a la papelera.' ? 'Deshacer' : 'Recuperar'}
        </Boton>
      )
    }
    const estiloDe = `/productos/${datos.producto_id}/estilo`
    const enlace = (a: string, texto: string) => (
      <EnlaceBoton a={a} variante="primario">
        {texto}
      </EnlaceBoton>
    )
    if (estado === 'listo') {
      return ruta ? (
        <Boton
          variante="primario"
          cargando={ocupado === 'bajando' ? 'Preparando la descarga…' : undefined}
          onClick={() => void descargar()}
        >
          Descargar video
        </Boton>
      ) : (
        enlace(estiloDe, 'Crear otro anuncio')
      )
    }
    if (estado === 'error') {
      return (
        <>
          <Boton
            variante="primario"
            cargando={continuando ? 'Continuando…' : undefined}
            onClick={() => void continuar(id)}
          >
            Continuar
          </Boton>
          <EnlaceBoton a={estiloDe}>Crear otro anuncio</EnlaceBoton>
        </>
      )
    }
    if (estado === 'rechazado' || estado === 'vencido') return enlace(estiloDe, 'Crear otro anuncio')
    if (estado === 'borrador') return enlace(`/anuncios/${id}/guion`, 'Seguir')
    if (estado === 'guion') return enlace(`/anuncios/${id}/guion`, 'Revisar guion')
    if (estado === 'por_aprobar') return enlace(`/anuncios/${id}/costo`, 'Ver el costo')
    return enlace(`/anuncios/${id}/avance`, 'Ver avance')
  }

  return (
    <Estudio
      titulo="Tu anuncio"
      atras="/anuncios"
      vista={
        datos &&
        !ruta && <VistaPrevia imagen={imagen} alt={`Vista previa de ${datos.nombre}`} pie={datos.nombre} />
      }
      accion={accion()}
    >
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
      {detalle.isPending ? (
        <Renglones texto="Cargando tu anuncio…" alReintentar={() => void detalle.refetch()} />
      ) : detalle.isError && !datos ? (
        <Aviso
          tono="error"
          titulo="No pudimos cargar tu anuncio."
          accion={<Boton onClick={() => void detalle.refetch()}>Volver a intentar</Boton>}
        >
          Revisa tu internet y vuelve a intentar.
        </Aviso>
      ) : !datos ? (
        <NoEncontrado />
      ) : (
        <>
          <div className="flex flex-col items-start gap-2">
            <h2 className="break-words">{datos.nombre}</h2>
            <Etiqueta estado={ETIQUETAS[datos.estado]!} />
            <p>
              {enPapelera
                ? `Está en la papelera. Se borra el ${fecha(sumarDias(enPapelera, DIAS_GUARDADOS))}.`
                : frase(datos)}
            </p>
          </div>

          {ruta && !enPapelera && (
            <figure className="flex flex-col gap-2">
              {video.isError ? (
                <Aviso
                  tono="error"
                  titulo="No pudimos abrir el video."
                  accion={<Boton onClick={() => void video.refetch()}>Volver a intentar</Boton>}
                >
                  Vuelve a intentar.
                </Aviso>
              ) : (
                <video
                  src={video.data}
                  poster={imagen}
                  controls
                  playsInline
                  preload="metadata"
                  aria-label={`Video de ${datos.nombre}`}
                  className="mx-auto aspect-9/16 max-h-[70dvh] max-w-full rounded-lg border border-borde bg-superficie2"
                />
              )}
              <figcaption className="text-center text-sm text-texto-suave tabular-nums">
                Versión {datos.version!.numero} · {Math.round(Number(datos.version!.duracion_s))} s · Vertical
                1080×1920. Disponible hasta el {fecha(sumarDias(datos.version!.creado_en, DIAS_GUARDADOS))}.
              </figcaption>
            </figure>
          )}
          {estado === 'listo' && !ruta && (
            <p>Este video ya no está disponible. Guardamos los videos 30 días.</p>
          )}

          <p className="text-sm tabular-nums">
            {['rechazado', 'vencido', 'error'].includes(datos.estado)
              ? `Se gastó ${formatearUSD(datos.costo_real_microusd)}`
              : `Aprobaste ${formatearUSD(datos.costo_aprobado_microusd)} · Se gastó ${formatearUSD(datos.costo_real_microusd)}`}
          </p>

          {estado && !EN_MARCHA.includes(estado) && (
            <div>
              <Boton
                variante="texto"
                cargando={ocupado === 'moviendo' ? 'Moviendo…' : undefined}
                onClick={() => void mover('papelera')}
              >
                Mover a la papelera
              </Boton>
            </div>
          )}

          {datos.escenas.length > 0 && (
            <>
              <h2>El guion</h2>
              <Tira
                escenas={datos.escenas.map((e) => ({
                  numero: e.orden,
                  texto: e.texto_voz,
                  estado: e.estado as 'pendiente' | 'generando' | 'lista' | 'error',
                  imagen: imagenDe(e.ruta_imagen)
                }))}
              />
            </>
          )}
        </>
      )}
    </Estudio>
  )
}
