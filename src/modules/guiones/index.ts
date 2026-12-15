// Módulo guiones: esta es su única puerta pública. Otros módulos importan solo desde aquí
// (@/modules/guiones), nunca de ui/, logica/ ni datos/. Ver masterplan:kit-modulos.

import { createElement } from 'react'

export const guiones = {
  nombre: 'guiones'
}

// Pantalla provisional: la tarea de la pantalla la reemplaza sin cambiar el nombre.
export const PantallaGuion = () => createElement('h1', null, 'Guion')
