// EXPERIENCE.md › 7. Avance. Lee con RLS y escucha por Realtime los cambios del anuncio y sus escenas;
// cada vez que (re)conecta vuelve a leer el estado guardado (ANU-001).
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { formatearUSD } from '../../../shared/formato'
import { base } from '../../../shared/supabase'
import { Aviso, Barra, Boton, EnlaceBoton, Estudio, Renglones, Tira, VistaPrevia } from '../../../shared/ui'
import { fraseDeError, leerAnuncio, NoEncontrado, useContinuar, useImagenes, type AnuncioLeido } from './MisAnuncios'

const ESCENA = { pendiente: 'pendiente', generando: 'generando', lista: 'lista', error: 'error' } as const

type Etapa = { nombre: string; lista: boolean; empezada: boolean }

function etapasDe({ escenas, ruta_musica, estado }: AnuncioLeido): Etapa[] {
  const despues = estado === 'montando' || estado === 'listo'
  const contar = (nombre: string, columna: 'ruta_imagen' | 'ruta_clip' | 'ruta_audio'): Etapa => {
    const hechas = despues ? escenas.length : escenas.filter((e) => e[columna]).length
    return {
      nombre: columna === 'ruta_audio' ? nombre : `${nombre} (${hechas} de ${escenas.length})`,
      lista: hechas === escenas.length,
      empezada: estado === 'generando'
    }
  }
  const sonidos = despues || (!!ruta_musica && escenas.every((e) => !e.efecto_sonido?.trim() || e.ruta_efecto))
  return [
    contar('Imágenes', 'ruta_imagen'),
    contar('Clips de video', 'ruta_clip'),
    contar('Voz', 'ruta_audio'),
    { nombre: 'Música y sonidos', lista: sonidos, empezada: estado === 'generando' },
    { nombre: 'Unir todo y poner subtítulos', lista: estado === 'listo', empezada: estado === 'montando' }
  ]
}

const palabra = ({ lista, empezada }: Etapa) => (lista ? 'Lista' : empezada ? 'En marcha' : 'Pendiente')

/** El último intento de alguna pieza falló y el anuncio sigue: se está repitiendo. */
function reintentando({ estado, gastos }: AnuncioLeido) {
  if (estado !== 'generando') return false
  const ultimos = new Map(gastos.map((g) => [`${g.concepto}:${g.escena_id}`, g.estado]))
  return [...ultimos.values()].includes('fallido')
}

