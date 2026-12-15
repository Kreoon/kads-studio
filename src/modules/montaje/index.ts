// Módulo montaje: esta es su única puerta pública. Otros módulos importan solo desde aquí
// (@/modules/montaje), nunca de ui/, logica/ ni datos/. Ver masterplan:kit-modulos.

import { createElement } from 'react'

export const montaje = {
  nombre: 'montaje'
}

// Pantalla provisional: la tarea de la pantalla la reemplaza sin cambiar el nombre.
export const PantallaMontaje = () => createElement('h1', null, 'Montaje')
