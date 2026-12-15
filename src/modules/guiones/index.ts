// Módulo guiones: esta es su única puerta pública. Otros módulos importan solo desde aquí
// (@/modules/guiones), nunca de ui/, logica/ ni datos/. Ver masterplan:kit-modulos.

import { createElement, lazy } from 'react'
import { useLocation, useParams } from 'react-router'

export const guiones = {
  nombre: 'guiones'
}

// En diferido: cada pantalla baja solo cuando se abre.
const Estilo = lazy(() => import('./ui/Estilo'))
const Guion = lazy(() => import('./ui/Guion'))

/** Estilo (desde el producto) y guion (desde el anuncio): la ruta decide cuál. */
export function PantallaGuion() {
  const { id = '' } = useParams()
  const { pathname } = useLocation()
  return createElement(pathname.startsWith('/productos/') ? Estilo : Guion, { key: id, id })
}
