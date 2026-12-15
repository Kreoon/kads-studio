// ANU-002, ANU-007 y MON-001 de punta a punta, en MODO_PRUEBA y sin gasto: el servidor de desarrollo
// responde con grabaciones sintéticas (no hay claves de proveedores) y monta el MP4 de verdad.
// Se corre en escritorio y en un celular emulado (Chromium: el nodo de pruebas no tiene disco para
// Firefox ni WebKit). Cada corrida crea su propio producto y lo manda a borrados al terminar.
import { mkdir, readFile, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as esperar } from 'node:timers/promises'
import { test as anonimo, type Page } from '@playwright/test'
import { crearSesionDePrueba, variablesDePrueba, type SesionDePrueba } from '../api/sesion'
import { expect, test } from './sesion'

const { VITE_SUPABASE_URL: supabase, SUPABASE_SECRET_KEY: secreta } = variablesDePrueba()

// PNG real de 1×1: la API revisa los primeros bytes de cada foto.
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
)

const JERGA = /\b(task|workflow|render|RLS|token|API|sandbox|webhook)\b/i
// Si algo de esto se pidiera, saldría plata: en modo prueba no debe salir ni una petición hacia allá.
const PROVEEDORES = /apimart|elevenlabs|gateway\.ai|api\.openai|api\.anthropic/i

async function directo(ruta: string, method: string, cuerpo?: object) {
  const res = await fetch(`${supabase}/rest/v1/${ruta}`, {
    method,
    headers: {
      apikey: secreta!,
      authorization: `Bearer ${secreta}`,
      'content-type': 'application/json'
    },
    body: cuerpo && JSON.stringify(cuerpo)
  })
  if (!res.ok) throw new Error(`${method} ${ruta.split('?')[0]} respondió ${res.status}`)
}

// Montar un MP4 ocupa casi todo el procesador del nodo: con escritorio y celular a la vez cada uno tarda
// más del doble y se pasa del tiempo. Los dos recorridos hacen fila con un candado en disco (mkdir es atómico).
const CANDADO = join(tmpdir(), 'kads-e2e-recorrido.lock')
const CANDADO_VENCE_MS = 20 * 60_000

async function conCandado<T>(trabajo: () => Promise<T>): Promise<T> {
  for (;;) {
    try {
      await mkdir(CANDADO)
      break
    } catch {
      // Un candado que quedó de una corrida cortada no debe bloquear para siempre.
      const edad = await stat(CANDADO).then(
        (s) => Date.now() - s.mtimeMs,
        () => 0
      )
      if (edad > CANDADO_VENCE_MS) await rm(CANDADO, { recursive: true, force: true })
      await esperar(2_000)
    }
  }
  try {
    return await trabajo()
  } finally {
    await rm(CANDADO, { recursive: true, force: true })
  }
}

// Lo que cada pantalla debe cumplir: sin palabras técnicas (ANU-007) y, en celular, sin barra horizontal.
async function pantallaCorrecta(page: Page, celular: boolean, paso: string) {
  const texto = await page.evaluate(() => document.body.innerText)
  expect(texto.match(JERGA)?.[0], `jerga en «${paso}»`).toBeUndefined()
  if (celular) {
    const exceso = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(exceso, `desplazamiento horizontal en «${paso}»`).toBeLessThanOrEqual(0)
  }
}

