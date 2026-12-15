import express, { type NextFunction, type Request, type Response } from 'express'
import { start } from 'workflow/api'
import { rutasCuentas } from '../src/modules/cuentas/index.server'
import { rutasProductos } from '../src/modules/productos/index.server'
import { rutasGuiones } from '../src/modules/guiones/index.server'
import { rutasAprobaciones } from '../src/modules/aprobaciones/index.server'
import { rutasGeneracion } from '../src/modules/generacion/index.server'
import { rutasMontaje } from '../src/modules/montaje/index.server'
import { rutasAnuncios } from '../src/modules/anuncios/index.server'
import { salud } from '../workflows/salud'
import { ErrorApi, respuestaDeError } from '../src/shared/errores'

const app = express()
app.use(express.json({ limit: '1mb' }))

// Espera al resultado: {ok:true} significa que la API y el workflow funcionan de punta a punta.
app.get('/api/salud', async (_req, res) => {
  const run = await start(salud, [])
  res.json(await run.returnValue)
})

// cuentas va primero: lo que su router aplique con use() alcanza a los siguientes.
app.use(
  '/api',
  rutasCuentas,
  rutasProductos,
  rutasGuiones,
  rutasAprobaciones,
  rutasGeneracion,
  rutasMontaje,
  rutasAnuncios
)

// Sin este cierre, lo que Express no reconoce sigue de largo y Nitro responde con la pantalla.
app.use((_req, res) => {
  const { estado, cuerpo } = respuestaDeError(new ErrorApi('NO_ENCONTRADO', 'Esa dirección no existe.'))
  res.status(estado).json(cuerpo)
})

// Último recurso: todo error sale con el sobre de masterplan/api.md, sin trazas ni secretos.
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- Express reconoce el manejador de errores por sus 4 argumentos.
app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  // body-parser marca sus errores con `type` y un estado 4xx; cualquier otro es nuestro.
  const { type, status } = (error ?? {}) as { type?: unknown; status?: number }
  const cuerpoInvalido = typeof type === 'string' && status !== undefined && status >= 400 && status < 500
  const { estado, cuerpo } = respuestaDeError(
    cuerpoInvalido ? new ErrorApi('VALIDACION', 'Los datos enviados no se pudieron leer.') : error
  )
  if (estado === 500) console.error(cuerpo.error.requestId, error instanceof Error ? error.name : typeof error)
  res.status(estado).json(cuerpo)
})

export default app
