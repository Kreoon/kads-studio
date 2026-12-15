// Módulo aprobaciones: esta es su única puerta pública. Otros módulos importan solo desde aquí
// (@/modules/aprobaciones), nunca de ui/, logica/ ni datos/. Ver masterplan:kit-modulos.

import { createElement } from 'react'

export const aprobaciones = {
  nombre: 'aprobaciones'
}

// Pantalla provisional: la tarea de la pantalla la reemplaza sin cambiar el nombre.
export const PantallaCosto = () => createElement('h1', null, 'Costo y sí')
