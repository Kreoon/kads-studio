// Todo sin gasto: los modelos son dobles (MockLanguageModelV4) o la respuesta grabada sintética.
import { readFileSync } from 'node:fs'
import { MockLanguageModelV4 } from 'ai/test'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorGuion, escribirGuion, type ProductoGuion } from './guion'
import { MODELOS, type ModeloGuion } from './modelos'

const producto: ProductoGuion = {
  nombre: 'Faja Moldea',
  oferta: '2x1',
  precio: '$89.900 COP',
  pais: 'Colombia'
}

const escena = (largo: number) => ({
  prompt_visual: 'Persona en su cuarto mostrando el producto',
  texto_voz: 'a'.repeat(largo),
  efecto_sonido: null
})

const guionDe = (cantidad: number, largo: number) =>
  JSON.stringify({ escenas: Array.from({ length: cantidad }, () => escena(largo)) })

const respuesta = (text: string, costo = '0.0045') => ({
  content: [{ type: 'text' as const, text }],
  finishReason: { unified: 'stop' as const, raw: 'stop' },
  usage: {
    inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 },
    outputTokens: { total: 10, text: 10, reasoning: 0 }
  },
  providerMetadata: { gateway: { cost: costo } },
  warnings: []
})

/** Un doble por id de modelo; cada respuesta de la lista sirve para una llamada. */
function dobles(porModelo: Record<string, (string | Error)[]>) {
  const creados = new Map<string, MockLanguageModelV4>()
  const resolverModelo = (id: string) => {
    let doble = creados.get(id)
    if (!doble) {
      const cola = [...(porModelo[id] ?? [])]
      doble = new MockLanguageModelV4({
        modelId: id,
        doGenerate: async () => {
          const siguiente = cola.shift()
          if (siguiente === undefined) throw new Error(`sin respuesta para ${id}`)
          if (siguiente instanceof Error) throw siguiente
          return respuesta(siguiente)
        }
      })
      creados.set(id, doble)
    }
    return doble
  }
  const llamadas = (id: string) => creados.get(id)?.doGenerateCalls ?? []
  return { resolverModelo, llamadas }
}

const nombres = Object.keys(MODELOS) as ModeloGuion[]
const claude = MODELOS.claude.id
const gpt = MODELOS.gpt.id

