const MICRO_POR_CENTAVO = 10_000

/** Dinero en micro-USD como «USD 4,20», redondeado hacia arriba. Sin monto válido: «—». */
export function formatearUSD(micro: number | null | undefined): string {
  if (micro == null || !Number.isFinite(micro) || micro < 0) return '—'
  if (micro > 0 && micro < MICRO_POR_CENTAVO) return 'menos de USD 0,01'
  const centavos = Math.ceil(micro / MICRO_POR_CENTAVO)
  const enteros = String(Math.floor(centavos / 100)).replace(/\B(?=(\d{3})+$)/g, '.')
  return `USD ${enteros},${String(centavos % 100).padStart(2, '0')}`
}
