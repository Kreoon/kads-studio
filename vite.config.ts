import { nitro } from 'nitro/vite'
import { defineConfig } from 'vite'
import { workflow } from 'workflow/vite'

// ADR-003: un solo proyecto. /api/** va a Express; todo lo demás, a la SPA.
export default defineConfig({
  plugins: [nitro(), workflow()],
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