export default function Avance() {
  const { id = '' } = useParams()
  const avance = useQuery({
    queryKey: ['anuncios', 'avance', id],
    queryFn: () => leerAnuncio(id),
    gcTime: 0,
    retry: 1
  })
  const [sinConexion, setSinConexion] = useState(false)
  const { continuar, continuando, fallo } = useContinuar()
  const { refetch } = avance

  useEffect(() => {
    // Un cambio en cadena (varias escenas a la vez) se lee una sola vez.
    let espera: ReturnType<typeof setTimeout> | undefined
    const leer = () => {
      clearTimeout(espera)
      espera = setTimeout(() => void refetch(), 150)
    }
    const canal = base()
      .channel(`anuncio:${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'anuncio', filter: `id=eq.${id}` }, leer)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'escena', filter: `anuncio_id=eq.${id}` }, leer)
      // El aviso de que ya se escucha llega después de unirse: desde ahí no se pierde ningún cambio.
      .on('system', {}, (mensaje: { extension?: string; status?: string }) => {
        if (mensaje.extension === 'postgres_changes' && mensaje.status === 'ok') leer()
      })
      .subscribe((estado) => {
        if (estado === 'SUBSCRIBED') {
          setSinConexion(false)
          leer()
        } else if (estado === 'CHANNEL_ERROR' || estado === 'TIMED_OUT') setSinConexion(true)
      })
    window.addEventListener('online', leer)
    return () => {
      clearTimeout(espera)
      window.removeEventListener('online', leer)
      void base().removeChannel(canal)
    }
  }, [id, refetch])

  const datos = avance.data
  const imagenDe = useImagenes('clips', datos?.escenas.map((e) => e.ruta_imagen) ?? [])
  const fotoDe = useImagenes('fotos', [datos?.foto])

  if (datos) {
    if (datos.borrado_en || datos.estado === 'rechazado' || datos.estado === 'vencido')
      return <Navigate to={`/anuncios/${id}`} replace />
    if (datos.estado === 'borrador' || datos.estado === 'guion')
      return <Navigate to={`/anuncios/${id}/guion`} replace />
    if (datos.estado === 'por_aprobar') return <Navigate to={`/anuncios/${id}/costo`} replace />
  }

  const estado = datos?.estado
  const etapas = datos ? etapasDe(datos) : []
  const actual = etapas.find((e) => !e.lista && e.empezada)?.nombre ?? 'Preparando tu video'
  const porcentaje = estado === 'listo' ? 100 : (datos?.progreso ?? 0)
  const enMarcha = estado === 'en_fila' || estado === 'generando' || estado === 'montando'
  const imagen = datos?.escenas.map((e) => imagenDe(e.ruta_imagen)).find(Boolean) ?? fotoDe(datos?.foto)

  return (
    <Estudio
      titulo="Avance"
      paso="video"
      atras="/anuncios"
      vista={datos && <VistaPrevia imagen={imagen} alt={`Vista previa de ${datos.nombre}`} pie={datos.nombre} />}
      accion={
        estado === 'listo' ? (
          <EnlaceBoton a={`/anuncios/${id}`} variante="primario">
            Ver y descargar
          </EnlaceBoton>
        ) : (
          estado === 'error' && (
            <>
              <Boton
                variante="primario"
                cargando={continuando ? 'Continuando…' : undefined}
                onClick={() => void continuar(id)}
              >
                Continuar
              </Boton>
              <EnlaceBoton a={`/anuncios/${id}`}>Ver el detalle</EnlaceBoton>
            </>
          )
        )
      }
    >
      {sinConexion && enMarcha && (
        <Aviso
          tono="aviso"
          titulo="Perdimos la conexión en vivo."
          accion={<Boton onClick={() => void refetch()}>Actualizar</Boton>}
        >
          Tu video sigue haciéndose.
        </Aviso>
      )}
      {fallo && (
        <Aviso tono="error" titulo="No se pudo continuar">
          {fallo}
        </Aviso>
      )}
      {avance.isPending ? (
        <Renglones texto="Buscando cómo va tu video…" alReintentar={() => void refetch()} />
      ) : avance.isError && !datos ? (
        <Aviso
          tono="error"
          titulo="No pudimos ver cómo va."
          accion={<Boton onClick={() => void refetch()}>Actualizar</Boton>}
        >
          Tu video sigue haciéndose. Revisa tu internet.
        </Aviso>
      ) : !datos ? (
        <NoEncontrado />
      ) : (
        <>
          {estado === 'listo' && (
            <p role="status" className="rounded-lg bg-exito-fondo p-4 font-semibold">
              Tu video está listo.
            </p>
          )}
          {estado === 'error' && (
            <Aviso tono="error" titulo="No se pudo">
              {fraseDeError(
                { error_mensaje: datos.error_mensaje, escenas: datos.escenas.length, gastos: datos.gastos },
                datos.costo_real_microusd
              )}
            </Aviso>
          )}
          {estado === 'en_fila' && (
            <Aviso
              tono="info"
              titulo="En fila"
              accion={<EnlaceBoton a="/anuncios">Ver mis anuncios</EnlaceBoton>}
            >
              Tu video está en fila. Ya tienes 10 en marcha; este empieza cuando termine uno.
            </Aviso>
          )}
          {estado === 'generando' && porcentaje === 0 && <p>Ya recibimos tu sí. Estamos por empezar.</p>}
          {reintentando(datos) && <p role="status">Algo falló y lo estamos intentando de nuevo.</p>}

          {estado !== 'error' && (
            <Barra
              porcentaje={porcentaje}
              etapa={estado === 'listo' ? 'Video terminado' : actual}
              estado={estado === 'listo' ? 'completa' : estado === 'en_fila' ? 'pausa' : 'marcha'}
            />
          )}
          {/* Se anuncia al cambiar de etapa y cada 25 %. */}
          <p aria-live="polite" className="sr-only">
            {enMarcha && `${actual.replace(/ \(.*\)$/, '')}, ${Math.floor(porcentaje / 25) * 25} %`}
          </p>
          <ul aria-label="Etapas">
            {etapas.map((etapa) => (
              <li key={etapa.nombre} className="flex justify-between gap-4 border-b border-borde py-2">
                <span>{etapa.nombre}</span>
                <span className={etapa.lista ? 'text-exito' : 'text-texto-suave'}>{palabra(etapa)}</span>
              </li>
            ))}
          </ul>
          {enMarcha && (
            <p className="text-sm text-texto-suave">
              Puede tardar varios minutos. Puedes cerrar esta página: el video sigue y lo encuentras en Mis
              anuncios.
            </p>
          )}
          <p className="text-sm tabular-nums">
            Aprobado: {formatearUSD(datos.costo_aprobado_microusd)} · Gastado:{' '}
            {formatearUSD(datos.costo_real_microusd)}
          </p>

          <h2>Escena por escena</h2>
          <Tira
            escenas={datos.escenas.map((e) => ({
              numero: e.orden,
              texto: e.texto_voz,
              estado: ESCENA[e.estado as keyof typeof ESCENA],
              imagen: imagenDe(e.ruta_imagen)
            }))}
          />
        </>
      )}
    </Estudio>
  )
}
