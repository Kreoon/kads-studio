import { randomUUID } from 'node:crypto'
import { loadEnv } from 'vite'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { pagar, type Paso } from '../../src/modules/aprobaciones/index.server'

// APR-007 contra la Supabase de pruebas de .env.local: 1 USD aprobado, margen hasta 1,10.
Object.assign(process.env, { ...loadEnv('test', process.cwd(), ''), ...process.env })

// Supabase por HTTP: el SDK solo se importa dentro de datos/.
async function api<T = { id: string }[]>(ruta: string, method = 'GET', cuerpo?: object): Promise<T> {
  const clave = process.env.SUPABASE_SECRET_KEY!
  const res = await fetch(`${process.env.VITE_SUPABASE_URL}/${ruta}`, {
    method,
    headers: {
      apikey: clave,
      authorization: `Bearer ${clave}`,
      'content-type': 'application/json',
      prefer: 'return=representation'
    },
    body: cuerpo && JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(10_000)
  })
  if (!res.ok) throw new Error(`${method} ${ruta.split('?')[0]} respondió ${res.status}`)
  return res.json() as Promise<T>
}

let usuarioId: string
let productoId: string

beforeAll(async () => {
  const usuario = await api<{ id: string }>('auth/v1/admin/users', 'POST', {
    email: `tope-${randomUUID()}@prueba.local`,
    password: randomUUID(),
    email_confirm: true
  })
  usuarioId = usuario.id
  productoId = randomUUID()
  await api('rest/v1/producto', 'POST', {
    id: productoId,
    usuario_id: usuarioId,
    nombre: 'Producto de prueba',
    precio: 10,
    moneda: 'USD',
    pais: 'CO',
    oferta: '2x1',
    fotos: [`${usuarioId}/${productoId}/foto.jpg`]
  })
}, 30_000)

afterAll(async () => {
  await api(`auth/v1/admin/users/${usuarioId}`, 'DELETE')
})

async function anuncio() {
  const [{ id }] = await api('rest/v1/anuncio', 'POST', {
    usuario_id: usuarioId,
    producto_id: productoId,
    estilo: 'ugc',
    estado: 'generando',
    costo_aprobado_microusd: 1_000_000
  })
  await api('rest/v1/aprobacion', 'POST', {
    usuario_id: usuarioId,
    anuncio_id: id,
    motivo: 'generacion_inicial',
    costo_estimado_microusd: 1_000_000,
    incremento_microusd: 0, // no suma a los topes de otras pruebas
    desglose: {},
    decision: 'aprobada',
    decidida_en: new Date().toISOString()
  })
  return id
}

const paso = (anuncioId: string, intento: number): Paso => ({
  usuarioId,
  anuncioId,
  proveedor: 'apimart',
  concepto: 'video',
  modelo: 'modelo-de-prueba',
  clavePaso: `${anuncioId}:${anuncioId}:video:modelo-de-prueba:${intento}`
})

const llamadaBuena = () => vi.fn(async () => ({ resultado: {} }))

const filas = (anuncioId: string) => api(`rest/v1/gasto?anuncio_id=eq.${anuncioId}&select=id`)

describe('APR-007: el margen del 10 %', () => {
  it('cobra hasta el 10 % de más y el siguiente no lo hace', async () => {
    const id = await anuncio()
    const llamada = llamadaBuena()

    expect(await pagar(paso(id, 1), 1_000_000, llamada)).toMatchObject({ estado: 'confirmado' })
    expect(await pagar(paso(id, 2), 100_000, llamada)).toMatchObject({ estado: 'confirmado' })
    expect(await pagar(paso(id, 3), 1, llamada)).toEqual({
      estado: 'sobrecosto',
      contadoMicrousd: 1_100_000,
      limiteMicrousd: 1_100_000
    })

    expect(llamada).toHaveBeenCalledTimes(2)
    expect(await filas(id)).toHaveLength(2)
  })

  it('un cobro dudoso sigue contando', async () => {
    const id = await anuncio()
    await pagar(paso(id, 1), 1_000_000, async () => {
      throw new Error('se cortó la conexión')
    })
    const llamada = llamadaBuena()

    expect(await pagar(paso(id, 2), 200_000, llamada)).toMatchObject({ estado: 'sobrecosto' })
    expect(llamada).not.toHaveBeenCalled()
  })

  it('también con escenas en paralelo', async () => {
    const id = await anuncio()
    const llamada = llamadaBuena()

    const pagos = await Promise.all([1, 2, 3, 4, 5].map((n) => pagar(paso(id, n), 300_000, llamada)))

    expect(pagos.filter((p) => p.estado === 'confirmado')).toHaveLength(3)
    expect(pagos.filter((p) => p.estado === 'sobrecosto')).toHaveLength(2)
    expect(llamada).toHaveBeenCalledTimes(3)
    expect(await filas(id)).toHaveLength(3)
  })
})
