// ANU-001, 002, 004 y 008 en el navegador, contra la base de pruebas. Los anuncios se siembran a mano
// y el avance se simula escribiendo en la base: no se genera ni se cobra nada.
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { variablesDePrueba } from '../api/sesion'
import { expect, test } from './sesion'

const { VITE_SUPABASE_URL: supabase, SUPABASE_SECRET_KEY: secreta } = variablesDePrueba()
const cabeceras = { apikey: secreta!, authorization: `Bearer ${secreta}` }

async function directo(ruta: string, method: string, cuerpo?: object) {
  const res = await fetch(`${supabase}/rest/v1/${ruta}`, {
    method,
    headers: { ...cabeceras, 'content-type': 'application/json' },
    body: cuerpo && JSON.stringify(cuerpo)
  })
  if (!res.ok) throw new Error(`${method} ${ruta.split('?')[0]} respondió ${res.status}`)
}

let usuario = ''
let producto = ''
let nombre = ''

test.beforeEach(async ({ sesion }) => {
  usuario = sesion.usuarioId
  producto = randomUUID()
  // Único: las dos corridas (escritorio y celular) comparten la cuenta de prueba.
  nombre = `Termo ${producto.slice(0, 8)}`
  await directo('producto', 'POST', {
    id: producto,
    usuario_id: usuario,
    nombre,
    precio: 59900,
    moneda: 'COP',
    pais: 'CO',
    oferta: '2x1',
    fotos: [`${usuario}/${producto}/foto.jpg`]
  })
})

test.afterEach(async () => {
  await directo(`anuncio?producto_id=eq.${producto}`, 'PATCH', { borrado_en: new Date().toISOString() })
  await directo(`producto?id=eq.${producto}`, 'PATCH', { borrado_en: new Date().toISOString() })
})

async function sembrar(cambios: object, escenas = 8) {
  const id = randomUUID()
  await directo('anuncio', 'POST', { id, usuario_id: usuario, producto_id: producto, estilo: 'ugc', ...cambios })
  if (escenas) {
    await directo(
      'escena',
      'POST',
      Array.from({ length: escenas }, (_, i) => ({
        usuario_id: usuario,
        anuncio_id: id,
        orden: i + 1,
        prompt: 'Persona en casa',
        texto_voz: `Escena de prueba número ${i + 1}.`
      }))
    )
  }
  return id
}

const cambiar = (id: string, cambios: object) => directo(`anuncio?id=eq.${id}`, 'PATCH', cambios)

test('el avance se mueve solo, y en error dice qué pasó, cuánto se gastó y deja continuar', async ({ page }) => {
  const id = await sembrar({ estado: 'generando', costo_aprobado_microusd: 4_000_000 })
  await page.goto(`/anuncios/${id}/avance`)
  await expect(page.getByText('Ya recibimos tu sí. Estamos por empezar.')).toBeVisible()
  const etapas = page.getByRole('list', { name: 'Etapas' })
  await expect(etapas).toContainText('Imágenes (0 de 8)')
  // Si la página se recargara, esta marca desaparecería.
  await page.evaluate(() => Object.assign(window, { sinRecargar: true }))

  await directo(`escena?anuncio_id=eq.${id}&orden=eq.1`, 'PATCH', {
    ruta_imagen: `${usuario}/${id}/escena-1.png`,
    estado: 'generando'
  })
  await cambiar(id, { progreso: 30, costo_real_microusd: 1_200_000 })
  await expect(etapas).toContainText('Imágenes (1 de 8)')
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '30')
  await expect(page.getByText('Aprobado: USD 4,00 · Gastado: USD 1,20')).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: 'Escena de prueba número 1.' })).toContainText('Generando')

  await cambiar(id, { estado: 'error', error_mensaje: 'No se pudo generar la escena 2 (video).' })
  await expect(page.getByRole('alert')).toContainText(
    'No pudimos terminar este video. El sistema que crea las piezas no respondió. Se gastaron USD 1,20.'
  )
  expect(await page.evaluate(() => 'sinRecargar' in window)).toBe(true)

  // Faltan piezas: lleva a pedir el «sí» de lo que falta.
  await page.getByRole('button', { name: 'Continuar' }).click()
  await expect(page).toHaveURL(/\/costo$/)
  await expect(page.getByRole('alert')).toContainText('Faltan algunas piezas. Solo pagas lo que falta.')
  await expect(page.getByRole('button', { name: /^Sí, seguir\. Nuevo total: USD / })).toBeVisible()
})

