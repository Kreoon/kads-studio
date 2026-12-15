// GUI-001 y GUI-010, y el recorrido completo por HTTP contra el servidor de desarrollo real.
import { spawn, type ChildProcess } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { setTimeout as esperar } from 'node:timers/promises'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { crearSesionDePrueba, exigirPruebas, variablesDePrueba, type SesionDePrueba } from './sesion'

// Cuentas propias de esta corrida: al borrarlas se va todo lo suyo.
const correos = [`anuncios-a-${randomUUID()}@prueba.local`, `anuncios-b-${randomUUID()}@prueba.local`]
const env = { ...variablesDePrueba(), CORREOS_PERMITIDOS: correos.join(',') }
const { url: supabase, secreta } = exigirPruebas(env)

let servidor: ChildProcess
let base: string
let salida = ''
let ana: SesionDePrueba
let beto: SesionDePrueba
const producto = randomUUID()

// En el nodo de desarrollo solo se puede conectar a los puertos locales 48000-48999.
async function puertoLibre() {
  for (;;) {
    const puerto = 48000 + Math.floor(Math.random() * 1000)
    const sonda = createServer().listen(puerto, '127.0.0.1')
    try {
      await once(sonda, 'listening')
      sonda.close()
      return puerto
    } catch {
      // ocupado: se prueba otro
    }
  }
}

const api = (quien: SesionDePrueba, method: string, ruta: string, cuerpo?: object) =>
  fetch(base + ruta, {
    method,
    headers: { authorization: `Bearer ${quien.token}`, 'content-type': 'application/json' },
    body: cuerpo && JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(30_000)
  })

const directo = (ruta: string, method = 'GET', cuerpo?: object) =>
  fetch(supabase + ruta, {
    method,
    headers: { apikey: secreta, authorization: `Bearer ${secreta}`, 'content-type': 'application/json' },
    body: cuerpo && JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(10_000)
  })

const anunciosDe = async (quien: SesionDePrueba) =>
  (await (await directo(`/rest/v1/anuncio?usuario_id=eq.${quien.usuarioId}`)).json()) as { id: string }[]

beforeAll(async () => {
  ana = await crearSesionDePrueba(correos[0], env)
  beto = await crearSesionDePrueba(correos[1], env)
  const alta = await directo('/rest/v1/producto', 'POST', {
    id: producto,
    usuario_id: ana.usuarioId,
    nombre: 'Termo',
    precio: 59900,
    moneda: 'COP',
    pais: 'CO',
    oferta: '2x1',
    fotos: [`${ana.usuarioId}/${producto}/foto.jpg`]
  })
  expect(alta.ok).toBe(true)

  const puerto = await puertoLibre()
  base = `http://127.0.0.1:${puerto}`
  const delServidor: NodeJS.ProcessEnv = {
    ...process.env,
    MODO_PRUEBA: '1',
    CORREOS_PERMITIDOS: env.CORREOS_PERMITIDOS
  }
  delete delServidor.VITEST
  delete delServidor.NODE_ENV
  servidor = spawn(
    process.execPath,
    ['node_modules/vite/bin/vite.js', '--port', String(puerto), '--host', '127.0.0.1', '--strictPort', '--bypass-lock'],
    { env: delServidor, detached: true, stdio: 'pipe' }
  )
  servidor.stdout?.on('data', (d) => (salida += d))
  servidor.stderr?.on('data', (d) => (salida += d))

  for (let intento = 0; intento < 120; intento++) {
    if (servidor.exitCode !== null) break
    try {
      await fetch(base + '/')
      return
    } catch {
      await esperar(500)
    }
  }
  throw new Error(`El servidor no arrancó:\n${salida}`)
}, 90_000)

