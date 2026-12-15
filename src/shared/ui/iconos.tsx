// Trazos propios: lucide-react no está en proyecto.json.versiones.
const trazos = {
  listo: 'M5 12l5 5L19 7',
  error: 'M6 6l12 12M18 6 6 18',
  aviso: 'M12 4 2 20h20zM12 10v4M12 17v.5',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 11v5M12 8v.5',
  reloj: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2',
  borrador: 'M4 20h4L20 8l-4-4L4 16z',
  cargando: 'M12 3a9 9 0 1 0 9 9'
}

export type NombreIcono = keyof typeof trazos

export function Icono({ nombre, clase = 'size-4' }: { nombre: NombreIcono; clase?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${clase}`}
    >
      <path d={trazos[nombre]} />
    </svg>
  )
}

/** Indicador de carga; con movimiento reducido queda el texto «Cargando». */
export function Cargando() {
  return (
    <>
      <Icono nombre="cargando" clase="size-4 animate-spin motion-reduce:hidden" />
      <span className="hidden motion-reduce:inline">Cargando ·</span>
    </>
  )
}
