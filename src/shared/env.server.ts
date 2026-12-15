// Variables del servidor (masterplan/seguridad.md). Nunca se importa desde el navegador.
import { z } from 'zod'
import { validarEnv } from './env'

const lista = z
  .string()
  .default('')
  .transform((texto) =>
    texto
      .split(',')
      .map((parte) => parte.trim())
      .filter(Boolean)
  )

const tope = (inicial: number) => z.coerce.number().nonnegative().default(inicial)

const comunes = {
  VITE_SUPABASE_URL: z.url(),
  SUPABASE_SECRET_KEY: z.string(),
  // En Vercel el AI Gateway entra por OIDC, sin clave.
  AI_GATEWAY_API_KEY: z.string().optional(),
  CORREOS_PERMITIDOS: lista.transform((correos) => correos.map((c) => c.toLowerCase())),
  TOPE_DIARIO_USD: tope(20),
  TOPE_MENSUAL_USD: tope(150)
}

const enPrueba = z.object({
  ...comunes,
  MODO_PRUEBA: z.literal('1').default('1'),
  APIMART_API_KEY: z.string().optional(),
  ELEVENLABS_API_KEY: z.string().optional(),
  ELEVENLABS_VOCES: lista,
  CRON_SECRET: z.string().optional()
})

// Con gasto real (MODO_PRUEBA=0) las claves de los proveedores son obligatorias.
const real = z.object({
  ...comunes,
  MODO_PRUEBA: z.literal('0'),
  APIMART_API_KEY: z.string(),
  ELEVENLABS_API_KEY: z.string(),
  ELEVENLABS_VOCES: lista.pipe(z.array(z.string()).min(1)),
  CRON_SECRET: z.string()
})

export function leerEnvServidor(fuente: Record<string, unknown> = process.env) {
  return fuente.MODO_PRUEBA === '0' ? validarEnv(real, fuente) : validarEnv(enPrueba, fuente)
}

export function correoPermitido(
  env: { CORREOS_PERMITIDOS: string[] },
  correo: string
): boolean {
  return env.CORREOS_PERMITIDOS.includes(correo.toLowerCase())
}
