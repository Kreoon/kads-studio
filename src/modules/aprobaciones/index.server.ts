// Contrato de servidor del módulo aprobaciones. server/app.ts monta este router en /api:
// cada ruta se declara aquí con su camino completo debajo de /api.
import { Router } from 'express'

export const rutasAprobaciones = Router()

export { pagar, SinCobro, type Paso, type Pago, type Respuesta } from './logica/pagar'
