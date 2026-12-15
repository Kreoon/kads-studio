// Ayuda de las pruebas de generación: una cuenta con su producto (con foto) y anuncios en `generando`
// con el «sí» ya registrado, contra la Supabase de pruebas de .env.local.
import { randomUUID } from 'node:crypto'
import type { Generacion } from '../../src/modules/generacion/index.server'

export type EscenaNueva = { prompt: string; texto_voz: string; efecto_sonido: string | null }

export type Cuenta = Awaited<ReturnType<typeof crearCuenta>>

// Supabase por HTTP: el SDK solo se importa dentro de datos/.
const pedir = (ruta: string, init: RequestInit = {}) => {
  const clave = process.env.SUPABASE_SECRET_KEY!
  return fetch(`${process.env.VITE_SUPABASE_URL}/${ruta}`, {
    ...init,
    headers: { apikey: clave, authorization: `Bearer ${clave}`, prefer: 'return=representation', ...init.headers },
    signal: AbortSignal.timeout(20_000)
  })
}

async function api<T = Record<string, unknown>[]>(ruta: string, method = 'GET', cuerpo?: object): Promise<T> {
  const res = await pedir(ruta, {
    method,
    headers: { 'content-type': 'application/json' },
    body: cuerpo && JSON.stringify(cuerpo)
  })
  if (!res.ok) throw new Error(`${method} ${ruta.split('?')[0]} respondió ${res.status}: ${await res.text()}`)
  const texto = await res.text()
  return (texto ? JSON.parse(texto) : null) as T
}

export async function crearCuenta(nombre: string) {
  const { id: usuarioId } = await api<{ id: string }>('auth/v1/admin/users', 'POST', {
    email: `${nombre}-${randomUUID()}@prueba.local`,
    password: randomUUID(),
    email_confirm: true
  })
  const productoId = randomUUID()
  const foto = `${usuarioId}/${productoId}/foto.jpg`
  const subida = await pedir(`storage/v1/object/fotos/${foto}`, {
    method: 'POST',
    headers: { 'content-type': 'image/jpeg' },
    body: new Uint8Array([0xff, 0xd8, 0xff, 0xd9])
  })
  if (!subida.ok) throw new Error(`subir la foto respondió ${subida.status}`)
  await api('rest/v1/producto', 'POST', {
    id: productoId,
    usuario_id: usuarioId,
    nombre: 'Producto de prueba',
    precio: 10,
    moneda: 'USD',
    pais: 'CO',
    oferta: '2x1',
    fotos: [foto]
  })
  const anuncios: string[] = []

  /** Un «sí» ya registrado, como lo deja decidir_aprobacion. */
  async function aprobar(anuncioId: string, total: number, motivo = 'generacion_inicial', desglose: object = {}) {
    await api('rest/v1/aprobacion', 'POST', {
      usuario_id: usuarioId,
      anuncio_id: anuncioId,
      motivo,
      costo_estimado_microusd: total,
      incremento_microusd: 0, // no suma a los topes de otras pruebas
      desglose,
      decision: 'aprobada',
      decidida_en: new Date().toISOString()
    })
    await api(`rest/v1/anuncio?id=eq.${anuncioId}`, 'PATCH', { estado: 'generando', costo_aprobado_microusd: total })
  }

  /** Un anuncio generando, con sus escenas y su «sí» de generación. */
  async function anuncio(escenas: EscenaNueva[], { estilo = 'ugc', aprobado = 100_000_000 } = {}) {
    const [{ id }] = await api<{ id: string }[]>('rest/v1/anuncio', 'POST', {
      usuario_id: usuarioId,
      producto_id: productoId,
      estilo
    })
    await api(
      'rest/v1/escena',
      'POST',
      escenas.map((e, i) => ({ ...e, usuario_id: usuarioId, anuncio_id: id, orden: i + 1 }))
    )
    await aprobar(id, aprobado)
    anuncios.push(id)
    return id
  }

  /** Los archivos de un anuncio en un bucket. */
  async function archivos(bucket: string, anuncioId: string): Promise<string[]> {
    const lista = await api<{ name: string }[]>(`storage/v1/object/list/${bucket}`, 'POST', {
      prefix: `${usuarioId}/${anuncioId}/`,
      limit: 100
    })
    return lista.map((archivo) => archivo.name).sort()
  }

  async function borrar() {
    for (const id of anuncios) {
      for (const bucket of ['clips', 'audios']) {
        for (const nombre of await archivos(bucket, id)) {
          await pedir(`storage/v1/object/${bucket}/${usuarioId}/${id}/${nombre}`, { method: 'DELETE' })
        }
      }
    }
    await pedir(`storage/v1/object/fotos/${foto}`, { method: 'DELETE' })
    await api(`auth/v1/admin/users/${usuarioId}`, 'DELETE')
  }

  return { usuarioId, api, aprobar, anuncio, archivos, borrar }
}

/** Lo que hará el workflow, sin dormir. */
export async function hastaElFinal(avanzar: () => Promise<Generacion>, vueltas = 40): Promise<Generacion> {
  for (let i = 0; i < vueltas; i++) {
    const resultado = await avanzar()
    if (resultado.estado !== 'generando') return resultado
  }
  throw new Error('La generación no terminó')
}
