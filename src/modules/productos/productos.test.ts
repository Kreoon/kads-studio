import { randomUUID } from 'node:crypto'
import { describe, it, expect } from 'vitest'
import { productos } from './index'
import { esquemaProducto, esquemaProductoNuevo, esquemaSubida } from './index.server'
import type { Almacen, Producto } from './datos/productos'
import {
  actualizarProducto,
  borrarProducto,
  contarUso,
  crearProducto,
  prepararSubida,
  MAX_BYTES_FOTO
} from './logica/producto'

const usuario = randomUUID()
const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])
const webp = new TextEncoder().encode('RIFF0000WEBP')
const texto = new TextEncoder().encode('hola mundo!!')

/** Base y Storage en memoria: el borde. La lógica es la real. */
function falso() {
  const filas = new Map<string, Producto & { usuario_id: string }>()
  const archivos = new Map<string, { bytes: number; inicio: Uint8Array }>()
  const quitadas: string[] = []
  const leidas: string[] = []
  let enMarcha = false
  const propia = (usuarioId: string, id: string) => {
    const fila = filas.get(id)
    return fila && fila.usuario_id === usuarioId ? fila : null
  }
  const almacen: Almacen = {
    async buscar(usuarioId, id) {
      return propia(usuarioId, id)
    },
    async crear(usuarioId, datos) {
      if (filas.has(datos.id)) return 'id_ocupado'
      const fila = { ...datos, usuario_id: usuarioId, creado_en: '', actualizado_en: '', borrado_en: null }
      filas.set(datos.id, fila)
      return fila
    },
    async actualizar(usuarioId, id, cambios) {
      const fila = propia(usuarioId, id)
      if (!fila || fila.borrado_en) return null
      Object.assign(fila, cambios)
      return fila
    },
    async borrar(usuarioId, id) {
      const fila = propia(usuarioId, id)
      if (!fila) return 'no_encontrado'
      if (enMarcha) return 'anuncios_en_marcha'
      fila.borrado_en = 'ahora'
      return 'ok'
    },
    async firmarSubida(ruta) {
      return { ruta, token: 'firma' }
    },
    async leerFoto(ruta) {
      leidas.push(ruta)
      return archivos.get(ruta) ?? null
    },
    async quitarFotos(rutas) {
      quitadas.push(...rutas)
      for (const ruta of rutas) archivos.delete(ruta)
    }
  }
  const subir = (producto: string, inicio = jpg, bytes = 1000) => {
    const ruta = `${usuario}/${producto}/${randomUUID()}.jpg`
    archivos.set(ruta, { bytes, inicio })
    return ruta
  }
  return { almacen, filas, quitadas, leidas, subir, ponerEnMarcha: () => (enMarcha = true) }
}

const ficha = (id: string, fotos: string[]) => ({
  id,
  nombre: 'Termo',
  precio: 59900,
  moneda: 'COP',
  pais: 'CO',
  oferta: '2x1 esta semana',
  fotos
})

describe('productos', () => {
  it('expone su contrato público', () => {
    expect(productos.nombre).toBe('productos')
    expect(esquemaProductoNuevo.shape.fotos).toBeDefined()
    expect(esquemaProducto.shape).not.toHaveProperty('id')
    expect(esquemaSubida.shape.tipo).toBeDefined()
  })
})

describe('PROD-001: guardar el producto', () => {
  it.each([1, 8])('con %i fotos válidas lo crea en la cuenta del token', async (cuantas) => {
    const base = falso()
    const id = randomUUID()
    const fotos = Array.from({ length: cuantas }, (_, i) => base.subir(id, [jpg, png, webp][i % 3]))
    const creado = await crearProducto(base.almacen, usuario, { ...ficha(id, fotos), usuario_id: randomUUID() })
    expect(creado).toMatchObject({ id, nombre: 'Termo', fotos })
    expect(creado).not.toHaveProperty('usuario_id')
    expect(base.filas.get(id)?.usuario_id).toBe(usuario)
  })

  it('repetir el mismo id devuelve el producto sin crear otro', async () => {
    const base = falso()
    const id = randomUUID()
    const datos = ficha(id, [base.subir(id)])
    await crearProducto(base.almacen, usuario, datos)
    const otraVez = await crearProducto(base.almacen, usuario, { ...datos, nombre: 'Otro' })
    expect(otraVez.nombre).toBe('Termo')
    expect(base.filas.size).toBe(1)
  })

  it('el id de un producto ajeno responde que no existe', async () => {
    const base = falso()
    const id = randomUUID()
    await crearProducto(base.almacen, usuario, ficha(id, [base.subir(id)]))
    const ajeno = randomUUID()
    const fotos = [base.subir(id).replace(usuario, ajeno)]
    await expect(crearProducto(base.almacen, ajeno, ficha(id, fotos))).rejects.toMatchObject({
      codigo: expect.stringMatching(/NO_ENCONTRADO|VALIDACION/)
    })
    expect(base.filas.get(id)?.usuario_id).toBe(usuario)
  })
})

