// Única puerta del navegador a Supabase. Lee con RLS; las escrituras van por la API (pedirApi).
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { ErrorApi, type SobreError } from './errores'
import type { Database } from './supabase-tipos'

export type { Session } from '@supabase/supabase-js'

let cliente: SupabaseClient<Database> | undefined

// Se crea al primer uso: importar este archivo no exige las variables de entorno.
export function base() {
  if (!cliente) {
    // Sin leerEnvCliente a propósito: zod suma 22 KB gzip al JS inicial (presupuesto de DESIGN.md).
    const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: clave } = import.meta.env
    if (!url || !clave) throw new Error('Faltan VITE_SUPABASE_URL o VITE_SUPABASE_PUBLISHABLE_KEY')
    // PKCE: el enlace del correo solo abre sesión en el navegador que lo pidió.
    cliente = createClient<Database>(url, clave, {
      auth: { flowType: 'pkce' }
    })
  }
  return cliente
}

/** Llama a `/api` con la sesión actual. Un fallo sale como `ErrorApi`, con su código y sus campos. */
export async function pedirApi<T>(
  ruta: string,
  { metodo = 'GET', cuerpo }: { metodo?: string; cuerpo?: unknown } = {}
): Promise<T> {
  const { data } = await base().auth.getSession()
  const res = await fetch(`/api${ruta}`, {
    method: metodo,
    headers: {
      authorization: `Bearer ${data.session?.access_token ?? ''}`,
      ...(cuerpo === undefined ? {} : { 'content-type': 'application/json' })
    },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(310_000) // escribir el guion puede tardar hasta 300 s
  })
  if (res.status === 204) return undefined as T
  const respuesta: unknown = await res.json().catch(() => null)
  if (!res.ok) {
    const error = (respuesta as SobreError | null)?.error
    throw new ErrorApi(error?.codigo ?? 'INTERNO', error?.mensaje ?? `Respuesta ${res.status}`, error?.campos)
  }
  return respuesta as T
}
