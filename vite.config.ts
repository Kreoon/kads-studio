import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite'
import { readFile } from 'node:fs/promises'
import { defineConfig, type Plugin } from 'vite'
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

// ADR-003: un solo proyecto. /api/** va a Express; todo lo demás, a la SPA.
export default defineConfig({
  plugins: [muestrario, tailwindcss(), nitro(), workflow()],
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
