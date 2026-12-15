import express from 'express'
import { start } from 'workflow/api'
import { salud } from '../workflows/salud'

const app = express()

// Espera al resultado: {ok:true} significa que la API y el workflow funcionan de punta a punta.
app.get('/api/salud', async (_req, res) => {
  const run = await start(salud, [])
  res.json(await run.returnValue)
})

// Sin este cierre, lo que Express no reconoce sigue de largo y Nitro responde con la pantalla.
app.use((_req, res) => {
  res.status(404).json({ error: { codigo: 'NO_ENCONTRADO', mensaje: 'Esa dirección no existe.' } })
})

export default app
