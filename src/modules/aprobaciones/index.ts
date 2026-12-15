// Módulo aprobaciones: esta es su única puerta pública. Otros módulos importan solo desde aquí
// (@/modules/aprobaciones), nunca de ui/, logica/ ni datos/. Ver masterplan:kit-modulos.

import { createElement, lazy } from 'react'

export const aprobaciones = {
  nombre: 'aprobaciones'
}

// En diferido: el servidor también importa este archivo y no debe cargar la pantalla.
const Costo = lazy(() => import('./ui/Costo'))
export const PantallaCosto = () => createElement(Costo)

export {
  cotizarAnuncio,
  hablaACamara,
  maximoGuionMicrousd,
  segundosDeClip,
  type Cotizacion,
  type Desglose,
  type EntradaCotizacion
} from './logica/cotizar'
export { MODELOS_PIEZA, PRECIOS, PRECIOS_TEXTO, type Precio, type PrecioTexto } from './logica/precios'
