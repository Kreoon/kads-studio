// Variables del navegador (masterplan/seguridad.md). Aquí solo entran las públicas.
import { z } from 'zod'

const esquema = z.object({
  VITE_SUPABASE_URL: z.url(),
  VITE_SUPABASE_PUBLISHABLE_KEY: z.string()
})

// Una variable vacía (como en .env.example) cuenta como que falta.
export function validarEnv<T extends z.ZodType>(
  esquema: T,
  fuente: Record<string, unknown>
): z.output<T> {
  const definidas = Object.fromEntries(Object.entries(fuente).filter(([, valor]) => valor !== ''))
  const resultado = esquema.safeParse(definidas)
  if (resultado.success) return resultado.data
  // Solo nombres: el valor recibido puede ser un secreto.
  const nombres = [...new Set(resultado.error.issues.map((issue) => issue.path.join('.')))]
  throw new Error(`Faltan o no son válidas estas variables de entorno: ${nombres.join(', ')}`)
}

export function leerEnvCliente(fuente: Record<string, unknown> = import.meta.env) {
  return validarEnv(esquema, fuente)
}
