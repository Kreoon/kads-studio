// APR-001, 003 y 004: la pantalla del costo contra la base de pruebas. El anuncio se siembra ya
// cotizado: no se llama a ningún modelo ni se gasta nada.
import { randomUUID } from 'node:crypto'
import type { Page } from '@playwright/test'
import { variablesDePrueba } from '../api/sesion'
import { expect, test } from './sesion'

const { VITE_SUPABASE_URL: supabase, SUPABASE_SECRET_KEY: secreta } = variablesDePrueba()

async function directo<T = unknown>(ruta: string, method = 'GET', cuerpo?: object): Promise<T> {
  const res = await fetch(`${supabase}/rest/v1/${ruta}`, {
    method,
    headers: {
      apikey: secreta!,
      authorization: `Bearer ${secreta}`,
      'content-type': 'application/json',
      prefer: 'return=representation'
    },
    body: cuerpo && JSON.stringify(cuerpo)
  })
  if (!res.ok) throw new Error(`${method} ${ruta.split('?')[0]} respondió ${res.status}`)
  return res.json() as Promise<T>
}

let producto = ''
let anuncio = ''
let usuario = ''

test.beforeEach(async ({ sesion }) => {
  usuario = sesion.usuarioId
  producto = randomUUID()
  anuncio = randomUUID()
  await directo('producto', 'POST', {
    id: producto,
    usuario_id: usuario,
    nombre: 'Termo de prueba',
    precio: 59900,
    moneda: 'COP',
    pais: 'CO',
    oferta: '2x1',
    fotos: [`${usuario}/${producto}/foto.jpg`]
  })
})

test.afterEach(async () => {
  // Si el run alcanzó a anotar gasto, el anuncio ya no se puede borrar: queda con su producto oculto.
  await directo(`anuncio?id=eq.${anuncio}`, 'DELETE').catch(() => {})
  await directo(`producto?id=eq.${producto}`, 'PATCH', { borrado_en: new Date().toISOString() })
})

async function sembrar({ motivo = 'generacion_inicial', aprobado = 0, gastado = 0 } = {}) {
  await directo('anuncio', 'POST', {
    id: anuncio,
    usuario_id: usuario,
    producto_id: producto,
    estilo: 'ugc',
    estado: 'por_aprobar',
    costo_aprobado_microusd: aprobado,
    costo_real_microusd: gastado
  })
  await directo(
    'escena',
    'POST',
    Array.from({ length: 9 }, (_, i) => ({
      usuario_id: usuario,
      anuncio_id: anuncio,
      orden: i + 1,
      prompt: 'Persona en casa',
      texto_voz: `Escena de prueba número ${i + 1}.`
    }))
  )
  await directo('aprobacion', 'POST', {
    usuario_id: usuario,
    anuncio_id: anuncio,
    motivo,
    costo_estimado_microusd: 4_200_000,
    // Casi cero: lo aprobado en las pruebas no debe consumir el tope del día.
    incremento_microusd: 1,
    desglose: { guion: 0, imagen: 900_000, video: 2_600_000, voz: 400_000, efecto: 0, musica: 300_000 }
  })
}

const si = (page: Page) => page.getByRole('button', { name: 'Sí, hacer el video por USD 4,20' })
const decisiones = () =>
  directo<{ decision: string }[]>(`aprobacion?anuncio_id=eq.${anuncio}&select=decision`)

test('desglose en USD, y dos toques en «sí» registran una sola decisión', async ({ page }) => {
  await sembrar()
  const envios: string[] = []
  page.on('request', (p) => {
    if (p.method() === 'POST' && p.url().includes('/api/aprobaciones/')) envios.push(p.url())
  })

  await page.goto(`/anuncios/${anuncio}/costo`)
  await expect(page.getByRole('heading', { name: 'Lo que cuesta este video' })).toBeVisible()
  for (const renglon of ['Imágenes (9)', 'Clips de video (9)', 'Voz', 'Música de fondo', 'USD 2,60']) {
    await expect(page.getByText(renglon, { exact: true })).toBeVisible()
  }
  await expect(page.getByRole('button', { name: 'No, no hacerlo' })).toBeVisible()

  await si(page).dblclick()
  await expect(page).toHaveURL(/\/avance$/)
  await expect(page.getByText('Aprobado. Empezamos a hacer tu video.')).toBeVisible()
  expect(envios).toHaveLength(1)
  expect(await decisiones()).toEqual([{ decision: 'aprobada' }])
})

test('a 360 px se ven el total y los dos botones, y «no» pide confirmación', async ({ page }) => {
  await sembrar()
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto(`/anuncios/${anuncio}/costo`)
  const no = page.getByRole('button', { name: 'No, no hacerlo' })
  await expect(page.getByText('USD 4,20', { exact: true })).toBeInViewport({ ratio: 1 })
  await expect(si(page)).toBeInViewport({ ratio: 1 })
  await expect(no).toBeInViewport({ ratio: 1 })

  await no.click()
  await expect(page.getByRole('dialog')).toContainText('El anuncio quedará como rechazado.')
  await page.getByRole('button', { name: 'Sí, rechazar' }).click()
  await expect(page.getByText('Listo. No se va a generar nada.')).toBeVisible()
  expect(await decisiones()).toEqual([{ decision: 'rechazada' }])
})

test('si el precio cambió, lo dice y muestra el nuevo', async ({ page }) => {
  await sembrar()
  await page.goto(`/anuncios/${anuncio}/costo`)
  await expect(si(page)).toBeVisible()
  await directo(`aprobacion?anuncio_id=eq.${anuncio}`, 'PATCH', { costo_estimado_microusd: 5_000_000 })
  await si(page).click()
  await expect(page.getByText('El costo cambió a USD 5,00. Revísalo y responde de nuevo.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sí, hacer el video por USD 5,00' })).toBeEnabled()
  expect(await decisiones()).toEqual([{ decision: 'pendiente' }])
})

test('con el tope alcanzado no se empieza nada', async ({ page }) => {
  await sembrar()
  await page.route('**/api/aprobaciones/*', (ruta) =>
    ruta.fulfill({
      status: 402,
      json: { error: { codigo: 'TOPE', mensaje: 'Se llegó al tope de gasto de hoy.', campos: {} } }
    })
  )
  await page.goto(`/anuncios/${anuncio}/costo`)
  await si(page).click()
  await expect(page.getByText('Se llegó al tope de gasto de hoy. No se empezó nada.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ver mis anuncios' })).toBeVisible()
})

test('un «sí» nuevo dice por qué y cuánto falta', async ({ page }) => {
  await sembrar({ motivo: 'sobrecosto', aprobado: 3_000_000, gastado: 1_000_000 })
  await page.goto(`/anuncios/${anuncio}/costo`)
  await expect(page.getByRole('alert')).toContainText('cuesta más de lo que aprobaste')
  for (const texto of ['Habías aprobado', 'USD 3,00', 'Ya se gastó', 'Falta por gastar', 'USD 3,20']) {
    await expect(page.getByText(texto, { exact: true })).toBeVisible()
  }
  await expect(page.getByRole('button', { name: 'Sí, seguir. Nuevo total: USD 4,20' })).toBeVisible()
})
