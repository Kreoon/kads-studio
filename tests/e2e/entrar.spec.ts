// AUTH-001 y AUTH-005: entrar, rutas protegidas y cuenta no invitada.
import { test as anonimo, type Page } from '@playwright/test'
import { crearSesionDePrueba, variablesDePrueba, type SesionDePrueba } from '../api/sesion'
import { expect, test as conSesion } from './sesion'

const clave = () => `sb-${new URL(variablesDePrueba().VITE_SUPABASE_URL!).hostname.split('.')[0]}-auth-token`

// «Primera vez» y «ya tiene» dependen de lo que otras pruebas hayan creado: se fija la respuesta.
async function conDatos(page: Page, productos: { id: string }[]) {
  await page.route('**/rest/v1/producto?*', (ruta) => ruta.fulfill({ json: productos }))
  await page.route('**/rest/v1/anuncio?*', (ruta) => ruta.fulfill({ json: [] }))
}

const privadas = [
  '/productos',
  '/productos/nuevo',
  '/productos/x',
  '/productos/x/estilo',
  '/anuncios',
  '/anuncios/x',
  '/anuncios/x/guion',
  '/anuncios/x/costo',
  '/anuncios/x/avance'
]

anonimo.describe('sin sesión', () => {
  anonimo('toda ruta privada lleva a Entrar', async ({ page }) => {
    for (const ruta of [...privadas, '/']) {
      await page.goto(ruta)
      await expect(page, ruta).toHaveURL(/\/entrar$/)
    }
    await page.goto('/productos')
    await expect(page.getByText('Entra para seguir.')).toBeVisible()
    await expect(page).toHaveTitle('Entrar · Kads Studio')
    await expect(page.getByRole('button', { name: 'Entrar con Google' })).toBeVisible()
    await expect(page.getByText('Al entrar aceptas que guardemos tu correo')).toBeVisible()
  })

  anonimo('un correo incompleto se dice sin enviar nada', async ({ page }) => {
    await page.goto('/entrar')
    await page.getByLabel('Tu correo').fill('ana@')
    await page.getByRole('button', { name: 'Enviarme el enlace' }).click()
    await expect(page.getByText('Escribe un correo completo, como nombre@correo.com.')).toBeVisible()
  })

  anonimo('pedido el enlace, dice que revise el correo', async ({ page }) => {
    await page.route('**/auth/v1/otp*', (ruta) => ruta.fulfill({ json: {} }))
    await page.goto('/entrar')
    await page.getByLabel('Tu correo').fill('ana@prueba.local')
    await page.getByRole('button', { name: 'Enviarme el enlace' }).click()
    await expect(page.getByText('Enviamos un enlace a ana@prueba.local')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Enviar de nuevo' })).toBeDisabled()
  })

  anonimo('un enlace vencido se dice', async ({ page }) => {
    await page.goto('/entrar?error=access_denied&error_code=otp_expired')
    await expect(page.getByText('Ese enlace ya no sirve. Pide uno nuevo.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Enviarme otro enlace' })).toBeVisible()
  })

  anonimo('en desarrollo se entra con la cuenta de prueba y vuelve a donde estaba', async ({ page }) => {
    await page.goto('/productos/nuevo')
    await page.getByRole('button', { name: 'Entrar con cuenta de prueba' }).click()
    await expect(page).toHaveURL(/\/productos\/nuevo$/)
    await page.getByRole('button', { name: 'Salir' }).click()
    await expect(page).toHaveURL(/\/entrar$/)
  })

  anonimo('una cuenta sin invitación lo sabe y puede entrar con otra', async ({ page }) => {
    const env = { ...variablesDePrueba(), CORREOS_PERMITIDOS: 'carla@prueba.local' }
    const { sesion }: SesionDePrueba = await crearSesionDePrueba('carla@prueba.local', env)
    await page.goto('/entrar')
    await page.evaluate(([nombre, valor]) => localStorage.setItem(nombre, valor), [clave(), JSON.stringify(sesion)])
    await page.goto('/productos')
    await expect(page).toHaveURL(/\/entrar$/)
    await expect(
      page.getByText('Esta cuenta no está invitada. Pide acceso a quien administra Kads Studio.')
    ).toBeVisible()
    await page.getByRole('button', { name: 'Entrar con otra cuenta' }).click()
    await expect(page.getByText('Entra para empezar.')).toBeVisible()
  })
})

conSesion.describe('con invitación', () => {
  conSesion('la primera vez llega a Productos', async ({ page }) => {
    await conDatos(page, [])
    await page.goto('/entrar')
    await expect(page).toHaveURL(/\/productos$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Productos' })).toBeVisible()
  })

  conSesion('con algo creado llega a Mis anuncios', async ({ page }) => {
    await conDatos(page, [{ id: 'uno' }])
    await page.goto('/')
    await expect(page).toHaveURL(/\/anuncios$/)
  })
})
