// Módulo anuncios: esta es su única puerta pública. Otros módulos importan solo desde aquí
// (@/modules/anuncios), nunca de ui/, logica/ ni datos/. Ver masterplan:kit-modulos.

import { createElement } from 'react'

export const anuncios = {
  nombre: 'anuncios'
}

// Pantalla provisional: la tarea de la pantalla la reemplaza sin cambiar el nombre.
export const PantallaAnuncios = () => createElement('h1', null, 'Mis anuncios')
