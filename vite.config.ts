import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite'
import { readFile } from 'node:fs/promises'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { configDefaults } from 'vitest/config'
import { workflow } from 'workflow/vite'

// Solo en desarrollo: sin esto Nitro responde /muestrario.html con la pantalla principal.
const muestrario: Plugin = {
  name: 'muestrario',
  apply: 'serve',
  enforce: 'pre',
  configureServer(servidor) {
    servidor.middlewares.use(async (pedido, respuesta, siguiente) => {
      if (pedido.url?.split('?')[0] !== '/muestrario.html') return siguiente()
      try {
        const html = await readFile(new URL('./muestrario.html', import.meta.url), 'utf8')
        respuesta.setHeader('content-type', 'text/html; charset=utf-8')
        respuesta.end(await servidor.transformIndexHtml(pedido.url, html))
      } catch (error) {
        siguiente(error)
      }
    })
  }
}

// Vite no deja en process.env las variables sin VITE_, y la API las lee de ahí. Solo al desarrollar:
// en Vercel ya vienen en el entorno. Lo que ya esté definido gana sobre .env.local.
const envDelServidor: Plugin = {
  name: 'env-del-servidor',
  apply: 'serve',
  config(_config, { mode }) {
    for (const [nombre, valor] of Object.entries(loadEnv(mode, process.cwd(), ''))) {
      process.env[nombre] ??= valor
    }
  }
}

// Solo en desarrollo y modo prueba: el botón «Entrar con cuenta de prueba». La sesión se crea aquí,
// en el servidor de Vite, para que ninguna contraseña ni clave llegue al navegador.
const sesionDePrueba: Plugin = {
  name: 'sesion-de-prueba',
  apply: 'serve',
  enforce: 'pre',
  config(_config, { mode }) {
    const modo = process.env.MODO_PRUEBA ?? loadEnv(mode, process.cwd(), '').MODO_PRUEBA ?? ''
    return { define: { 'import.meta.env.VITE_MODO_PRUEBA': JSON.stringify(modo) } }
  },
  configureServer(servidor) {
    servidor.middlewares.use('/__dev/sesion', async (pedido, respuesta) => {
      // La cabecera propia obliga a un preflight: otra web no puede pedir la sesión.
      if (pedido.method !== 'POST' || !pedido.headers['x-sesion-de-prueba']) {
        respuesta.statusCode = 404
        return respuesta.end()
      }
      try {
        const { crearSesionDePrueba } = await import('./tests/api/sesion')
        // Se niega sola fuera del modo prueba o si la base no es la de pruebas.
        const { sesion } = await crearSesionDePrueba('ana@prueba.local', process.env)
        respuesta.setHeader('content-type', 'application/json')
        respuesta.setHeader('cache-control', 'no-store')
        respuesta.end(JSON.stringify(sesion))
      } catch (error) {
        console.error(error instanceof Error ? error.message : error)
        respuesta.statusCode = 500
        respuesta.end()
      }
    })
  }
}

// ADR-003: un solo proyecto. /api/** va a Express; todo lo demás, a la SPA.
export default defineConfig({
  plugins: [envDelServidor, sesionDePrueba, muestrario, tailwindcss(), nitro(), workflow()],
  // Los .spec.ts de tests/e2e los corre Playwright, no Vitest.
  test: { exclude: [...configDefaults.exclude, 'tests/e2e/**'] },
  nitro: {
    routes: {
      '/api/**': { handler: './server/app.ts', format: 'node' }
    },
    vercel: { entryFormat: 'node' },
    // En desarrollo el servidor corre dentro del proceso de Vite. El ejecutor por defecto abre otro
    // puerto al azar, y el nodo de desarrollo solo permite conectar a los puertos 48000-48999.
    devServer: { runner: 'self' }
  }
})
