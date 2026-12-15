// Módulo generacion: esta es su única puerta pública. Otros módulos importan solo desde aquí
// (@/modules/generacion), nunca de ui/, logica/ ni datos/. Ver masterplan:kit-modulos.

import { createElement } from 'react'

export const generacion = {
  nombre: 'generacion'
}

// Pantalla provisional: la tarea de la pantalla la reemplaza sin cambiar el nombre.
export const PantallaGeneracion = () => createElement('h1', null, 'Generación')
