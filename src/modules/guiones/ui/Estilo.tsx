// EXPERIENCE.md › 4. Estilo. Tarjetas con vista previa 9:16 dibujada (aún no hay videos de ejemplo).
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { base, pedirApi } from '../../../shared/supabase'
import { Aviso, Boton, EnlaceBoton, Estudio, Icono, Renglones, VistaPrevia } from '../../../shared/ui'

// Espejo de ESTILOS_CON_GUIA del servidor: solo UGC tiene guía; los demás salen «pronto».
const ESTILOS = [
  {
    valor: 'ugc',
    titulo: 'UGC',
    detalle: 'Una persona habla a cámara y recomienda tu producto.',
    pronto: false,
    dibujo: 'M24 18a9 9 0 1 0 0.1 0M9 58c1-13 7-20 15-20s14 7 15 20M33 36h8v12h-8z'
  },
  {
    valor: 'realista_narrador',
    titulo: 'Realista con narrador',
    detalle: 'Escenas que parecen grabadas con celular y una voz cercana que cuenta un cambio.',
    pronto: true,
    dibujo: 'M10 50 20 34l8 10 5-6 7 12M32 20a4 4 0 1 0 0.1 0M8 62h14M12 68h24'
  },
  {
    valor: 'esqueleto',
    titulo: 'Esqueleto',
    detalle: 'Un esqueleto 3D muestra qué le pasa al cuerpo. El formato viral.',
    pronto: true,
    dibujo:
      'M24 12a9 9 0 1 0 0.1 0M21 20h.1M27 20h.1M24 30v26M15 36h18M16 43h16M18 50h12M24 56l-8 12M24 56l8 12'
  }
]

function Muestra({ dibujo }: { dibujo: string }) {
  return (
    <span className="grid aspect-9/16 w-20 shrink-0 place-items-center self-start overflow-hidden rounded-sm bg-superficie2 sm:w-full">
      <svg
        viewBox="0 0 48 84"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-full"
      >
        <path d={dibujo} />
        {/* Los subtítulos que llevará el video. */}
        <path d="M11 74h26M16 79h16" className="stroke-acento" strokeWidth="2.5" />
      </svg>
    </span>
  )
}

async function leer(id: string) {
  const { data, error } = await base()
    .from('producto')
    .select('nombre, fotos')
    .eq('id', id)
    .is('borrado_en', null)
    .maybeSingle()
  // 22P02: el identificador de la dirección ni siquiera tiene forma de identificador.
  if (error && error.code !== '22P02') throw error
  if (!data) return null
  const enlace = await base().storage.from('fotos').createSignedUrl(data.fotos[0]!, 3600)
  return { nombre: data.nombre, foto: enlace.data?.signedUrl }
}

export default function Estilo({ id }: { id: string }) {
  const navegar = useNavigate()
  const producto = useQuery({ queryKey: ['estilo', id], queryFn: () => leer(id), retry: 1 })
  // El mismo identificador en cada intento: reintentar no crea dos anuncios.
  const [anuncioId] = useState(() => crypto.randomUUID())
  const [elegido, setElegido] = useState('')
  const [creando, setCreando] = useState(false)
  const [fallo, setFallo] = useState(false)

  async function continuar() {
    setCreando(true)
    setFallo(false)
    try {
      await pedirApi('/anuncios', { metodo: 'POST', cuerpo: { id: anuncioId, producto_id: id, estilo: elegido } })
      navegar(`/anuncios/${anuncioId}/guion`, { state: { aviso: 'Anuncio creado.' } })
    } catch {
      setFallo(true)
      setCreando(false)
    }
  }

  const datos = producto.data
  const estilo = ESTILOS.find((e) => e.valor === elegido)

  return (
    <Estudio
      titulo="Estilo"
      paso="estilo"
      atras="/productos"
      vista={
        datos && (
          <VistaPrevia
            imagen={datos.foto}
            alt={`Foto 1 de ${datos.nombre}`}
            pie={
              <>
                <strong className="block text-texto">{datos.nombre}</strong>
                {estilo ? `Estilo ${estilo.titulo}` : 'Sin estilo todavía'}
              </>
            }
          />
        )
      }
      accion={
        datos && (
          <Boton
            variante="primario"
            disabled={!elegido}
            motivo="Elige un estilo para continuar."
            cargando={creando ? 'Creando tu anuncio…' : undefined}
            onClick={() => void continuar()}
          >
            Continuar
          </Boton>
        )
      }
    >
      {producto.isPending ? (
        <Renglones texto="Cargando los estilos…" alReintentar={() => void producto.refetch()} />
      ) : producto.isError ? (
        <Aviso
          tono="error"
          titulo="No pudimos cargar los estilos."
          accion={<Boton onClick={() => void producto.refetch()}>Volver a intentar</Boton>}
        >
          Revisa tu internet y vuelve a intentar.
        </Aviso>
      ) : !datos ? (
        <Aviso
          tono="info"
          titulo="No encontramos este producto."
          accion={<EnlaceBoton a="/productos">Ir a mis productos</EnlaceBoton>}
        >
          Puede que se haya borrado.
        </Aviso>
      ) : (
        <>
          {fallo && (
            <Aviso
              tono="error"
              titulo="No pudimos crear el anuncio."
              accion={<Boton onClick={() => void continuar()}>Volver a intentar</Boton>}
            >
              No se cobró nada. Vuelve a intentar.
            </Aviso>
          )}
          <fieldset disabled={creando} className="min-w-0">
            <legend className="mb-3 break-words">¿Cómo quieres que se vea el video de {datos.nombre}?</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {ESTILOS.map((e) => (
                <label
                  key={e.valor}
                  className={`flex gap-3 rounded-lg border-2 p-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-foco sm:flex-col ${
                    elegido === e.valor ? 'border-acento' : 'border-borde-control'
                  } ${e.pronto ? 'text-texto-suave' : 'cursor-pointer hover:bg-superficie'}`}
                >
                  <input
                    type="radio"
                    name="estilo"
                    className="sr-only"
                    aria-label={e.titulo}
                    checked={elegido === e.valor}
                    disabled={e.pronto}
                    onChange={() => setElegido(e.valor)}
                  />
                  <Muestra dibujo={e.dibujo} />
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="font-semibold">{e.titulo}</span>
                    <span className="text-sm text-texto-suave">{e.detalle}</span>
                    {elegido === e.valor && (
                      <span className="flex items-center gap-1 text-sm font-semibold text-acento-texto">
                        <Icono nombre="listo" />
                        Elegido
                      </span>
                    )}
                    {e.pronto && <span className="text-sm font-semibold">Disponible pronto</span>}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <p className="text-sm text-texto-suave">Todos duran cerca de 1 minuto, con subtítulos y música.</p>
        </>
      )}
    </Estudio>
  )
}