describe('PROD-002: decir qué falta', () => {
  it.each([
    ['sin nombre', { nombre: undefined }, 'nombre', 'Falta el nombre del producto.'],
    ['con el nombre en blanco', { nombre: '   ' }, 'nombre', 'Falta el nombre del producto.'],
    ['sin fotos', { fotos: [] }, 'fotos', 'Falta al menos una foto.'],
    ['sin precio', { precio: undefined }, 'precio', 'Falta el precio.'],
    ['sin oferta', { oferta: '' }, 'oferta', 'Falta la oferta.']
  ])('%s no guarda', async (_caso, cambio, campo, mensaje) => {
    const base = falso()
    const id = randomUUID()
    await expect(
      crearProducto(base.almacen, usuario, { ...ficha(id, [base.subir(id)]), ...cambio })
    ).rejects.toMatchObject({ codigo: 'VALIDACION', campos: { [campo]: mensaje } })
    expect(base.filas.size).toBe(0)
  })

  it('no acepta 9 fotos', async () => {
    const base = falso()
    const id = randomUUID()
    const fotos = Array.from({ length: 9 }, () => base.subir(id))
    await expect(crearProducto(base.almacen, usuario, ficha(id, fotos))).rejects.toMatchObject({
      codigo: 'VALIDACION'
    })
  })

  it('no acepta rutas fuera de la carpeta del producto, ni las toca', async () => {
    const base = falso()
    const id = randomUUID()
    for (const ruta of [`${randomUUID()}/${id}/${randomUUID()}.jpg`, `${usuario}/${id}/../x.jpg`]) {
      await expect(crearProducto(base.almacen, usuario, ficha(id, [ruta]))).rejects.toMatchObject({
        codigo: 'VALIDACION'
      })
    }
    expect([...base.leidas, ...base.quitadas]).toEqual([])
  })
})

describe('PROD-003: archivos que no sirven', () => {
  it.each([
    ['no es una imagen', texto, 1000, /JPG, PNG ni WebP/],
    ['pesa más de 10 MB', jpg, MAX_BYTES_FOTO + 1, /10 MB/]
  ])('si %s lo rechaza y lo borra', async (_caso, inicio, bytes, mensaje) => {
    const base = falso()
    const id = randomUUID()
    const buena = base.subir(id)
    const mala = base.subir(id, inicio, bytes)
    await expect(crearProducto(base.almacen, usuario, ficha(id, [buena, mala]))).rejects.toMatchObject({
      codigo: 'VALIDACION',
      campos: { 'fotos.1': expect.stringMatching(mensaje) }
    })
    expect(base.quitadas).toEqual([mala])
    expect(base.filas.size).toBe(0)
  })

  it('una foto que nunca se subió pide subirla de nuevo', async () => {
    const base = falso()
    const id = randomUUID()
    const fotos = [`${usuario}/${id}/${randomUUID()}.png`]
    await expect(crearProducto(base.almacen, usuario, ficha(id, fotos))).rejects.toMatchObject({
      codigo: 'VALIDACION',
      campos: { 'fotos.0': expect.stringMatching(/de nuevo/) }
    })
  })

  it('no firma la subida de otro tipo ni de más de 10 MB', async () => {
    const base = falso()
    const producto_id = randomUUID()
    for (const cambio of [{ tipo: 'image/gif' }, { bytes: MAX_BYTES_FOTO + 1 }, { bytes: 0 }]) {
      await expect(
        prepararSubida(base.almacen, usuario, { producto_id, tipo: 'image/png', bytes: 10, ...cambio })
      ).rejects.toMatchObject({ codigo: 'VALIDACION' })
    }
    const { ruta, token } = await prepararSubida(base.almacen, usuario, {
      producto_id,
      tipo: 'image/webp',
      bytes: MAX_BYTES_FOTO
    })
    expect(ruta).toMatch(new RegExp(`^${usuario}/${producto_id}/[0-9a-f-]{36}\\.webp$`))
    expect(token).toBe('firma')
  })
})

describe('editar y borrar', () => {
  async function conProducto() {
    const base = falso()
    const id = randomUUID()
    const datos = ficha(id, [base.subir(id)])
    await crearProducto(base.almacen, usuario, datos)
    base.leidas.length = 0
    return { base, id, datos }
  }

  it('al editar solo revisa las fotos nuevas', async () => {
    const { base, id, datos } = await conProducto()
    const nueva = base.subir(id)
    const editado = await actualizarProducto(base.almacen, usuario, id, {
      ...datos,
      nombre: 'Termo 1L',
      fotos: [...datos.fotos, nueva]
    })
    expect(editado.nombre).toBe('Termo 1L')
    expect(base.leidas).toEqual([nueva])
  })

  it('PROD-007: con anuncios en marcha responde 409 y no lo borra', async () => {
    const { base, id } = await conProducto()
    base.ponerEnMarcha()
    await expect(borrarProducto(base.almacen, usuario, id)).rejects.toMatchObject({
      codigo: 'CONFLICTO',
      message: expect.stringMatching(/en marcha/)
    })
    expect(base.filas.get(id)?.borrado_en).toBeNull()
  })

  it('borrado es suave, y después no se puede editar', async () => {
    const { base, id, datos } = await conProducto()
    await borrarProducto(base.almacen, usuario, id)
    expect(base.filas.get(id)?.borrado_en).toBeTruthy()
    await expect(actualizarProducto(base.almacen, usuario, id, datos)).rejects.toMatchObject({
      codigo: 'CONFLICTO'
    })
  })

  it.each(['no-es-un-id', randomUUID()])('el id %s que no es suyo responde 404', async (id) => {
    const { base, datos } = await conProducto()
    await expect(borrarProducto(base.almacen, usuario, id)).rejects.toMatchObject({ codigo: 'NO_ENCONTRADO' })
    await expect(actualizarProducto(base.almacen, usuario, id, datos)).rejects.toMatchObject({
      codigo: 'NO_ENCONTRADO'
    })
  })
})

describe('límite de uso por minuto', () => {
  it('la petición N+1 recibe LIMITE y al minuto vuelve a pasar', () => {
    const clave = randomUUID()
    contarUso(clave, 2, 0)
    contarUso(clave, 2, 1)
    expect(() => contarUso(clave, 2, 2)).toThrow(expect.objectContaining({ codigo: 'LIMITE' }))
    expect(() => contarUso(clave, 2, 60_000)).not.toThrow()
  })
})
