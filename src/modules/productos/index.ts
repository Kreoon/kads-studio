// Módulo productos: esta es su única puerta pública. Otros módulos importan solo desde aquí
// (@/modules/productos), nunca de ui/, logica/ ni datos/. Ver masterplan:kit-modulos.

import { createElement } from 'react'
import { useLocation, useParams } from 'react-router'
import { ProductoForm } from './ui/ProductoForm'
import { Productos } from './ui/Productos'

export const productos = {
  nombre: 'productos'
}

/** Lista, producto nuevo y editar: la ruta decide cuál. */
export function PantallaProductos() {
  const { id } = useParams()
  const { pathname } = useLocation()
  if (pathname === '/productos/nuevo') return createElement(ProductoForm, { key: 'nuevo' })
  return id ? createElement(ProductoForm, { key: id, id }) : createElement(Productos)
}
