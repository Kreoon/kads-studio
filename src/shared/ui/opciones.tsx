import { useId } from 'react'
import { Icono } from './iconos'

type Opcion = { valor: string; titulo: string; detalle?: string; pronto?: boolean }

/** Grupo de selección única (estilo, IA). Radios nativos: teclado y lector de pantalla incluidos. */
export function Opciones({
  leyenda,
  opciones,
  valor,
  alElegir
}: {
  leyenda: string
  opciones: Opcion[]
  valor: string
  alElegir: (valor: string) => void
}) {
  const nombre = useId()
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">{leyenda}</legend>
      {opciones.map((o) => {
        const elegida = o.valor === valor
        return (
          <label
            key={o.valor}
            className={`flex min-h-11 items-center gap-3 rounded-md border-2 px-3 py-2 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-foco ${
              elegida ? 'border-acento' : 'border-borde-control'
            } ${o.pronto ? 'bg-superficie2 text-texto-suave' : 'cursor-pointer hover:bg-superficie2'}`}
          >
            <input
              type="radio"
              name={nombre}
              className="sr-only"
              checked={elegida}
              disabled={o.pronto}
              onChange={() => alElegir(o.valor)}
            />
            <span className="flex-1">
              <span className="block font-semibold">{o.titulo}</span>
              {o.detalle && <span className="block text-sm text-texto-suave">{o.detalle}</span>}
            </span>
            {elegida && (
              <span className="flex items-center gap-1 text-sm font-semibold text-acento-texto">
                <Icono nombre="listo" />
                Elegido
              </span>
            )}
            {o.pronto && <span className="text-sm">Disponible pronto</span>}
          </label>
        )
      })}
    </fieldset>
  )
}
