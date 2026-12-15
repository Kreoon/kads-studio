import { useId, type ComponentProps, type ReactNode } from 'react'
import { Icono } from './iconos'

const control =
  'min-h-11 w-full rounded-md border bg-superficie px-3 py-2 text-base text-texto ' +
  'disabled:bg-superficie2 disabled:text-texto-suave'

type Comun = { etiqueta: string; ayuda?: string; error?: string }

type Atributos = {
  id: string
  className: string
  'aria-invalid'?: true
  'aria-describedby'?: string
}

function Marco({
  etiqueta,
  ayuda,
  error,
  children
}: Comun & { children: (atributos: Atributos) => ReactNode }) {
  const id = useId()
  const nota = `${id}-nota`
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {etiqueta}
      </label>
      {children({
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error || ayuda ? nota : undefined,
        className: `${control} ${error ? 'border-2 border-error' : 'border-borde-control enabled:hover:border-texto'}`
      })}
      {error ? (
        <p id={nota} className="flex items-center gap-1 text-sm text-error">
          <Icono nombre="error" />
          {error}
        </p>
      ) : (
        ayuda && (
          <p id={nota} className="text-sm text-texto-suave">
            {ayuda}
          </p>
        )
      )}
    </div>
  )
}

export function Campo({ etiqueta, ayuda, error, ...props }: Comun & ComponentProps<'input'>) {
  return (
    <Marco etiqueta={etiqueta} ayuda={ayuda} error={error}>
      {(atributos) => <input {...props} {...atributos} />}
    </Marco>
  )
}

export function Area({ etiqueta, ayuda, error, ...props }: Comun & ComponentProps<'textarea'>) {
  return (
    <Marco etiqueta={etiqueta} ayuda={ayuda} error={error}>
      {(atributos) => <textarea rows={3} {...props} {...atributos} />}
    </Marco>
  )
}

export function Selector({ etiqueta, ayuda, error, ...props }: Comun & ComponentProps<'select'>) {
  return (
    <Marco etiqueta={etiqueta} ayuda={ayuda} error={error}>
      {(atributos) => <select {...props} {...atributos} />}
    </Marco>
  )
}
