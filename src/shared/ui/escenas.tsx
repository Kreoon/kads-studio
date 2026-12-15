import { Cargando, Icono } from './iconos'

export type Escena = {
  numero: number
  texto: string
  estado: 'pendiente' | 'generando' | 'lista' | 'error'
  imagen?: string
}

const estados = {
  pendiente: ['text-texto-suave', 'Pendiente'],
  generando: ['text-acento-texto', 'Generando'],
  lista: ['text-exito', 'Lista'],
  error: ['text-error', 'No se pudo']
}

/** Tira de escenas (pieza propia de DESIGN.md), en lectura y en vivo. */
export function Tira({ escenas }: { escenas: Escena[] }) {
  return (
    <ol>
      {escenas.map((e) => {
        const [color, palabra] = estados[e.estado]
        return (
          <li key={e.numero} className="flex gap-4 border-b border-borde py-3">
            <span className="grid aspect-9/16 w-12 shrink-0 place-items-center self-start overflow-hidden rounded-sm bg-superficie2 text-xs font-semibold tabular-nums">
              {e.imagen ? (
                <img src={e.imagen} alt={`Escena ${e.numero}`} width={48} height={85} loading="lazy" />
              ) : (
                e.numero
              )}
            </span>
            <div className="flex flex-col gap-1">
              <p>{e.texto}</p>
              <p className={`flex items-center gap-2 text-sm ${color}`}>
                {e.estado === 'generando' && <Cargando />}
                {e.estado === 'lista' && <Icono nombre="listo" />}
                {e.estado === 'error' && <Icono nombre="error" />}
                {e.estado === 'pendiente' && <Icono nombre="reloj" />}
                {palabra}
              </p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
