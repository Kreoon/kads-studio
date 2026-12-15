// Contrato de servidor del módulo anuncios. server/app.ts monta este router en /api:
// cada ruta se declara aquí con su camino completo debajo de /api.
import { Router, type RequestHandler } from 'express'
import { usuarioDe } from '../cuentas/index.server'
import {
  contarUso,
  continuarAnuncio,
  enlaceDeDescarga,
  enlacesDeArchivos,
  mandarAPapelera,
  restaurar
} from './logica/anuncios'
import { exigirSecreto, limpiar } from './logica/limpieza'

export { arrancarOEncolar, completar, dejarEnError, estadoDe, pasarAMontar, tomarSiguiente, type Turno } from './datos/estado'
export { continuarAnuncio, limpiar }

const limite =
  (ruta: string, porMinuto: number): RequestHandler =>
  (_req, res, next) => {
    contarUso(`${usuarioDe(res)} ${ruta}`, porMinuto)
    next()
  }

export const rutasAnuncios = Router()

rutasAnuncios.post('/anuncios/:id/continuar', limite('continuar', 5), async (req, res) => {
  res.json(await continuarAnuncio(usuarioDe(res), String(req.params.id)))
})

rutasAnuncios.post('/anuncios/:id/papelera', limite('papelera', 20), async (req, res) => {
  res.json(await mandarAPapelera(usuarioDe(res), String(req.params.id)))
})

rutasAnuncios.post('/anuncios/:id/restaurar', limite('restaurar', 20), async (req, res) => {
  res.json(await restaurar(usuarioDe(res), String(req.params.id)))
})

rutasAnuncios.get('/versiones/:id/descarga', limite('descarga', 30), async (req, res) => {
  res.json(await enlaceDeDescarga(usuarioDe(res), String(req.params.id)))
})

rutasAnuncios.get('/archivos', limite('archivos', 60), async (req, res) => {
  res.json(await enlacesDeArchivos(usuarioDe(res), req.query.anuncio))
})

// Sin sesión (la guardia deja pasar /cron/): entra solo quien trae CRON_SECRET (vercel.json, diario).
rutasAnuncios.get('/cron/limpieza', async (req, res) => {
  exigirSecreto(req.headers.authorization)
  res.json(await limpiar())
})
