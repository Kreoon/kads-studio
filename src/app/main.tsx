// Entrada de la SPA: sesión, invitación y TODAS las rutas del mapa de EXPERIENCE.md.
// Cada módulo tiene una pantalla en su index; la tarea de la pantalla la cambia allí, no aquí.
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, lazy, StrictMode, Suspense, useContext, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { ErrorApi } from '../shared/errores'
import { base, pedirApi, type Session } from '../shared/supabase'
import { Aviso, Boton, Renglones } from '../shared/ui'
import '../styles/tokens.css'
import { Marco } from './Marco'

const Entrar = lazy(() => import('../modules/cuentas').then((m) => ({ default: m.PantallaEntrar })))
const Productos = lazy(() => import('../modules/productos').then((m) => ({ default: m.PantallaProductos })))
const Guion = lazy(() => import('../modules/guiones').then((m) => ({ default: m.PantallaGuion })))
const Costo = lazy(() => import('../modules/aprobaciones').then((m) => ({ default: m.PantallaCosto })))
const Anuncios = lazy(() => import('../modules/anuncios').then((m) => ({ default: m.PantallaAnuncios })))

// Se lee antes de crear el cliente: trae el motivo si Google o el enlace fallaron.
const llegada = new URLSearchParams(`${location.search.slice(1)}&${location.hash.slice(1)}`)
const fallo = !llegada.get('error')
  ? undefined
  : llegada.get('error_code') === 'otp_expired'
    ? ('enlace' as const)
    : ('google' as const)

// A dónde volver después de entrar. localStorage: el enlace del correo puede abrir otra pestaña.
const DESTINO = 'kads-destino'
let saliendo = false

type Estado =
  | { tipo: 'cargando' | 'fuera' | 'no_invitada' }
  | { tipo: 'dentro'; usuarioId: string }
  | { tipo: 'error'; reintentar: () => void }

const Sesion = createContext<Estado>({ tipo: 'cargando' })

async function salir() {
  saliendo = true
  localStorage.removeItem(DESTINO)
  await base().auth.signOut({ scope: 'local' })
}

function ProveedorDeSesion() {
  const consultas = useQueryClient()
  const [sesion, setSesion] = useState<Session | null>()

  // Dentro del aviso no se llama a Supabase: se bloquearía.
  useEffect(() => {
    const { data } = base().auth.onAuthStateChange((evento, actual) => {
      if (evento === 'SIGNED_OUT') consultas.clear()
      if (actual) saliendo = false
      setSesion(actual)
    })
    return () => data.subscription.unsubscribe()
  }, [consultas])

  // AUTH-004: quien decide la invitación es la API.
  const yo = useQuery({
    queryKey: ['yo', sesion?.user.id],
    queryFn: async () => {
      try {
        await pedirApi('/yo')
        return true
      } catch (error) {
        if (error instanceof ErrorApi && error.codigo === 'SIN_PERMISO') return false
        if (error instanceof ErrorApi && error.codigo === 'NO_AUTENTICADO') await salir()
        throw error
      }
    },
    enabled: Boolean(sesion),
    staleTime: Infinity,
    retry: 1
  })

  const estado: Estado =
    sesion === undefined
      ? { tipo: 'cargando' }
      : sesion === null
        ? { tipo: 'fuera' }
        : yo.data === true
          ? { tipo: 'dentro', usuarioId: sesion.user.id }
          : yo.data === false
            ? { tipo: 'no_invitada' }
            : yo.isError
              ? { tipo: 'error', reintentar: () => void yo.refetch() }
              : { tipo: 'cargando' }

  return (
    <Sesion value={estado}>
      <Outlet />
    </Sesion>
  )
}

const Abriendo = () => (
  <div className="mx-auto w-full max-w-formulario px-4 py-12">
    <Renglones texto="Abriendo tu cuenta…" alReintentar={() => location.reload()} />
  </div>
)

