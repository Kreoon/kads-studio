import { spawn, type ChildProcess } from 'node:child_process'
import { createHmac, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { setTimeout as esperar } from 'node:timers/promises'
import { loadEnv } from 'vite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// Servidor de desarrollo real contra la Supabase de pruebas de .env.local.
const env = { ...loadEnv('test', process.cwd(), ''), ...process.env }
const supabase = env.VITE_SUPABASE_URL
const invitado = `invitado-${randomUUID()}@prueba.local`
const extrano = `extrano-${randomUUID()}@prueba.local`
const clave = randomUUID()

let servidor: ChildProcess
let base: string
let salida = ''
const creados: string[] = []
let tokenInvitado: string
let tokenExtrano: string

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

async function auth(ruta: string, method: string, cuerpo?: object) {
  const secreta = env.SUPABASE_SECRET_KEY!
  const res = await fetch(`${supabase}/auth/v1/${ruta}`, {
    method,
    headers: { apikey: secreta, authorization: `Bearer ${secreta}`, 'content-type': 'application/json' },
    body: cuerpo && JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(10_000)
  })
  if (!res.ok) throw new Error(`Auth ${method} ${ruta.split('?')[0]} respondió ${res.status}`)
  return res.json()
}

async function entrar(email: string) {
  const usuario = await auth('admin/users', 'POST', { email, password: clave, email_confirm: true })
  creados.push(usuario.id)
  const sesion = await auth('token?grant_type=password', 'POST', { email, password: clave })
  return sesion.access_token as string
}

function firmar(secreto: string, cuerpo: object) {
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const datos = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(cuerpo)}`
  return `${datos}.${createHmac('sha256', secreto).update(datos).digest('base64url')}`
}

const pedir = (ruta: string, authorization?: string) =>
  fetch(base + ruta, {
    headers: authorization ? { authorization } : {},
    signal: AbortSignal.timeout(30_000)
  })

beforeAll(async () => {
  if (!supabase || !env.SUPABASE_SECRET_KEY) throw new Error('Falta la Supabase de pruebas en .env.local')
  tokenInvitado = await entrar(invitado)
  tokenExtrano = await entrar(extrano)

  const puerto = await puertoLibre()
  base = `http://127.0.0.1:${puerto}`
  const delServidor: NodeJS.ProcessEnv = { ...process.env, CORREOS_PERMITIDOS: invitado }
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
      await pedir('/')
      return
    } catch {
      await esperar(500)
    }
  }
  throw new Error(`El servidor no arrancó:\n${salida}`)
}, 90_000)

afterAll(async () => {
  for (const id of creados) await auth(`admin/users/${id}`, 'DELETE')
  if (!servidor?.pid || servidor.exitCode !== null || servidor.signalCode !== null) return
  const cerrado = once(servidor, 'exit')
  const grupo = -servidor.pid
  const forzar = setTimeout(() => process.kill(grupo, 'SIGKILL'), 8_000)
  process.kill(grupo, 'SIGINT')
  await cerrado
  clearTimeout(forzar)
}, 30_000)

describe('AUTH-003: sin JWT válido no se pasa', () => {
  const vencido = () =>
    firmar(env.BASE_JWT_SECRET!, { sub: randomUUID(), email: invitado, role: 'authenticated', exp: 1 })
  const falsificado = () =>
    firmar('otro-secreto', { sub: randomUUID(), email: invitado, role: 'authenticated', exp: 4_000_000_000 })

  it.each([
    ['sin cabecera', () => undefined],
    ['con basura', () => 'Bearer no-es-un-jwt'],
    ['con un JWT vencido', () => `Bearer ${vencido()}`],
    ['con un JWT firmado con otro secreto', () => `Bearer ${falsificado()}`],
    ['con la clave pública', () => `Bearer ${env.VITE_SUPABASE_PUBLISHABLE_KEY}`]
  ])('%s responde 401', async (_caso, cabecera) => {
    const res = await pedir('/api/yo', cabecera())
    expect(res.status, salida).toBe(401)
    expect(await res.json()).toMatchObject({ error: { codigo: 'NO_AUTENTICADO' } })
  }, 40_000)

  it('cubre también las rutas que no existen todavía', async () => {
    expect((await pedir('/api/productos')).status).toBe(401)
  }, 40_000)

  it('deja las rutas de cron a su propia clave', async () => {
    expect((await pedir('/api/cron/no-existe')).status).toBe(404)
  }, 40_000)
})

describe('AUTH-004: invitación', () => {
  it('con sesión invitada, una ruta que no existe responde 404', async () => {
    expect((await pedir('/api/no-existe', `Bearer ${tokenInvitado}`)).status).toBe(404)
  }, 40_000)

  it('una cuenta no invitada recibe 403', async () => {
    const res = await pedir('/api/yo', `Bearer ${tokenExtrano}`)
    expect(res.status, salida).toBe(403)
    expect(await res.json()).toMatchObject({
      error: { codigo: 'SIN_PERMISO', mensaje: 'Esta cuenta no está invitada' }
    })
  }, 40_000)

  it('la cuenta invitada recibe su correo en /api/yo', async () => {
    const res = await pedir('/api/yo', `Bearer ${tokenInvitado}`)
    expect(res.status, salida).toBe(200)
    expect(await res.json()).toEqual({ correo: invitado })
  }, 40_000)
})
