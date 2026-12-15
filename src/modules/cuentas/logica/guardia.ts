// AUTH-003 y AUTH-004: JWT válido y correo verificado en CORREOS_PERMITIDOS.
import type { RequestHandler, Response } from 'express'
import { correoPermitido, leerEnvServidor } from '../../../shared/env.server'
import { ErrorApi } from '../../../shared/errores'
import { crearAutenticador, type Autenticador } from '../datos/sesion'

export type Sesion = { usuarioId: string; correo: string }

const sinSesion = () => new ErrorApi('NO_AUTENTICADO', 'Vuelve a entrar para continuar.')
const sinInvitacion = () => new ErrorApi('SIN_PERMISO', 'Esta cuenta no está invitada')

export async function verificarSesion(
  cabecera: string | undefined,
  env: { CORREOS_PERMITIDOS: string[] },
  autenticador: Autenticador
): Promise<Sesion> {
  const token = /^Bearer (\S+)$/i.exec(cabecera ?? '')?.[1]
  if (!token) throw sinSesion()

  const claims = await autenticador.leerClaims(token)
  if (!claims?.sub || claims.role !== 'authenticated' || claims.is_anonymous) throw sinSesion()

  const correo = claims.email?.toLowerCase()
  if (!correo || !correoPermitido(env, correo)) throw sinInvitacion()
  // El claim no dice si el correo se confirmó (user_metadata lo escribe el usuario).
  if ((await autenticador.leerCorreoVerificado(token))?.toLowerCase() !== correo) throw sinInvitacion()

  return { usuarioId: claims.sub, correo }
}

let conexion: { env: ReturnType<typeof leerEnvServidor>; autenticador: Autenticador } | undefined

// Las variables se leen con la primera petición: la app arranca y /api/salud responde sin ellas.
function conectar() {
  if (!conexion) {
    const env = leerEnvServidor()
    conexion = { env, autenticador: crearAutenticador(env.VITE_SUPABASE_URL, env.SUPABASE_SECRET_KEY) }
  }
  return conexion
}

export const guardia: RequestHandler = async (req, res, next) => {
  // Las rutas de cron no traen sesión: cada una comprueba CRON_SECRET.
  if (req.path.startsWith('/cron/')) return next()
  const { env, autenticador } = conectar()
  res.locals.sesion = await verificarSesion(req.headers.authorization, env, autenticador)
  next()
}

export function sesionDe(res: Response): Sesion {
  const sesion = res.locals.sesion as Sesion | undefined
  if (!sesion) throw new Error('La ruta no pasó por la guardia')
  return sesion
}

/** El único usuario_id válido: el del token. */
export const usuarioDe = (res: Response) => sesionDe(res).usuarioId
