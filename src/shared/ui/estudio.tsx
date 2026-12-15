// Armazón del estudio para las pantallas: pasos, título, zona de trabajo, vista previa 9:16 y
// acción principal. La barra lateral la pone la app (src/app/Marco.tsx) alrededor de cada ruta.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Boton } from './boton'

const PASOS = [
  ['producto', 'Producto'],
  ['estilo', 'Estilo'],
  ['guion', 'Guion'],
  ['costo', 'Costo'],
  ['video', 'Video']
] as const

export type Paso = (typeof PASOS)[number][0]

function Pasos({ actual }: { actual: Paso }) {
  const numero = PASOS.findIndex(([clave]) => clave === actual) + 1
  return (
    <nav aria-label="Pasos del anuncio">
      <p className="sr-only">
        Paso {numero} de {PASOS.length}
      </p>
      <ol className="grid grid-cols-5 gap-2">
        {PASOS.map(([clave, nombre], i) => (
          <li
            key={clave}
            aria-current={clave === actual ? 'step' : undefined}
            className={`flex flex-col gap-1 border-t-2 pt-2 text-xs ${
              i < numero ? 'border-acento' : 'border-borde'
            } ${clave === actual ? 'font-semibold' : 'text-texto-suave'}`}
          >
            <span className="tabular-nums">{i + 1}</span>
            {nombre}
          </li>
        ))}
      </ol>
    </nav>
  )
}

/** Título de la pestaña y foco al título al cambiar de pantalla. */
export function useTitulo(titulo: string) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    document.title = `${titulo} · Kads Studio`
    ref.current?.focus()
  }, [titulo])
  return ref
}

export function Estudio({
  titulo,
  paso,
  atras,
  vista,
  accion,
  children
}: {
  titulo: string
  /** Muestra la tira de pasos y «Atrás»; en celular se oculta la barra de abajo. */
  paso?: Paso
  atras?: string
  /** Columna derecha en escritorio; debajo del trabajo en celular. Usa `VistaPrevia`. */
  vista?: ReactNode
  /** Botón principal: queda fijo abajo, al alcance del pulgar en celular. */
  accion?: ReactNode
  children: ReactNode
}) {
  const h1 = useTitulo(titulo)
  return (
    <div className="mx-auto flex w-full max-w-pagina flex-1 flex-col gap-6 px-4 pt-6 lg:px-8 lg:pt-12">
      {paso && <Pasos actual={paso} />}
      <div className="flex flex-col items-start gap-2">
        {atras && (
          <Link to={atras} className="flex min-h-11 items-center text-acento-texto hover:underline">
            Atrás
          </Link>
        )}
        <h1 ref={h1} tabIndex={-1} className="focus:outline-none">
          {titulo}
        </h1>
      </div>
      <div className="flex flex-1 flex-col gap-8 lg:flex-row lg:items-start">
        <div className="flex w-full min-w-0 max-w-formulario flex-1 flex-col gap-4 self-stretch">
          <div className="flex flex-1 flex-col gap-4 pb-6">{children}</div>
          {vista && <div className="pb-6 lg:hidden">{vista}</div>}
          {accion && (
            <div
              className={`sticky z-10 -mx-4 flex flex-wrap gap-3 border-t border-borde bg-fondo px-4 py-3 shadow-baja *:flex-1 lg:bottom-0 lg:mx-0 lg:px-0 lg:shadow-none lg:*:flex-none ${
                paso ? 'bottom-0' : 'bottom-14'
              }`}
            >
              {accion}
            </div>
          )}
        </div>
        {vista && <div className="sticky top-6 hidden w-72 shrink-0 lg:block">{vista}</div>}
      </div>
    </div>
  )
}

/** Cuadro 9:16 del anuncio. El texto va debajo, nunca encima de la imagen. */
export function VistaPrevia({ imagen, alt = '', pie }: { imagen?: string; alt?: string; pie?: ReactNode }) {
  return (
    <aside aria-label="Vista previa">
      <figure className="mx-auto flex w-full max-w-60 flex-col gap-2">
        <div className="grid aspect-9/16 w-full place-items-center overflow-hidden rounded-lg border border-borde bg-superficie2">
          {imagen ? (
            <img src={imagen} alt={alt} width={240} height={427} className="size-full object-contain" />
          ) : (
            <span className="text-sm text-texto-suave">Vertical 9:16</span>
          )}
        </div>
        {pie && <figcaption className="text-sm break-words text-texto-suave">{pie}</figcaption>}
      </figure>
    </aside>
  )
}

const enlaces = {
  primario: 'min-h-12 bg-acento text-sobre-acento hover:bg-acento-hover',
  secundario: 'min-h-11 border border-borde-control hover:bg-superficie2',
  texto: 'min-h-11 text-acento-texto hover:underline'
}

/** Un enlace con la forma de `Boton`, para lo que cambia de pantalla. */
export function EnlaceBoton({
  a,
  variante = 'secundario',
  children
}: {
  a: string
  variante?: keyof typeof enlaces
  children: ReactNode
}) {
  return (
    <Link
      to={a}
      className={`inline-flex items-center justify-center rounded-md px-4 text-center font-semibold ${enlaces[variante]}`}
    >
      {children}
    </Link>
  )
}

/** Cargando: renglones con forma y, a los 10 s, aviso de demora. */
export function Renglones({ texto, alReintentar }: { texto: string; alReintentar?: () => void }) {
  const [tarde, setTarde] = useState(false)
  useEffect(() => {
    const reloj = setTimeout(() => setTarde(true), 10_000)
    return () => clearTimeout(reloj)
  }, [])
  return (
    <div role="status" className="flex flex-col items-start gap-3">
      <span className="sr-only">{texto}</span>
      {[1, 2, 3].map((n) => (
        <span key={n} aria-hidden="true" className="h-16 w-full rounded-md bg-superficie2" />
      ))}
      {tarde && (
        <>
          <p>Está tardando más de lo normal.</p>
          {alReintentar && <Boton onClick={alReintentar}>Volver a intentar</Boton>}
        </>
      )}
    </div>
  )
}
