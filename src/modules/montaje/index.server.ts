// Contrato de servidor del módulo montaje. server/app.ts monta este router en /api:
// cada ruta se declara aquí con su camino completo debajo de /api.
import { Router } from 'express'

export const rutasMontaje = Router()

export { montar, type Montaje, type Trabajo } from './logica/sandbox'
