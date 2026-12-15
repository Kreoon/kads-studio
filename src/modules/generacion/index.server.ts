// Contrato de servidor del módulo generacion. server/app.ts monta este router en /api:
// cada ruta se declara aquí con su camino completo debajo de /api.
import { Router } from 'express'

export const rutasGeneracion = Router()

export { generar, loQueFalta, MAXIMOS, type Generacion } from './logica/escena'