afterAll(async () => {
  for (const quien of [ana, beto]) {
    if (quien) await directo(`/auth/v1/admin/users/${quien.usuarioId}`, 'DELETE')
  }
  if (!servidor?.pid || servidor.exitCode !== null || servidor.signalCode !== null) return
  const cerrado = once(servidor, 'exit')
  const grupo = -servidor.pid
  const forzar = setTimeout(() => process.kill(grupo, 'SIGKILL'), 8_000)
  process.kill(grupo, 'SIGINT')
  await cerrado
  clearTimeout(forzar)
}, 20_000)

describe('GUI-001 y GUI-010: crear el anuncio', () => {
  it('un estilo que no existe o sin guía responde 400 y no crea nada', async () => {
    for (const estilo of ['novela', 'realista_narrador', 'esqueleto', undefined]) {
      const res = await api(ana, 'POST', '/api/anuncios', { id: randomUUID(), producto_id: producto, estilo })
      expect(res.status, salida).toBe(400)
      expect((await res.json()).error.codigo).toBe('VALIDACION')
    }
    expect(await anunciosDe(ana)).toEqual([])
  }, 60_000)

  it('con UGC crea en borrador, una sola vez por id, y solo para el dueño del producto', async () => {
    const id = randomUUID()
    const pedido = { id, producto_id: producto, estilo: 'ugc' }
    const res = await api(ana, 'POST', '/api/anuncios', pedido)
    expect(res.status, salida).toBe(201)
    expect(await res.json()).toMatchObject({ id, producto_id: producto, estilo: 'ugc', estado: 'borrador' })
    expect((await api(ana, 'POST', '/api/anuncios', pedido)).status).toBe(201)
    expect((await api(beto, 'POST', '/api/anuncios', { ...pedido, id: randomUUID() })).status).toBe(404)
    expect((await api(beto, 'POST', '/api/anuncios', pedido)).status).toBe(404)
    expect((await api(beto, 'GET', `/api/anuncios/${id}/guion/cotizacion?modelo=claude`)).status).toBe(404)
    expect(await anunciosDe(ana)).toHaveLength(1)
    expect(await anunciosDe(beto)).toEqual([])
  })
})

describe('de punta a punta en modo prueba', () => {
  it('cotiza, escribe el guion, edita una escena y deja el «sí» de generación pendiente', async () => {
    const id = randomUUID()
    await api(ana, 'POST', '/api/anuncios', { id, producto_id: producto, estilo: 'ugc' })
    const cotizacion = await api(ana, 'GET', `/api/anuncios/${id}/guion/cotizacion?modelo=claude`)
    expect(cotizacion.status, salida).toBe(200)
    const { maximo_microusd } = (await cotizacion.json()) as { maximo_microusd: number }

    const res = await api(ana, 'POST', `/api/anuncios/${id}/guion`, {
      modelo: 'claude',
      maximo_mostrado_microusd: maximo_microusd
    })
    const guion = await res.json()
    expect(res.status, `${JSON.stringify(guion)}\n${salida}`).toBe(200)
    expect(guion.anuncio).toMatchObject({ estado: 'por_aprobar', modelo_guion: 'claude' })
    expect(guion.escenas).toHaveLength(9)
    expect(guion.aprobacion).toMatchObject({ motivo: 'generacion_inicial', decision: 'pendiente' })
    expect(guion.aprobacion).not.toHaveProperty('hook_token')

    const texto = `${guion.escenas[0].texto_voz} Hoy.`
    const editada = await api(ana, 'PUT', `/api/anuncios/${id}/escenas/1`, { texto_voz: texto })
    const cuerpo = await editada.json()
    expect(editada.status, salida).toBe(200)
    expect(cuerpo.escena.texto_voz).toBe(texto)
    expect(cuerpo.aprobacion.id).toBe(guion.aprobacion.id)
    expect(cuerpo.aprobacion.costo_estimado_microusd).toBeGreaterThan(guion.aprobacion.costo_estimado_microusd)
    expect((await api(beto, 'PUT', `/api/anuncios/${id}/escenas/1`, { texto_voz: texto })).status).toBe(404)
  }, 60_000)
})