function SinRespuesta({ alReintentar }: { alReintentar: () => void }) {
  return (
    <main className="mx-auto w-full max-w-formulario px-4 py-12">
      <Aviso
        tono="error"
        titulo="Algo falló de nuestro lado."
        accion={<Boton onClick={alReintentar}>Volver a intentar</Boton>}
      >
        Vuelve a intentar en un momento.
      </Aviso>
    </main>
  )
}

/** Primera vez a Productos; con productos o anuncios, a Mis anuncios. O a donde estaba. */
function AlEntrar({ usuarioId }: { usuarioId: string }) {
  const [guardado] = useState(() => localStorage.getItem(DESTINO))
  useEffect(() => localStorage.removeItem(DESTINO), [])
  const tiene = useQuery({
    queryKey: ['tiene-algo', usuarioId],
    enabled: !guardado,
    gcTime: 0,
    queryFn: async () => {
      const [productos, anuncios] = await Promise.all([
        base().from('producto').select('id').is('borrado_en', null).limit(1),
        base().from('anuncio').select('id').is('borrado_en', null).limit(1)
      ])
      return Boolean(productos.data?.length || anuncios.data?.length)
    }
  })
  if (guardado) return <Navigate to={guardado} replace />
  if (tiene.isPending) return <Abriendo />
  return <Navigate to={tiene.data ? '/anuncios' : '/productos'} replace />
}

function PaginaEntrar() {
  const sesion = useContext(Sesion)
  const pideSesion = Boolean((useLocation().state as { privada?: boolean } | null)?.privada)
  if (sesion.tipo === 'cargando') return <Abriendo />
  if (sesion.tipo === 'error') return <SinRespuesta alReintentar={sesion.reintentar} />
  if (sesion.tipo === 'dentro') return <AlEntrar usuarioId={sesion.usuarioId} />
  return (
    <Entrar
      noInvitada={sesion.tipo === 'no_invitada'}
      pideSesion={pideSesion}
      fallo={fallo}
      alCambiarDeCuenta={() => void salir()}
    />
  )
}

/** AUTH-005: sin sesión con invitación no se ve ninguna pantalla privada. */
function RutaProtegida() {
  const sesion = useContext(Sesion)
  const { pathname } = useLocation()
  if (sesion.tipo === 'cargando') return <Abriendo />
  if (sesion.tipo === 'error') return <SinRespuesta alReintentar={sesion.reintentar} />
  if (sesion.tipo !== 'dentro') {
    if (!saliendo && pathname !== '/') localStorage.setItem(DESTINO, pathname)
    return <Navigate to="/entrar" replace state={{ privada: !saliendo }} />
  }
  if (pathname === '/') return <AlEntrar usuarioId={sesion.usuarioId} />
  return (
    <Marco alSalir={() => void salir()}>
      <Suspense fallback={<Abriendo />}>
        <Outlet />
      </Suspense>
    </Marco>
  )
}

const rutas = createBrowserRouter([
  {
    element: <ProveedorDeSesion />,
    children: [
      {
        path: '/entrar',
        element: (
          <Suspense fallback={<Abriendo />}>
            <PaginaEntrar />
          </Suspense>
        )
      },
      {
        element: <RutaProtegida />,
        children: [
          { path: '/', element: null },
          { path: '/productos', element: <Productos /> },
          { path: '/productos/nuevo', element: <Productos /> },
          { path: '/productos/:id', element: <Productos /> },
          { path: '/productos/:id/estilo', element: <Guion /> },
          { path: '/anuncios', element: <Anuncios /> },
          { path: '/anuncios/:id', element: <Anuncios /> },
          { path: '/anuncios/:id/guion', element: <Guion /> },
          { path: '/anuncios/:id/costo', element: <Costo /> },
          { path: '/anuncios/:id/avance', element: <Anuncios /> }
        ]
      },
      { path: '*', element: <Navigate to="/" replace /> }
    ]
  }
])

const consultas = new QueryClient()

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <QueryClientProvider client={consultas}>
      <RouterProvider router={rutas} />
    </QueryClientProvider>
  </StrictMode>
)
