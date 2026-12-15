import type { ReactNode } from 'react'
import { Icono, type NombreIcono } from './iconos'

type Par = [color: string, icono: NombreIcono]

const neutro = 'bg-superficie2 text-texto'
const atencion = 'bg-aviso-fondo text-aviso'
const enMarcha = 'bg-acento-fondo text-acento-texto'

const estados = {
  Borrador: [neutro, 'borrador'],
  Guion: [neutro, 'borrador'],
  'Falta tu sí': [atencion, 'aviso'],
  Vencido: [atencion, 'reloj'],
  'En fila': [neutro, 'reloj'],
  Generando: [enMarcha, 'cargando'],
  Montando: [enMarcha, 'cargando'],
  Listo: ['bg-exito-fondo text-exito', 'listo'],
  Rechazado: [neutro, 'error'],
  'No se pudo': ['bg-error-fondo text-error', 'error']
} satisfies Record<string, Par>

export type Estado = keyof typeof estados
export const nombresDeEstado = Object.keys(estados) as Estado[]

export function Etiqueta({ estado }: { estado: Estado }) {
  const [color, icono] = estados[estado] as Par
  return (
    <span className={`inline-flex items-center gap-1 rounded-sm px-2 py-1 text-xs font-semibold ${color}`}>
      <Icono nombre={icono} />
      {estado}
    </span>
  )
}

const tonos = {
  info: ['bg-acento-fondo', 'info'],
  exito: ['bg-exito-fondo', 'listo'],
  aviso: ['bg-aviso-fondo', 'aviso'],
  error: ['bg-error-fondo', 'error']
} satisfies Record<string, Par>

/** Aviso en la pantalla: qué pasó, qué hacer y la acción. */
export function Aviso({
  tono,
  titulo,
  children,
  accion
}: {
  tono: keyof typeof tonos
  titulo: string
  children: ReactNode
  accion?: ReactNode
}) {
  const [color, icono] = tonos[tono] as Par
  return (
    <div role={tono === 'error' ? 'alert' : 'status'} className={`flex gap-3 rounded-lg p-4 ${color}`}>
      <Icono nombre={icono} clase="mt-0.5 size-5" />
      <div className="flex flex-col items-start gap-2">
        <p className="font-semibold">{titulo}</p>
        <p className="text-sm">{children}</p>
        {accion}
      </div>
    </div>
  )
}

export function Barra({
  porcentaje,
  etapa,
  estado = 'marcha'
}: {
  porcentaje: number
  etapa: string
  estado?: 'marcha' | 'pausa' | 'completa'
}) {
  const valor = Math.min(100, Math.max(0, porcentaje))
  const color = { marcha: 'bg-acento', pausa: 'bg-aviso', completa: 'bg-exito' }[estado]
  return (
    <div className="flex flex-col gap-1">
      <p className="flex justify-between gap-4 text-sm">
        <span>{etapa}</span>
        <span className="tabular-nums">{valor} %</span>
      </p>
      <div
        role="progressbar"
        aria-label={etapa}
        aria-valuenow={valor}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 overflow-hidden rounded-sm bg-superficie2"
      >
        <div
          className={`h-full origin-left transition-transform duration-300 ease-estandar motion-reduce:transition-none ${color}`}
          style={{ transform: `scaleX(${valor / 100})` }}
        />
      </div>
    </div>
  )
}

export function Vacio({ titulo, frase, accion }: { titulo: string; frase: string; accion: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 py-8">
      <h3>{titulo}</h3>
      <p className="text-texto-suave">{frase}</p>
      {accion}
    </div>
  )
}
