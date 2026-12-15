import express from 'express'
import { start } from 'workflow/api'
import { rutasCuentas } from '../src/modules/cuentas/index.server'
import { rutasProductos } from '../src/modules/productos/index.server'
import { rutasGuiones } from '../src/modules/guiones/index.server'
import { rutasAprobaciones } from '../src/modules/aprobaciones/index.server'
import { rutasGeneracion } from '../src/modules/generacion/index.server'
import { rutasMontaje } from '../src/modules/montaje/index.server'
import { rutasAnuncios } from '../src/modules/anuncios/index.server'
import { salud } from '../workflows/salud'

const app = express()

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
  res.status(404).json({ error: { codigo: 'NO_ENCONTRADO', mensaje: 'Esa dirección no existe.' } })
})

export default app
