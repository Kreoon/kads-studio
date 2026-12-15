// Lo único que cuentas le pregunta a Supabase Auth.
import { createClient } from '@supabase/supabase-js'

export type Claims = { sub?: string; email?: string; role?: string; is_anonymous?: boolean }

export type Autenticador = {
  /** null si el JWT no es válido. */
  leerClaims(token: string): Promise<Claims | null>
  /** El correo de la cuenta, solo si Supabase lo tiene confirmado. */
  leerCorreoVerificado(token: string): Promise<string | null>
}

export function crearAutenticador(url: string, claveSecreta: string): Autenticador {
  const { auth } = createClient(url, claveSecreta, {
    auth: { persistSession: false, autoRefreshToken: false }
  })

  // Auth caído no es «sesión inválida»: debe salir como 500 y no sacar a la persona.
  const siRespondio = (error: { name: string } | null) => {
    if (error?.name === 'AuthRetryableFetchError') throw error
    return !error
  }

  return {
    async leerClaims(token) {
      try {
        const { data, error } = await auth.getClaims(token)
        return siRespondio(error) ? (data?.claims ?? null) : null
      } catch (error) {
        // Un token mal formado puede lanzar en vez de devolver el error.
        if (error instanceof SyntaxError) return null
        throw error
      }
    },
    async leerCorreoVerificado(token) {
      const { data, error } = await auth.getUser(token)
      if (!siRespondio(error)) return null
      return data.user?.email_confirmed_at ? (data.user.email ?? null) : null
    }
  }
}