test('cuando queda listo lo dice y el MP4 se descarga', async ({ page }) => {
  const id = await sembrar({ estado: 'montando', progreso: 90 })
  await page.goto(`/anuncios/${id}/avance`)
  await expect(page.getByRole('list', { name: 'Etapas' })).toContainText('Unir todo y poner subtítulosEn marcha')

  const ruta = `${usuario}/${id}/1.mp4`
  const mp4 = Buffer.from('mp4 de prueba')
  const subida = await fetch(`${supabase}/storage/v1/object/videos/${ruta}`, {
    method: 'POST',
    headers: { ...cabeceras, 'content-type': 'video/mp4' },
    body: new Uint8Array(mp4)
  })
  expect(subida.ok).toBe(true)
  await directo('version', 'POST', {
    usuario_id: usuario,
    anuncio_id: id,
    numero: 1,
    gancho: 'Hola',
    ruta_mp4: ruta,
    duracion_s: 61
  })
  await cambiar(id, { estado: 'listo', progreso: 100 })

  await expect(page.getByText('Tu video está listo.')).toBeVisible()
  await page.getByRole('link', { name: 'Ver y descargar' }).click()
  await expect(page.getByText(/Versión 1 · 61 s · Vertical\s+1080×1920\. Disponible hasta el/)).toBeVisible()
  const [descarga] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Descargar video' }).click()
  ])
  expect(descarga.suggestedFilename()).toBe('anuncio.mp4')
  expect(await readFile(await descarga.path())).toEqual(mp4)
  await expect(page.getByText('Descarga iniciada. Búscalo en tus descargas o archivos.')).toBeVisible()
  await fetch(`${supabase}/storage/v1/object/videos/${ruta}`, { method: 'DELETE', headers: cabeceras })
})

test('en Mis anuncios se ve su estado, va a la papelera y se recupera', async ({ page }) => {
  const id = await sembrar({ estado: 'rechazado' })
  await page.goto('/anuncios')
  const fila = page.getByRole('listitem').filter({ hasText: nombre })
  await expect(fila).toContainText('Dijiste que no. No se generó nada más.')

  await fila.getByRole('link', { name: nombre }).click()
  await page.getByRole('button', { name: 'Mover a la papelera' }).click()
  await expect(page.getByText('Movido a la papelera.')).toBeVisible()
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(page.getByText('Anuncio recuperado.')).toBeVisible()
  await page.getByRole('button', { name: 'Mover a la papelera' }).click()
  await expect(page.getByText(/Está en la papelera\. Se borra el/)).toBeVisible()

  await page.goto('/anuncios')
  await expect(page.getByRole('heading', { name: 'Mis anuncios' })).toBeVisible()
  await expect(fila).toHaveCount(0)
  await page.getByRole('link', { name: 'Papelera' }).click()
  await fila.getByRole('button', { name: 'Recuperar' }).click()
  await expect(page.getByText('Anuncio recuperado.')).toBeVisible()
  await expect(fila).toHaveCount(0)
  await page.goto(`/anuncios/${id}`)
  await expect(page.getByText('Rechazado', { exact: true })).toBeVisible()
})

test('«Intentar de nuevo» en un guion fallido vuelve a dejar pedirlo, sin desbordar a 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  const id = await sembrar({ estado: 'error', error_mensaje: 'El guion no salió bien dos veces.' }, 0)
  await page.goto(`/anuncios/${id}/guion`)
  await page.getByRole('button', { name: 'Intentar de nuevo' }).click()
  await expect(page.getByText('Aún no hay guion.')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Sí, escribir el guion/ })).toBeVisible()

  for (const ruta of ['/anuncios', `/anuncios/${id}`]) {
    await page.goto(ruta)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByText(nombre).first()).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  }
})