test('una persona invitada va del producto al MP4 en modo prueba, sin gasto', async ({ page, isMobile }) => {
  // Incluye la espera del turno: el otro recorrido puede estar montando su video.
  test.setTimeout(30 * 60_000)
  const celular = Boolean(isMobile)
  const salientes: string[] = []
  page.on('request', (p) => {
    if (PROVEEDORES.test(p.url())) salientes.push(p.url())
  })
  const nombre = `Termo ${Date.now()} ${Math.floor(Math.random() * 1000)}`
  let producto = ''
  let anuncio = ''

  await conCandado(async () => {
    try {
      // 1. Producto con foto.
      await page.goto('/productos/nuevo')
      await page.getByLabel('Elegir fotos').setInputFiles({
        name: 'termo.png',
        mimeType: 'image/png',
        buffer: png
      })
      await page.getByLabel('Nombre del producto').fill(nombre)
      await page.getByLabel('País donde lo vendes').selectOption('CO')
      await page.getByLabel('Precio en ese país').fill('59.900')
      await page.getByLabel('Tu oferta').fill('2x1 esta semana')
      await pantallaCorrecta(page, celular, 'producto')
      await page.getByRole('button', { name: 'Guardar y elegir estilo' }).click()
      await expect(page).toHaveURL(/\/productos\/[0-9a-f-]{36}\/estilo$/)
      producto = /\/productos\/([0-9a-f-]{36})\//.exec(page.url())![1]

      // 2. Estilo.
      await page.getByText('Una persona habla a cámara').click()
      await pantallaCorrecta(page, celular, 'estilo')
      await page.getByRole('button', { name: 'Continuar' }).click()
      await expect(page).toHaveURL(/\/anuncios\/[0-9a-f-]{36}\/guion$/)
      anuncio = /\/anuncios\/([0-9a-f-]{36})\//.exec(page.url())![1]

      // 3. Guion.
      await pantallaCorrecta(page, celular, 'pedir guion')
      await page
        .getByRole('button', {
          name: /^Sí, escribir el guion \(máx\. USD [\d.]+,\d\d\)$/
        })
        .click()
      await expect(page.getByText(/Tu guion está listo\./)).toBeVisible({
        timeout: 60_000
      })
      await pantallaCorrecta(page, celular, 'guion')
      await page.getByRole('button', { name: 'Guardar y ver el costo' }).click()

      // 4. Costo y «sí».
      await expect(page).toHaveURL(/\/costo$/)
      await expect(page.getByRole('heading', { name: 'Lo que cuesta este video' })).toBeVisible()
      await pantallaCorrecta(page, celular, 'costo')
      await page
        .getByRole('button', {
          name: /^Sí, hacer el video por USD [\d.]+,\d\d$/
        })
        .click()

      // 5. Avance hasta que queda listo.
      await expect(page).toHaveURL(/\/avance$/)
      await pantallaCorrecta(page, celular, 'avance')
      await expect(page.getByText('Tu video está listo.')).toBeVisible({
        timeout: 12 * 60_000
      })
      await pantallaCorrecta(page, celular, 'listo')

      // 6. Ver y descargar: el MP4 llega entero.
      await page.getByRole('link', { name: 'Ver y descargar' }).click()
      await expect(page.getByText(/Versión 1 · \d+ s · Vertical\s+1080×1920\./)).toBeVisible()
      await pantallaCorrecta(page, celular, 'descarga')
      const [descarga] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: 'Descargar video' }).click()
      ])
      expect(descarga.suggestedFilename()).toBe('anuncio.mp4')
      const mp4 = await readFile(await descarga.path())
      expect(mp4.subarray(4, 8).toString()).toBe('ftyp')
      expect(mp4.byteLength).toBeGreaterThan(100_000)
      await expect(page.getByText('Descarga iniciada. Búscalo en tus descargas o archivos.')).toBeVisible()

      // Sin gasto: ninguna petición salió hacia un proveedor de pago.
      expect(salientes).toEqual([])
    } finally {
      const ahora = new Date().toISOString()
      if (anuncio)
        await directo(`anuncio?id=eq.${anuncio}`, 'PATCH', {
          borrado_en: ahora
        }).catch(() => {})
      if (producto)
        await directo(`producto?id=eq.${producto}`, 'PATCH', {
          borrado_en: ahora
        }).catch(() => {})
    }
  })
})

anonimo('una cuenta no invitada lo sabe y no puede crear nada', async ({ page, baseURL }) => {
  const env = {
    ...variablesDePrueba(),
    CORREOS_PERMITIDOS: 'carla@prueba.local'
  }
  const { sesion }: SesionDePrueba = await crearSesionDePrueba('carla@prueba.local', env)
  const proyecto = new URL(supabase!).hostname.split('.')[0]
  await page.goto('/entrar')
  await page.evaluate(
    ([nombre, valor]) => localStorage.setItem(nombre, valor),
    [`sb-${proyecto}-auth-token`, JSON.stringify(sesion)]
  )

  await page.goto('/productos/nuevo')
  await expect(page).toHaveURL(/\/entrar$/)
  await expect(
    page.getByText('Esta cuenta no está invitada. Pide acceso a quien administra Kads Studio.')
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Guardar y elegir estilo' })).toHaveCount(0)

  // Aunque se saltara la pantalla, el servidor responde que no está invitada y no guarda nada.
  const intento = await page.request.post(`${baseURL}/api/productos`, {
    headers: { authorization: `Bearer ${sesion.access_token}` },
    multipart: { nombre: 'Termo ajeno' }
  })
  expect(intento.status()).toBe(403)
  const res = await fetch(`${supabase}/rest/v1/producto?usuario_id=eq.${sesion.user.id}&select=id`, {
    headers: { apikey: secreta!, authorization: `Bearer ${secreta}` }
  })
  expect(await res.json()).toEqual([])
})
