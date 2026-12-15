// Contrato de servidor del módulo cuentas. server/app.ts monta este router en /api:
// cada ruta se declara aquí con su camino completo debajo de /api.
import { Router } from 'express'
import { guardia, sesionDe } from './logica/guardia'

export { usuarioDe } from './logica/guardia'

export const rutasCuentas = Router()

// Va primero en server/app.ts: protege esta ruta y las de todos los routers siguientes.
rutasCuentas.use(guardia)

rutasCuentas.get('/yo', (_req, res) => {
  res.json({ correo: sesionDe(res).correo })
})
