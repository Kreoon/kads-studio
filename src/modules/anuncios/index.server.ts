// Contrato de servidor del módulo anuncios. server/app.ts monta este router en /api:
// cada ruta se declara aquí con su camino completo debajo de /api.
import { Router } from 'express'

export const rutasAnuncios = Router()

export { arrancarOEncolar, completar, dejarEnError, estadoDe, pasarAMontar, tomarSiguiente, type Turno } from './datos/estado'
