import { randomUUID } from 'node:crypto'
import { loadEnv } from 'vite'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { pagar, SinCobro, type Paso } from '../../src/modules/aprobaciones/index.server'

// Contra la Supabase de pruebas de .env.local. Las llamadas «al proveedor» son funciones falsas.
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
    email: `pago-${randomUUID()}@prueba.local`,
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

/** Un anuncio generando, con un «sí» de 1 USD ya registrado. */
async function paso(): Promise<Paso> {
  const [{ id: anuncioId }] = await api('rest/v1/anuncio', 'POST', {
    usuario_id: usuarioId,
    producto_id: productoId,
    estilo: 'ugc',
    estado: 'generando',
    costo_aprobado_microusd: 1_000_000
  })
  await api('rest/v1/aprobacion', 'POST', {
    usuario_id: usuarioId,
    anuncio_id: anuncioId,
    motivo: 'generacion_inicial',
    costo_estimado_microusd: 1_000_000,
    incremento_microusd: 0, // no suma a los topes de otras pruebas
    desglose: {},
    decision: 'aprobada',
    decidida_en: new Date().toISOString()
  })
  return {
    usuarioId,
    anuncioId,
    proveedor: 'apimart',
    concepto: 'imagen',
    modelo: 'modelo-de-prueba',
    clavePaso: `${anuncioId}:${anuncioId}:imagen:modelo-de-prueba:1`
  }
}

type Fila = { id: string; estado: string; monto_real_microusd: number; id_externo: string }

const filtro = (p: Paso) => `rest/v1/gasto?clave_paso=eq.${encodeURIComponent(p.clavePaso)}`

const fila = async (p: Paso) => (await api<Fila[]>(filtro(p)))[0]

const llamadaBuena = () => vi.fn(async () => ({ resultado: { ruta: 'clips/a.png' } }))

/** Deja la fila como la deja un proceso que murió a mitad de camino. */
async function cortado(p: Paso, cambios: { estado: 'reservado' | 'enviado'; id_externo?: string }) {
  await api('rest/v1/rpc/reservar_gasto', 'POST', {
    p_usuario_id: p.usuarioId,
    p_anuncio_id: p.anuncioId,
    p_proveedor: p.proveedor,
    p_concepto: p.concepto,
    p_modelo: p.modelo,
    p_clave_paso: p.clavePaso,
    p_monto_microusd: 100_000
  })
  await api(filtro(p), 'PATCH', cambios)
}

describe('GEN-002: se registra antes de llamar', () => {
  it('al llamar, la fila ya está enviada con su clave', async () => {
    const p = await paso()
    let alLlamar: string | undefined
    await pagar(p, 100_000, async () => {
      alLlamar = (await fila(p)).estado
      return { resultado: {} }
    })
    expect(alLlamar).toBe('enviado')
  })
})

describe('GEN-003: un paso confirmado no se repite', () => {
  it('devuelve lo guardado sin llamar ni crear otro cobro', async () => {
    const p = await paso()
    const llamada = vi.fn(async () => ({
      resultado: { ruta: 'clips/a.png' },
      montoRealMicrousd: 80_000,
      idExterno: 'tarea-1'
    }))
    const esperado = { estado: 'confirmado', resultado: { ruta: 'clips/a.png' } }

    expect(await pagar(p, 100_000, llamada)).toEqual(esperado)
    expect(await pagar(p, 100_000, llamada)).toEqual(esperado)

    expect(llamada).toHaveBeenCalledTimes(1)
    expect(await fila(p)).toMatchObject({
      estado: 'confirmado',
      monto_real_microusd: 80_000,
      id_externo: 'tarea-1'
    })
  })

  it('una fila reservada que nunca se envió sí se envía', async () => {
    const p = await paso()
    await cortado(p, { estado: 'reservado' })
    const llamada = llamadaBuena()

    expect(await pagar(p, 100_000, llamada)).toMatchObject({ estado: 'confirmado' })
    expect(llamada).toHaveBeenCalledTimes(1)
  })

  it('dos ejecuciones a la vez llaman una sola vez', async () => {
    const p = await paso()
    const llamada = llamadaBuena()

    await Promise.all([pagar(p, 100_000, llamada), pagar(p, 100_000, llamada)])

    expect(llamada).toHaveBeenCalledTimes(1)
    expect((await fila(p)).estado).toBe('confirmado')
  })
})

describe('GEN-004: si no se sabe si llegó, no se reenvía', () => {
  it('una llamada que se corta queda dudosa y la repetición no llama', async () => {
    const p = await paso()
    const llamada = vi.fn(async () => {
      throw new Error('se cortó la conexión')
    })

    const primero = await pagar(p, 100_000, llamada)
    const segundo = await pagar(p, 100_000, llamada)

    expect(primero).toEqual({ estado: 'dudoso', gastoId: (await fila(p)).id })
    expect(segundo).toEqual(primero)
    expect(llamada).toHaveBeenCalledTimes(1)
  })

  it('una fila enviada sin respuesta pasa a dudosa sin llamar', async () => {
    const p = await paso()
    await cortado(p, { estado: 'enviado' })
    const llamada = llamadaBuena()

    expect(await pagar(p, 100_000, llamada)).toMatchObject({ estado: 'dudoso' })
    expect(llamada).not.toHaveBeenCalled()
    expect((await fila(p)).estado).toBe('dudoso')
  })

  it('una fila enviada con id del proveedor sigue en curso', async () => {
    const p = await paso()
    await cortado(p, { estado: 'enviado', id_externo: 'tarea-2' })
    const llamada = llamadaBuena()

    expect(await pagar(p, 100_000, llamada)).toEqual({ estado: 'en_curso', idExterno: 'tarea-2' })
    expect(llamada).not.toHaveBeenCalled()
    expect((await fila(p)).estado).toBe('enviado')
  })

  it('si consta que no se cobró queda fallida y tampoco se repite con la misma clave', async () => {
    const p = await paso()
    const llamada = vi.fn(async () => {
      throw new SinCobro('rechazado_por_el_proveedor')
    })
    const esperado = { estado: 'fallido', errorCodigo: 'rechazado_por_el_proveedor' }

    expect(await pagar(p, 100_000, llamada)).toEqual(esperado)
    expect(await pagar(p, 100_000, llamada)).toEqual(esperado)
    expect(llamada).toHaveBeenCalledTimes(1)
  })
})

describe('sin permiso para gastar', () => {
  it('no llama si el anuncio no está generando', async () => {
    const p = await paso()
    await api(`rest/v1/anuncio?id=eq.${p.anuncioId}`, 'PATCH', { estado: 'por_aprobar' })
    const llamada = llamadaBuena()

    expect(await pagar(p, 100_000, llamada)).toEqual({ estado: 'rechazado', motivo: 'estado_no_admite' })
    expect(llamada).not.toHaveBeenCalled()
  })
})
