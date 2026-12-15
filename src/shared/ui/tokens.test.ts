import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const leer = (ruta: string) =>
  readFileSync(new URL(`../../../${ruta}`, import.meta.url), 'utf8').replaceAll('\r', '')

const diseno = leer('masterplan/DESIGN.md')
const css = leer('src/styles/tokens.css')
const [claroCss, oscuroCss = ''] = css.split('@media (prefers-color-scheme: dark)')

// El bloque `claro:` u `oscuro:` del encabezado de DESIGN.md: líneas `nombre: "#hex"`.
function colores(modo: 'claro' | 'oscuro') {
  const bloque = diseno.split(`\n  ${modo}:\n`)[1]?.match(/^(?: {4}.*\n)+/)?.[0] ?? ''
  return [...bloque.matchAll(/^ {4}(\w+): "(#[0-9A-Fa-f]{6})"/gm)].map(([, nombre, hex]) => ({
    variable: nombre!.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`),
    hex: hex!.toLowerCase()
  }))
}

describe('tokens de color', () => {
  it.each([
    ['claro', claroCss],
    ['oscuro', oscuroCss]
  ] as const)('el modo %s usa los valores de DESIGN.md', (modo, fuente) => {
    const esperados = colores(modo)
    expect(esperados.length).toBeGreaterThan(15)
    for (const { variable, hex } of esperados) {
      expect(fuente).toContain(`--${variable}: ${hex};`)
    }
  })
})
