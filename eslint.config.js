import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

// Límites de importación (masterplan/arquitectura.md, bases B1 y B2; masterplan:kit-modulos).
// En configuración plana cada bloque reemplaza las reglas del anterior para sus archivos:
// por eso cada uno declara su lista completa de prohibiciones.

const sdkBase = {
  regex: '^@supabase/',
  message: 'El SDK de la base se importa solo en src/shared/supabase* y en modules/*/datos/.'
}
const sdkModelos = {
  regex: '^(ai|openai)(/|$)|^@(ai-sdk|anthropic-ai)/|^@google/(genai|generative-ai)(/|$)',
  message: 'El SDK de los modelos se importa solo en src/ia/.'
}
// Contrato de un módulo: su index (navegador) y su index.server (servidor).
const entreModulos = {
  regex: '(^|/)modules/[^/]+/(?!index(\\.server)?(\\.[jt]sx?)?$)',
  message: 'Importa del contrato del módulo (index o index.server); sus carpetas internas son privadas.'
}
const sinModulos = {
  regex: '(^|/)modules(/|$)',
  message: 'src/shared/ no importa de ningún módulo.'
}
const capa = (carpetas, message) => ({ regex: `^(\\.\\.?/)+(${carpetas})(/|$)`, message })

// no-restricted-imports no ve import(); la segunda regla aplica los mismos patrones de SDK.
const limites = (...patrones) => ({
  'no-restricted-imports': ['error', { patterns: patrones }],
  'no-restricted-syntax': [
    'error',
    ...patrones
      .filter((p) => p === sdkBase || p === sdkModelos)
      .map((p) => ({
        selector: `ImportExpression[source.value=/${p.regex.replaceAll('/', '\\u002F')}/]`,
        message: p.message
      }))
  ]
})

const codigo = '**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'

export default tseslint.config(
  {
    ignores: [
      'masterplan/**',
      '**/dist/**',
      '.output/**',
      '.nitro/**',
      '.vercel/**',
      '.workflow-data/**',
      'playwright-report/**',
      'test-results/**'
    ]
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  { files: ['src/**/*.{ts,tsx}'], extends: [reactHooks.configs.flat.recommended] },

  // Todo el código: sin SDK fuera de su puerta y sin entrar en las carpetas de un módulo.
  { files: [codigo], rules: limites(sdkBase, sdkModelos, entreModulos) },
  { files: ['src/ia/**'], rules: limites(sdkBase, entreModulos) },

  // Dirección ui → logica → datos.
  {
    files: ['src/modules/*/datos/**'],
    rules: limites(sdkModelos, entreModulos, capa('ui|logica', 'datos/ no importa de ui/ ni de logica/.'))
  },
  {
    files: ['src/modules/*/logica/**'],
    rules: limites(sdkBase, sdkModelos, entreModulos, capa('ui', 'logica/ no importa de ui/.'))
  },
  {
    files: ['src/modules/*/ui/**'],
    rules: limites(sdkBase, sdkModelos, entreModulos, capa('datos', 'ui/ pide los datos a logica/.'))
  },

  // Lo compartido no conoce a ningún módulo; solo supabase* crea el cliente de la base.
  { files: ['src/shared/**'], rules: limites(sdkBase, sdkModelos, sinModulos) },
  { files: ['src/shared/supabase*'], rules: limites(sdkModelos, sinModulos) }
)
