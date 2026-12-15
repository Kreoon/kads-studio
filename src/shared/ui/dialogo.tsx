import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Boton } from './boton'

/** Confirmación sobre <dialog> nativo: atrapa el foco, Esc cierra y devuelve el foco. */
export function Dialogo({
  abierto,
  titulo,
  children,
  confirmar,
  volver = 'Volver',
  peligro = false,
  alConfirmar,
  alCerrar
}: {
  abierto: boolean
  titulo: string
  children: ReactNode
  confirmar: string
  /** Texto del botón que no hace nada. */
  volver?: string
  peligro?: boolean
  alConfirmar: () => void
  alCerrar: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()

  useEffect(() => {
    const dialogo = ref.current
    if (abierto && !dialogo?.open) dialogo?.showModal()
    if (!abierto) dialogo?.close()
  }, [abierto])

  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      // Esc cierra el <dialog> sin pasar por el estado: solo entonces hay que avisar.
      onClose={() => {
        if (abierto) alCerrar()
      }}
      className="m-auto w-[calc(100%-32px)] max-w-recibo rounded-lg bg-superficie p-6 text-texto shadow-media backdrop:bg-[rgb(0_0_0/0.6)]"
    >
      <h2 id={id}>{titulo}</h2>
      <div className="mt-2">{children}</div>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        {/* El enfocado al abrir es el que no hace daño: showModal enfoca el primero. */}
        <Boton onClick={() => ref.current?.close()}>{volver}</Boton>
        <Boton variante={peligro ? 'peligro' : 'primario'} onClick={alConfirmar}>
          {confirmar}
        </Boton>
      </div>
    </dialog>
  )
}
