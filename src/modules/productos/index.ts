// Módulo productos: esta es su única puerta pública. Otros módulos importan solo desde aquí
// (@/modules/productos), nunca de ui/, logica/ ni datos/. Ver masterplan:kit-modulos.

import { createElement } from 'react'

export const productos = {
  nombre: 'productos'
}

// Pantalla provisional: la tarea de la pantalla la reemplaza sin cambiar el nombre.
export const PantallaProductos = () => createElement('h1', null, 'Productos')
