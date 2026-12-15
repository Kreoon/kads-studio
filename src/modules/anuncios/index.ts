// Módulo anuncios: esta es su única puerta pública. Otros módulos importan solo desde aquí
// (@/modules/anuncios), nunca de ui/, logica/ ni datos/. Ver masterplan:kit-modulos.

import { createElement, lazy } from 'react'
import { useLocation, useParams } from 'react-router'

export const anuncios = {
  nombre: 'anuncios'
}

// En diferido: cada pantalla baja solo cuando se abre.
const MisAnuncios = lazy(() => import('./ui/MisAnuncios'))
const Avance = lazy(() => import('./ui/Avance'))
const Detalle = lazy(() => import('./ui/Detalle'))

/** Lista y papelera, avance o detalle: la ruta decide cuál. */
export function PantallaAnuncios() {
  const { id } = useParams()
  const { pathname } = useLocation()
  if (!id) return createElement(MisAnuncios)
  return createElement(pathname.endsWith('/avance') ? Avance : Detalle, { key: id })
}
