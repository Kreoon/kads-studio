import { defineConfig, devices } from '@playwright/test'
import { loadEnv } from 'vite'

// Las pruebas y el servidor usan .env.local; lo que ya esté en el entorno gana.
for (const [nombre, valor] of Object.entries(loadEnv('test', process.cwd(), ''))) {
  process.env[nombre] ??= valor
}

// El nodo de pruebas solo deja conectar a 48000-48999, y 48300-48302 ya están ocupados allí.
const puerto = Number(process.env.PUERTO_E2E ?? 48320)
const baseURL = `http://127.0.0.1:${puerto}`

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL, trace: 'retain-on-failure' },
  // Solo Chromium (escritorio y móvil emulado): el nodo de pruebas no tiene disco para Firefox ni WebKit.
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'movil', use: { ...devices['Pixel 7'] } }
  ],
  webServer: {
    command: `node node_modules/vite/bin/vite.js --port ${puerto} --host 127.0.0.1 --strictPort --bypass-lock`,
    url: baseURL,
    // Un servidor que ya esté abierto podría estar sin modo prueba.
    reuseExistingServer: false,
    env: { MODO_PRUEBA: '1' },
    timeout: 90_000
  }
})
