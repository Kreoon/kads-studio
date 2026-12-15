// GUI-001, 002, 006 y 009: estilo y guion en el navegador, contra la base de pruebas y en modo prueba.
import { randomUUID } from 'node:crypto'
import { variablesDePrueba } from '../api/sesion'
import { expect, test } from './sesion'

const { VITE_SUPABASE_URL: supabase, SUPABASE_SECRET_KEY: secreta } = variablesDePrueba()

async function directo(ruta: string, method: string, cuerpo?: object) {
  const res = await fetch(`${supabase}/rest/v1/${ruta}`, {
    method,
    headers: { apikey: secreta!, authorization: `Bearer ${secreta}`, 'content-type': 'application/json' },
    body: cuerpo && JSON.stringify(cuerpo)
  })
  if (!res.ok) throw new Error(`${method} ${ruta.split('?')[0]} respondió ${res.status}`)
}

let producto = ''

test.beforeEach(async ({ sesion }) => {
  producto = randomUUID()
  await directo('producto', 'POST', {
    id: producto,
    usuario_id: sesion.usuarioId,
    nombre: 'Termo de prueba',
    precio: 59900,
    moneda: 'COP',
    pais: 'CO',
    oferta: '2x1',
    fotos: [`${sesion.usuarioId}/${producto}/foto.jpg`]
  })
})

// El libro de gasto no se borra (ni con la clave secreta): el producto solo se manda a borrados.
test.afterEach(async () => {
  await directo(`producto?id=eq.${producto}`, 'PATCH', { borrado_en: new Date().toISOString() })
})

test('del producto al guion: elegir estilo, pedirlo, editar y no guardar lo que no cabe', async ({ page }) => {
  const escrituras: string[] = []
  page.on('request', (p) => {
    if (p.method() === 'PUT' && p.url().includes('/escenas/')) escrituras.push(p.url())
  })

  await page.goto(`/productos/${producto}`)
  await page.getByRole('link', { name: 'Crear anuncio' }).click()
  await expect(page.getByRole('button', { name: 'Continuar' })).toBeDisabled()
  await expect(page.getByRole('radio', { name: 'Esqueleto' })).toBeDisabled()
  await page.getByText('Una persona habla a cámara').click()
  await page.getByRole('button', { name: 'Continuar' }).click()
  await expect(page).toHaveURL(/\/anuncios\/[0-9a-f-]{36}\/guion$/)

  await expect(page.getByText('Sugerida')).toBeVisible()
  await page.getByRole('button', { name: /^Sí, escribir el guion \(máx\. USD [\d.]+,\d\d\)$/ }).click()
  await expect(page.getByText(/Tu guion está listo\./)).toBeVisible({ timeout: 60_000 })
  const escenas = page.getByRole('group', { name: /^Escena \d+ de \d+$/ })
  const cuantas = await escenas.count()
  expect(cuantas).toBeGreaterThanOrEqual(8)
  expect(cuantas).toBeLessThanOrEqual(10)

  const campo = escenas.first().getByLabel('Lo que se dice')
  const original = await campo.inputValue()
  await campo.fill('a'.repeat(157))
  await expect(page.getByText('La escena 1 tiene 7 letras de más.')).toBeVisible()
  await page.getByRole('button', { name: 'Guardar y ver el costo' }).click()
  await expect(campo).toBeFocused()
  await expect(page).toHaveURL(/\/guion$/)
  expect(escrituras).toEqual([])

  const nuevo = `${original.slice(0, 80)} Pídelo hoy.`
  await campo.fill(nuevo)
  const url = page.url()
  await page.getByRole('button', { name: 'Guardar y ver el costo' }).click()
  await expect(page).toHaveURL(/\/costo$/)
  expect(escrituras).toHaveLength(1)
  await page.goto(url)
  const primera = page.getByRole('group', { name: `Escena 1 de ${cuantas}` })
  await expect(primera.getByLabel('Lo que se dice')).toHaveValue(nuevo)
})

test('a 360 px el estilo no se desborda y un producto ajeno no se ve', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto(`/productos/${producto}/estilo`)
  await expect(page.getByText('Todos duran cerca de 1 minuto')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
  await page.goto(`/productos/${randomUUID()}/estilo`)
  await expect(page.getByText('No encontramos este producto.')).toBeVisible()
})
