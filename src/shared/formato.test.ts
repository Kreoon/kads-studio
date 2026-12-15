import { describe, expect, it } from 'vitest'
import { formatearUSD } from './formato'

describe('formatearUSD (micro-USD)', () => {
  it.each([
    [4_200_000, 'USD 4,20'],
    [10_000, 'USD 0,01'],
    [0, 'USD 0,00'],
    [1_234_500_000, 'USD 1.234,50']
  ])('%i se escribe %s', (micro, texto) => {
    expect(formatearUSD(micro)).toBe(texto)
  })

  it.each([
    [4_200_001, 'USD 4,21'],
    [4_199_999, 'USD 4,20'],
    [10_001, 'USD 0,02'],
    [999_999, 'USD 1,00']
  ])('redondea hacia arriba: %i es %s', (micro, texto) => {
    expect(formatearUSD(micro)).toBe(texto)
  })

  it.each([1, 9_999])('%i es menos de un centavo', (micro) => {
    expect(formatearUSD(micro)).toBe('menos de USD 0,01')
  })

  it.each([undefined, null, -1, -4_200_000, NaN, Infinity])('%s se muestra como «—»', (micro) => {
    expect(formatearUSD(micro)).toBe('—')
  })
})
