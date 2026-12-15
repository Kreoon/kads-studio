import { spawn, type ChildProcess } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { setTimeout as esperar } from 'node:timers/promises'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// Arranca el servidor de desarrollo real: Vite + Nitro + Workflow con su mundo local.
let servidor: ChildProcess
let base: string
let salida = ''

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

const pedir = (ruta: string) =>
  fetch(base + ruta, { headers: { accept: 'text/html,application/json' }, signal: AbortSignal.timeout(30_000) })

beforeAll(async () => {
  const puerto = await puertoLibre()
  base = `http://127.0.0.1:${puerto}`
  const env = { ...process.env }
  delete env.VITEST
  delete env.NODE_ENV
  servidor = spawn(
    process.execPath,
    // --bypass-lock: la prueba corre aunque haya un `npm run dev` abierto en el mismo proyecto.
    ['node_modules/vite/bin/vite.js', '--port', String(puerto), '--host', '127.0.0.1', '--strictPort', '--bypass-lock'],
    { env, detached: true, stdio: 'pipe' }
  )
  servidor.stdout?.on('data', (d) => (salida += d))
  servidor.stderr?.on('data', (d) => (salida += d))

  for (let intento = 0; intento < 120; intento++) {
    if (servidor.exitCode !== null) break
    try {
      await pedir('/')
      return
    } catch {
      await esperar(500)
    }
  }
  throw new Error(`El servidor no arrancó:\n${salida}`)
}, 90_000)

// Se espera al cierre: si la prueba sale antes, el servidor queda huérfano y consumiendo CPU.
afterAll(async () => {
  if (!servidor?.pid || servidor.exitCode !== null || servidor.signalCode !== null) return
  const cerrado = once(servidor, 'exit')
  const grupo = -servidor.pid
  const forzar = setTimeout(() => process.kill(grupo, 'SIGKILL'), 8_000)
  process.kill(grupo, 'SIGINT')
  await cerrado
  clearTimeout(forzar)
}, 15_000)

describe('prototipo: pantalla, API y workflow', () => {
  it('la raíz muestra la pantalla de la app', async () => {
    const res = await pedir('/')
    expect(res.status).toBe(200)
    expect(await res.text()).toContain('<h1>Kads Studio</h1>')
  }, 40_000)

  it('GET /api/salud responde 200 {"ok":true} tras completar el workflow', async () => {
    const res = await pedir('/api/salud')
    const cuerpo = await res.text()
    expect(res.status, `${cuerpo}\n${salida}`).toBe(200)
    // El cuerpo es el resultado del paso: solo existe si el workflow terminó.
    expect(JSON.parse(cuerpo)).toEqual({ ok: true })
  }, 40_000)

  it('una ruta /api desconocida sin sesión responde 401 y no la pantalla', async () => {
    const res = await pedir('/api/no-existe')
    expect(res.status).toBe(401)
    expect(await res.text()).not.toContain('Kads Studio')
  }, 40_000)

  it('un cuerpo que no es JSON válido responde 400 con el sobre de error', async () => {
    const res = await fetch(base + '/api/no-existe', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{roto',
      signal: AbortSignal.timeout(30_000)
    })
    expect(res.status).toBe(400)
    expect(await res.json()).toMatchObject({ error: { codigo: 'VALIDACION' } })
  }, 40_000)
})
