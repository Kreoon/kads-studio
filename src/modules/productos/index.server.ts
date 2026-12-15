// Contrato de servidor del módulo productos. server/app.ts monta este router en /api:
// cada ruta se declara aquí con su camino completo debajo de /api.
import { Router, type RequestHandler } from 'express'
import { leerEnvServidor } from '../../shared/env.server'
import { usuarioDe } from '../cuentas/index.server'
import { crearAlmacen, type Almacen } from './datos/productos'
import { actualizarProducto, borrarProducto, contarUso, crearProducto, prepararSubida } from './logica/producto'

export { esquemaProducto, esquemaProductoNuevo, esquemaSubida, MAX_BYTES_FOTO } from './logica/producto'
export type { DatosProducto, Producto } from './datos/productos'

let conexion: Almacen | undefined

// Las variables se leen con la primera petición, como en cuentas.
function almacen() {
  if (!conexion) {
    const env = leerEnvServidor()
    conexion = crearAlmacen(env.VITE_SUPABASE_URL, env.SUPABASE_SECRET_KEY)
  }
  return conexion
}

const limite =
  (ruta: string, porMinuto: number): RequestHandler =>
  (_req, res, next) => {
    contarUso(`${usuarioDe(res)} ${ruta}`, porMinuto)
    next()
  }

export const rutasProductos = Router()

rutasProductos.post('/productos/fotos', limite('fotos', 30), async (req, res) => {
  res.json(await prepararSubida(almacen(), usuarioDe(res), req.body))
})

rutasProductos.post('/productos', limite('crear', 20), async (req, res) => {
  res.status(201).json(await crearProducto(almacen(), usuarioDe(res), req.body))
})

rutasProductos.put('/productos/:id', limite('editar', 20), async (req, res) => {
  res.json(await actualizarProducto(almacen(), usuarioDe(res), String(req.params.id), req.body))
})

rutasProductos.delete('/productos/:id', limite('borrar', 20), async (req, res) => {
  await borrarProducto(almacen(), usuarioDe(res), String(req.params.id))
  res.status(204).end()
})
