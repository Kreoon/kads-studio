// PROD-001, 002 y 006: pantallas de productos contra la API y la base de pruebas.
import type { Page } from '@playwright/test'
import { expect, test } from './sesion'

// PNG real de 1×1: la API revisa los primeros bytes de cada foto.
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
)
const foto = { name: 'termo.png', mimeType: 'image/png', buffer: png }

const guardar = (page: Page) => page.getByRole('button', { name: 'Guardar y elegir estilo' })

async function llenar(page: Page, nombre: string) {
  await page.getByLabel('Nombre del producto').fill(nombre)
  await page.getByLabel('País donde lo vendes').selectOption('CO')
  await page.getByLabel('Precio en ese país').fill('59.900')
  await page.getByLabel('Tu oferta').fill('2x1 esta semana')
}

test('guardar, ver en la lista al recargar, editar y borrar', async ({ page }) => {
  const nombre = `Termo ${Date.now()} ${Math.floor(Math.random() * 1000)}`
  await page.goto('/productos/nuevo')
  await expect(page.getByText('Te salen mejores videos con 4 o 5 desde ángulos distintos.')).toBeVisible()
  await page.getByLabel('Elegir fotos').setInputFiles(foto)
  await llenar(page, nombre)
  await guardar(page).click()
  await expect(page).toHaveURL(/\/productos\/[0-9a-f-]{36}\/estilo$/)
  await expect(page.getByText('Producto guardado.')).toBeVisible()

  await page.goto('/productos')
  await page.reload()
  const fila = page.getByRole('listitem').filter({ hasText: nombre })
  await expect(fila).toContainText('59.900 COP · Colombia')
  await expect(fila.getByRole('img', { name: `Foto 1 de ${nombre}` })).toBeVisible()

  await fila.getByRole('link', { name: 'Editar' }).click()
  await expect(page.getByLabel('Nombre del producto')).toHaveValue(nombre)
  await page.getByLabel('Nombre del producto').fill(`${nombre} grande`)
  await page.getByRole('link', { name: 'Atrás' }).click()
  await expect(page.getByRole('dialog')).toContainText('Tienes cambios sin guardar.')
  await page.getByRole('button', { name: 'Seguir editando' }).click()
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page).toHaveURL(/\/productos$/)
  await expect(page.getByRole('listitem').filter({ hasText: `${nombre} grande` })).toBeVisible()

  await page.getByRole('listitem').filter({ hasText: nombre }).getByRole('link', { name: 'Editar' }).click()
  await page.getByRole('button', { name: 'Borrar producto' }).click()
  await page.getByRole('button', { name: 'Sí, borrar' }).click()
  await expect(page).toHaveURL(/\/productos$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Productos' })).toBeVisible()
  await expect(page.getByText(nombre)).toHaveCount(0)
})

test('sin foto y sin nombre no envía y dice qué falta', async ({ page }) => {
  const escrituras: string[] = []
  page.on('request', (pedido) => {
    if (pedido.url().includes('/api/productos')) escrituras.push(pedido.url())
  })
  await page.goto('/productos/nuevo')

  await guardar(page).click()
  await expect(page.getByText('Faltan 5 datos para continuar.')).toBeVisible()
  await expect(page.getByText('Agrega al menos 1 foto del producto.')).toBeVisible()
  await expect(page.getByText('Escribe el nombre del producto.')).toBeVisible()

  // Con todo menos el nombre; y después, con todo menos la foto.
  await page.getByLabel('Elegir fotos').setInputFiles(foto)
  await llenar(page, '')
  await guardar(page).click()
  await expect(page.getByText('Falta 1 dato para continuar.')).toBeVisible()
  await expect(page.getByLabel('Nombre del producto')).toBeFocused()

  await page.getByRole('button', { name: 'Quitar foto 1' }).click()
  await page.getByLabel('Nombre del producto').fill('Termo')
  await guardar(page).click()
  await expect(page.getByText('Agrega al menos 1 foto del producto.')).toBeVisible()
  expect(escrituras).toEqual([])
})

test('un archivo que no sirve se dice sin subirlo', async ({ page }) => {
  await page.goto('/productos/nuevo')
  await page.getByLabel('Elegir fotos').setInputFiles({ name: 'a.gif', mimeType: 'image/gif', buffer: png })
  await expect(page.getByText('a.gif no es JPG, PNG ni WebP.')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Quitar foto/ })).toHaveCount(0)
})

test('la lista vacía invita a crear el primero', async ({ page }) => {
  await page.route('**/rest/v1/producto?*', (ruta) => ruta.fulfill({ json: [] }))
  await page.goto('/productos')
  await expect(page.getByText('Todavía no tienes productos.')).toBeVisible()
  await page.getByRole('link', { name: 'Crear mi primer producto' }).click()
  await expect(page).toHaveURL(/\/productos\/nuevo$/)
})

test('si la lista no carga, se puede reintentar', async ({ page }) => {
  await page.route('**/rest/v1/producto?*', (ruta) => ruta.fulfill({ status: 500, json: { message: 'x' } }))
  await page.goto('/productos')
  await expect(page.getByText('No pudimos cargar tus productos.')).toBeVisible({ timeout: 20_000 })
  await expect(page.getByRole('button', { name: 'Volver a intentar' })).toBeVisible()
})

test('a 360 px no hay desplazamiento horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  for (const ruta of ['/productos', '/productos/nuevo']) {
    await page.goto(ruta)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await page.waitForLoadState('networkidle')
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(sobra, ruta).toBeLessThanOrEqual(0)
  }
})
