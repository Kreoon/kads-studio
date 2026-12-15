// Módulo cuentas: esta es su única puerta pública. Otros módulos importan solo desde aquí
// (@/modules/cuentas), nunca de ui/, logica/ ni datos/. Ver masterplan:kit-modulos.

import { createElement } from 'react'

export const cuentas = {
  nombre: 'cuentas'
}

// Pantalla provisional: la tarea de la pantalla la reemplaza sin cambiar el nombre.
export const PantallaEntrar = () => createElement('h1', null, 'Entrar')
