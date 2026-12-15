// Marco de las rutas privadas: barra lateral en escritorio, barra inferior en celular.
import { useSyncExternalStore, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router'
import { Aviso, Boton } from '../shared/ui'

const destinos = [
  ['/anuncios', 'Mis anuncios'],
  ['/productos', 'Productos']
] as const

// Pasos del anuncio (EXPERIENCE.md › Móvil): ahí no hay barra inferior, queda «Atrás».
const EN_PASO = /^\/(productos\/[^/]+|anuncios\/[^/]+\/(guion|costo|avance))(\/|$)/

const alCambiarRed = (avisar: () => void) => {
  window.addEventListener('online', avisar)
  window.addEventListener('offline', avisar)
  return () => {
    window.removeEventListener('online', avisar)
    window.removeEventListener('offline', avisar)
  }
}

const enlace = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 items-center justify-center rounded-md border-2 border-transparent px-3 lg:justify-start ${
    isActive ? 'border-b-acento font-semibold lg:border-b-transparent lg:border-l-acento' : 'hover:bg-superficie2'
  }`

export function Marco({ alSalir, children }: { alSalir: () => void; children: ReactNode }) {
  const { pathname, state } = useLocation()
  const conRed = useSyncExternalStore(alCambiarRed, () => navigator.onLine)
  const aviso = (state as { aviso?: string } | null)?.aviso
  const enlaces = destinos.map(([ruta, nombre]) => (
    <NavLink key={ruta} to={ruta} className={enlace}>
      {nombre}
    </NavLink>
  ))
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:flex focus:min-h-11 focus:items-center focus:px-4"
      >
        Saltar al contenido
      </a>
      <header className="flex items-center justify-between gap-4 border-b border-borde bg-superficie px-4 py-2 lg:sticky lg:top-0 lg:h-dvh lg:w-56 lg:shrink-0 lg:flex-col lg:items-stretch lg:justify-start lg:border-r lg:border-b-0 lg:p-4">
        <p className="font-titulos text-lg font-bold">Kads Studio</p>
        <nav aria-label="Principal" className="hidden flex-col gap-2 lg:flex">
          {enlaces}
        </nav>
        <div className="lg:mt-auto">
          <Boton variante="texto" onClick={alSalir}>
            Salir
          </Boton>
        </div>
      </header>
      <div className="flex min-w-0 flex-1 flex-col">
        <main id="contenido" className="flex flex-1 flex-col">
          {!conRed && (
            <div className="px-4 pt-4">
              <Aviso tono="aviso" titulo="Sin internet.">
                Lo que ya está en marcha sigue. Vuelve a conectarte para ver los cambios.
              </Aviso>
            </div>
          )}
          {aviso && (
            <p role="status" className="bg-exito-fondo px-4 py-3 font-semibold">
              {aviso}
            </p>
          )}
          {children}
        </main>
        {!EN_PASO.test(pathname) && (
          <nav
            aria-label="Principal"
            className="sticky bottom-0 z-10 grid h-14 grid-cols-2 items-center gap-2 border-t border-borde bg-superficie px-2 lg:hidden"
          >
            {enlaces}
          </nav>
        )}
      </div>
    </div>
  )
}