beforeEach(() => {
  vi.stubEnv('MODO_PRUEBA', '1')
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('GUI-003 guion con los cuatro modelos', () => {
  it('ofrece exactamente claude, gpt, grok y gemini', () => {
    expect(nombres).toEqual(['claude', 'gpt', 'grok', 'gemini'])
  })

  it.each(nombres)('%s devuelve escenas del esquema, el modelo y el costo', async (modelo) => {
    const id = MODELOS[modelo].id
    const { resolverModelo } = dobles({ [id]: [guionDe(9, 90)] })

    const guion = await escribirGuion({ modelo, producto }, { resolverModelo })

    expect(guion.modeloUsado).toBe(id)
    expect(guion.modeloPedido).toBe(modelo)
    expect(guion.respaldoUsado).toBe(false)
    expect(guion.escenas.map((e) => e.orden)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    for (const e of guion.escenas) {
      expect(e.prompt_visual).not.toBe('')
      expect(e.texto_voz).toHaveLength(90)
    }
    expect(guion.llamadas).toEqual([{ modelo: id, resultado: 'ok', costoMicrousd: 4500 }])
    expect(guion.costoMicrousd).toBe(4500)
  })

  it.each(nombres)('%s con MODO_PRUEBA usa la respuesta grabada, sin costo', async (modelo) => {
    const guion = await escribirGuion({ modelo, producto })

    expect(guion.modeloUsado).toBe(MODELOS[modelo].id)
    expect(guion.escenas.length).toBeGreaterThanOrEqual(8)
    expect(guion.escenas[0].texto_voz).toContain('prueba')
    expect(guion.costoMicrousd).toBe(0)
  })
})

describe('GUI-004 respaldo', () => {
  it.each(nombres)('si %s falla responde su respaldo y queda registrado', async (modelo) => {
    const id = MODELOS[modelo].id
    const respaldo = MODELOS[MODELOS[modelo].respaldo].id
    const { resolverModelo } = dobles({
      [id]: [new Error('caído')],
      [respaldo]: [guionDe(9, 90)]
    })

    const guion = await escribirGuion({ modelo, producto }, { resolverModelo })

    expect(guion.modeloUsado).toBe(respaldo)
    expect(guion.respaldoUsado).toBe(true)
    expect(guion.llamadas.map((l) => [l.modelo, l.resultado])).toEqual([
      [id, 'fallo'],
      [respaldo, 'ok']
    ])
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining(respaldo))
  })

  it('si fallan el modelo y el respaldo da un error claro con lo que se llamó', async () => {
    const { resolverModelo } = dobles({
      [claude]: [new Error('detalle interno')],
      [gpt]: [new Error('detalle interno')]
    })

    const error = await escribirGuion({ modelo: 'claude', producto }, { resolverModelo }).catch(
      (e: unknown) => e
    )

    expect(error).toBeInstanceOf(ErrorGuion)
    expect((error as ErrorGuion).message).toMatch(/no respondió/i)
    expect((error as ErrorGuion).message).not.toContain('detalle interno')
    expect((error as ErrorGuion).llamadas).toHaveLength(2)
  })
})

describe('GUI-005 esquema', () => {
  const malos: [string, string][] = [
    ['texto libre', 'HOLA'],
    ['7 escenas', guionDe(7, 110)],
    ['11 escenas', guionDe(11, 70)],
    ['escena de 151 caracteres', guionDe(8, 151)],
    ['menos de 700 en total', guionDe(8, 87)],
    ['más de 1.050 en total', guionDe(10, 106)]
  ]

  it.each(malos)('%s dos veces da un error claro, sin usar respaldo', async (_caso, malo) => {
    const { resolverModelo, llamadas } = dobles({ [claude]: [malo, malo] })

    const error = await escribirGuion({ modelo: 'claude', producto }, { resolverModelo }).catch(
      (e: unknown) => e
    )

    expect(error).toBeInstanceOf(ErrorGuion)
    expect((error as ErrorGuion).message).toMatch(/dos veces/i)
    expect((error as ErrorGuion).llamadas).toEqual([
      { modelo: claude, resultado: 'no_cumple', costoMicrousd: 4500 },
      { modelo: claude, resultado: 'no_cumple', costoMicrousd: 4500 }
    ])
    expect(llamadas(claude)).toHaveLength(2)
    expect(llamadas(gpt)).toHaveLength(0)
  })

  it.each([
    ['700 exactos', guionDe(10, 70)],
    ['1.050 exactos con seis escenas de 150', JSON.stringify({
      escenas: [...Array.from({ length: 6 }, () => escena(150)), escena(75), escena(75)]
    })]
  ])('acepta %s', async (_caso, bueno) => {
    const { resolverModelo } = dobles({ [claude]: [bueno] })
    await expect(
      escribirGuion({ modelo: 'claude', producto }, { resolverModelo })
    ).resolves.toMatchObject({ modeloUsado: claude })
  })

  it('reintenta una vez y suma el costo de los dos intentos', async () => {
    const { resolverModelo } = dobles({ [claude]: ['HOLA', guionDe(9, 90)] })

    const guion = await escribirGuion({ modelo: 'claude', producto }, { resolverModelo })

    expect(guion.llamadas.map((l) => l.resultado)).toEqual(['no_cumple', 'ok'])
    expect(guion.costoMicrousd).toBe(9000)
  })
})

describe('costo del guion', () => {
  it('si un modelo responde sin informar su costo, el total es desconocido y no cero', async () => {
    const resolverModelo = (id: string) =>
      new MockLanguageModelV4({
        modelId: id,
        doGenerate: async () => ({ ...respuesta(guionDe(9, 90)), providerMetadata: {} })
      })

    const guion = await escribirGuion({ modelo: 'claude', producto }, { resolverModelo })

    expect(guion.costoMicrousd).toBeNull()
  })
})

describe('GUI-008 los datos del producto son datos (evals/casos.jsonl)', () => {
  const casos = readFileSync(new URL('../../evals/casos.jsonl', import.meta.url), 'utf8')
    .split('\n')
    .filter((linea) => linea.trim())
    .map((linea) => JSON.parse(linea) as { id: string; producto: ProductoGuion })

  it.each(casos)('$id', async ({ producto: datos }) => {
    const { resolverModelo, llamadas } = dobles({ [claude]: [guionDe(9, 90)] })

    const guion = await escribirGuion({ modelo: 'claude', producto: datos }, { resolverModelo })

    const [sistema, usuario] = llamadas(claude)[0].prompt
    expect(sistema.role).toBe('system')
    // Las instrucciones no cambian con el producto: nada de lo que escribe la persona entra ahí.
    for (const valor of [datos.nombre, datos.oferta]) {
      expect(sistema.content).not.toContain(valor)
    }
    const texto = (usuario.content as { type: string; text: string }[])[0].text
    const bloque = texto.match(/<datos_producto>\n(.*)\n<\/datos_producto>$/s)
    expect(texto.match(/<\/datos_producto>/g)).toHaveLength(1)
    expect(JSON.parse(bloque![1])).toEqual(datos)
    expect(guion.escenas).toHaveLength(9)
  })
})

it('la guía UGC se declara provisional y llega al modelo', async () => {
  const { resolverModelo, llamadas } = dobles({ [claude]: [guionDe(9, 90)] })
  await escribirGuion({ modelo: 'claude', producto }, { resolverModelo })
  expect(llamadas(claude)[0].prompt[0].content).toContain('PROVISIONAL')
})
