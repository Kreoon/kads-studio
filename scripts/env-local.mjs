// `npm run env:local`: crea .env.local con las claves de la Supabase local (`npx supabase start`).
// Solo añade las variables que falten; nunca cambia ni imprime las que ya existen.
// En casa-dev no se usa: allí lo hace scripts/base-pruebas.sh.
import { execSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import console from 'node:console'
import process from 'node:process'

const variables = (texto) =>
  Object.fromEntries([...texto.matchAll(/^([A-Z0-9_]+)="?(.*?)"?\r?$/gm)].map((m) => [m[1], m[2]]))

let base
try {
  base = variables(
    execSync('npx supabase status -o env', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  )
} catch {
  base = {}
}
const publica = base.ANON_KEY || base.PUBLISHABLE_KEY
const secreta = base.SERVICE_ROLE_KEY || base.SECRET_KEY
if (!base.API_URL || !base.DB_URL || !publica || !secreta) {
  console.error('env-local: la base no está encendida. Abre Docker y corre primero: npx supabase start')
  process.exit(1)
}

const texto = existsSync('.env.local') ? readFileSync('.env.local', 'utf8') : ''
const hay = variables(texto)
const deseadas = {
  VITE_SUPABASE_URL: base.API_URL,
  VITE_SUPABASE_PUBLISHABLE_KEY: publica,
  SUPABASE_SECRET_KEY: secreta,
  DB_PRUEBAS_URL: base.DB_URL,
  APIMART_API_KEY: '',
  ELEVENLABS_API_KEY: '',
  AI_GATEWAY_API_KEY: '',
  CORREOS_PERMITIDOS: 'ana@prueba.local,beto@prueba.local',
  TOPE_DIARIO_USD: '20',
  TOPE_MENSUAL_USD: '150',
  ELEVENLABS_VOCES: '',
  CRON_SECRET: randomBytes(24).toString('hex'),
  MODO_PRUEBA: '1',
  // Solo para pruebas: firmar sesiones vencidas y comprobar que se rechazan.
  BASE_JWT_SECRET: base.JWT_SECRET ?? ''
}
const nuevas = Object.entries(deseadas).filter(([nombre]) => !(nombre in hay))
if (nuevas.length) {
  const salto = texto && !texto.endsWith('\n') ? '\n' : ''
  writeFileSync('.env.local', texto + salto + nuevas.map(([n, v]) => `${n}=${v}`).join('\n') + '\n', { mode: 0o600 })
}
console.log(`env-local: .env.local listo (${nuevas.length} variables nuevas, modo prueba)`)
