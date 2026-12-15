import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

const reglas = async (codigo: string, filePath: string) => {
  const [resultado] = await new ESLint().lintText(codigo, { filePath })
  return resultado.messages.map((m) => m.ruleId)
}

describe('límites de importación', () => {
  it.each(['@supabase/supabase-js', 'ai', '@ai-sdk/anthropic'])(
    'falla si una pantalla importa %s',
    async (paquete) => {
      expect(await reglas(`import '${paquete}'\n`, 'src/app/x.ts')).toContain('no-restricted-imports')
    },
    30_000
  )

  it('falla si se importa la carpeta interna de otro módulo', async () => {
    const codigo = "import '../modules/productos/datos/productos'\n"
    expect(await reglas(codigo, 'src/app/x.ts')).toContain('no-restricted-imports')
  }, 30_000)

  it('permite el SDK de la base dentro de datos/', async () => {
    const reglasRotas = await reglas("import '@supabase/supabase-js'\n", 'src/modules/productos/datos/x.ts')
    expect(reglasRotas).not.toContain('no-restricted-imports')
  }, 30_000)
})
