// Sesión de prueba para las pruebas de API y de navegador: cuenta con contraseña en la Supabase de
// PRUEBAS, sin Google ni correo. Si las variables no son claramente de pruebas, falla antes de tocar
// la red.
import { createHmac } from 'node:crypto'
import { loadEnv } from 'vite'

export type Variables = Record<string, string | undefined>

export type SesionDePrueba = {
  correo: string
  usuarioId: string
  /** Va en `Authorization: Bearer <token>`. */
  token: string
  /** La respuesta completa de Auth: lo que supabase-js guarda en el navegador. */
  sesion: { access_token: string; refresh_token: string; expires_at: number; user: { id: string; email: string } }
}

// Solo estas cuentas: cambiarle la contraseña a una cuenta real no se puede deshacer.
const DOMINIO = '@prueba.local'

/** .env.local, y por encima lo que ya esté en el entorno. */
export const variablesDePrueba = (): Variables => ({ ...loadEnv('test', process.cwd(), ''), ...process.env })

const negar = (motivo: string) => {
  throw new Error(`Sesión de prueba: se niega, ${motivo}.`)
}

// Es de pruebas la Supabase local o el mismo proyecto de DB_PRUEBAS_URL. Todo lo demás, no.
function esBaseDePruebas(url: string, baseDePruebas: string | undefined) {
  const { hostname } = new URL(url)
  if (['127.0.0.1', 'localhost'].includes(hostname)) return true
  const proyecto = /^([a-z0-9]+)\.supabase\.co$/.exec(hostname)?.[1]
  if (!proyecto || !baseDePruebas) return false
  const db = new URL(baseDePruebas)
  return db.username === `postgres.${proyecto}` || db.hostname === `db.${proyecto}.supabase.co`
}

export function exigirPruebas(env: Variables) {
  const url = env.VITE_SUPABASE_URL
  const secreta = env.SUPABASE_SECRET_KEY
  if (!url || !secreta) {
    throw new Error('Sesión de prueba: faltan VITE_SUPABASE_URL o SUPABASE_SECRET_KEY en .env.local')
  }
  if (env.VERCEL_ENV === 'production') negar('VERCEL_ENV es production')
  if (env.MODO_PRUEBA !== '1') negar('MODO_PRUEBA no es 1')
  if (!esBaseDePruebas(url, env.DB_PRUEBAS_URL)) negar('VITE_SUPABASE_URL no es la base de pruebas')
  return { url, secreta }
}

/** Sin `correo`, usa la primera cuenta de prueba de CORREOS_PERMITIDOS. */
export async function crearSesionDePrueba(
  correo?: string,
  env: Variables = variablesDePrueba()
): Promise<SesionDePrueba> {
  const { url, secreta } = exigirPruebas(env)
  const permitidos = (env.CORREOS_PERMITIDOS ?? '').split(',').map((c) => c.trim().toLowerCase())
  const email = (correo ?? permitidos.find((c) => c.endsWith(DOMINIO)))?.toLowerCase()
  if (!email || !permitidos.includes(email)) {
    throw new Error(`Sesión de prueba: la cuenta ${DOMINIO} debe estar en CORREOS_PERMITIDOS`)
  }
  if (!email.endsWith(DOMINIO)) negar(`la cuenta no termina en ${DOMINIO}`)

  // Se deriva de la clave secreta: es la misma en cada corrida y no se guarda en ningún archivo.
  const password = createHmac('sha256', secreta).update(`sesion-de-prueba:${email}`).digest('base64url')

  const auth = (ruta: string, method: string, cuerpo?: object) =>
    fetch(`${url}/auth/v1/${ruta}`, {
      method,
      headers: { apikey: secreta, authorization: `Bearer ${secreta}`, 'content-type': 'application/json' },
      body: cuerpo && JSON.stringify(cuerpo),
      signal: AbortSignal.timeout(10_000)
    })
  const entrar = () => auth('token?grant_type=password', 'POST', { email, password })
  const fallo = (paso: string, estado: number) => new Error(`Sesión de prueba: ${paso} respondió ${estado}`)

  let res = await entrar()
  if (res.status === 400) {
    const alta = await auth('admin/users', 'POST', { email, password, email_confirm: true })
    // Si la cuenta ya existía, o la creó otra prueba a la vez, primero se intenta entrar.
    res = await entrar()
    if (res.status === 400 && !alta.ok) {
      // Existe con otra contraseña (cambió la clave secreta): se le pone la de ahora.
      const lista = await auth('admin/users?per_page=1000', 'GET')
      if (!lista.ok) throw fallo('la lista de cuentas', lista.status)
      const { users } = (await lista.json()) as { users: { id: string; email: string }[] }
      const id = users.find((u) => u.email === email)?.id
      if (!id) throw fallo('el alta', alta.status)
      const cambio = await auth(`admin/users/${id}`, 'PUT', { password, email_confirm: true })
      if (!cambio.ok) throw fallo('el cambio de contraseña', cambio.status)
      res = await entrar()
    }
  }
  if (!res.ok) throw fallo('el inicio de sesión', res.status)

  const sesion = (await res.json()) as SesionDePrueba['sesion']
  return { correo: email, usuarioId: sesion.user.id, token: sesion.access_token, sesion }
}
