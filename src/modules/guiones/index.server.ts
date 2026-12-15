// Contrato de servidor del módulo guiones. server/app.ts monta este router en /api:
// cada ruta se declara aquí con su camino completo debajo de /api.
import { Router, type RequestHandler } from 'express'
import { leerEnvServidor } from '../../shared/env.server'
import { arrancarAnuncio } from '../aprobaciones/index.server'
import { usuarioDe } from '../cuentas/index.server'
import { crearAlmacen, type Almacen } from './datos/anuncios'
import {
  contarUso,
  cotizarGuion,
  crearAnuncio,
  editarEscena,
  escribirGuionDeAnuncio,
  type OpcionesGuion
} from './logica/guion'

export { ESTILOS_CON_GUIA } from './logica/guion'

let conexion: Almacen | undefined

// Las variables se leen con la primera petición, como en cuentas.
function almacen() {
  if (!conexion) {
    const env = leerEnvServidor()
    conexion = crearAlmacen(env.VITE_SUPABASE_URL, env.SUPABASE_SECRET_KEY)
  }
  return conexion
}

function topes() {
  const env = leerEnvServidor()
  const microusd = (usd: number) => Math.round(usd * 1e6)
  return { diario: microusd(env.TOPE_DIARIO_USD), mensual: microusd(env.TOPE_MENSUAL_USD) }
}

/** Lo que hace POST /anuncios/:id/guion; las pruebas pueden poner su propio modelo. */
export const escribirElGuion = (
  usuarioId: string,
  anuncioId: string,
  entrada: unknown,
  opciones: Pick<OpcionesGuion, 'resolverModelo'> = {}
) => escribirGuionDeAnuncio(almacen(), usuarioId, anuncioId, entrada, { topes: topes(), ...opciones })

const limite =
  (ruta: string, porMinuto: number): RequestHandler =>
  (_req, res, next) => {
    contarUso(`${usuarioDe(res)} ${ruta}`, porMinuto)
    next()
  }

export const rutasGuiones = Router()

rutasGuiones.post('/anuncios', limite('crear', 20), async (req, res) => {
  res.status(201).json(await crearAnuncio(almacen(), usuarioDe(res), req.body))
})

rutasGuiones.get('/anuncios/:id/guion/cotizacion', limite('cotizar', 60), async (req, res) => {
  res.json(await cotizarGuion(almacen(), usuarioDe(res), String(req.params.id), req.query))
})

rutasGuiones.post('/anuncios/:id/guion', limite('guion', 5), async (req, res) => {
  const escrito = await escribirElGuion(usuarioDe(res), String(req.params.id), req.body)
  await arrancarAnuncio(usuarioDe(res), escrito.anuncio.id)
  res.json(escrito)
})

rutasGuiones.put('/anuncios/:id/escenas/:orden', limite('escena', 60), async (req, res) => {
  res.json(
    await editarEscena(almacen(), usuarioDe(res), String(req.params.id), String(req.params.orden), req.body)
  )
})
