// Pruebas de navegador con la sesión ya iniciada: importa `test` y `expect` desde aquí.
// La cuenta y la negativa en producción viven en ../api/sesion.
import { test as base } from '@playwright/test'
import { crearSesionDePrueba, variablesDePrueba, type SesionDePrueba } from '../api/sesion'

export { expect } from '@playwright/test'

export const test = base.extend<{ sesion: SesionDePrueba }>({
  sesion: async ({ baseURL }, use) => {
    if (!baseURL) throw new Error('Falta baseURL en playwright.config.ts')
    await use(await crearSesionDePrueba())
  },
  // La sesión queda donde supabase-js la busca antes de cargar la primera página.
  storageState: async ({ baseURL, sesion }, use) => {
    const proyecto = new URL(variablesDePrueba().VITE_SUPABASE_URL!).hostname.split('.')[0]
    await use({
      cookies: [],
      origins: [
        {
          origin: new URL(baseURL!).origin,
          localStorage: [{ name: `sb-${proyecto}-auth-token`, value: JSON.stringify(sesion.sesion) }]
        }
      ]
    })
  }
})
