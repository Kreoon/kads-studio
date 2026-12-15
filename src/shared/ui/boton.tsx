import type { ComponentProps } from 'react'
import { Cargando } from './iconos'

const base =
  'inline-flex items-center justify-center gap-2 rounded-md px-4 text-base font-semibold ' +
  'transition-transform duration-[80ms] ease-salida enabled:active:translate-y-px motion-reduce:transition-none ' +
  'disabled:border-transparent disabled:bg-superficie2 disabled:text-texto-suave disabled:no-underline'

const variantes = {
  primario: 'min-h-12 bg-acento text-sobre-acento enabled:hover:bg-acento-hover',
  secundario: 'min-h-11 border border-borde-control text-texto enabled:hover:bg-superficie2',
  texto: 'min-h-11 text-acento-texto enabled:hover:underline',
  peligro: 'min-h-11 bg-error text-sobre-error enabled:hover:underline'
}

type Props = ComponentProps<'button'> & {
  variante?: keyof typeof variantes
  /** Texto en gerundio mientras trabaja; el botón conserva el ancho y no se puede volver a tocar. */
  cargando?: string
  /** Por qué está deshabilitado; se escribe debajo. */
  motivo?: string
}

export function Boton({ variante = 'secundario', cargando, motivo, children, ...props }: Props) {
  const boton = (
    <button
      type="button"
      {...props}
      disabled={props.disabled || Boolean(cargando)}
      aria-busy={cargando ? true : undefined}
      className={`${base} ${variantes[variante]} ${props.className ?? ''}`}
    >
      {/* Los dos textos ocupan la misma celda: el ancho no cambia al cargar. */}
      <span className="grid place-items-center">
        <span className={`col-start-1 row-start-1 ${cargando ? 'invisible' : ''}`}>{children}</span>
        {cargando && (
          <span className="col-start-1 row-start-1 flex items-center gap-2 whitespace-nowrap">
            <Cargando />
            {cargando}
          </span>
        )}
      </span>
    </button>
  )
  if (!motivo || !props.disabled) return boton
  return (
    <span className="inline-flex flex-col gap-1">
      {boton}
      <span className="text-sm text-texto-suave">{motivo}</span>
    </span>
  )
}
