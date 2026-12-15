// Subtítulos desde los tiempos por carácter de la voz (MON-002). Los segundos son relativos a la
// voz de su escena.

export type Alineacion = { letras: string[]; inicios_s: number[]; fines_s: number[] }
export type Palabra = { texto: string; inicio_s: number; fin_s: number }
export type Pagina = { palabras: Palabra[]; inicio_s: number; fin_s: number }

const MAX_PALABRAS = 4
const MAX_LETRAS = 24
const PAUSA_S = 0.4
const PERMANENCIA_S = 0.3
const CIERRA_FRASE = /[.,;:!?…]$/

const palabrasDe = ({ letras, inicios_s, fines_s }: Alineacion) => {
  if (letras.length !== inicios_s.length || letras.length !== fines_s.length) {
    throw new Error('Los tiempos no cuadran: letras, inicios_s y fines_s deben tener el mismo largo')
  }
  const palabras: Palabra[] = []
  let abierta: Palabra | null = null
  letras.forEach((letra, i) => {
    if (letra.trim() === '') {
      abierta = null
    } else if (abierta) {
      abierta.texto += letra
      abierta.fin_s = fines_s[i]
    } else {
      abierta = { texto: letra, inicio_s: inicios_s[i], fin_s: fines_s[i] }
      palabras.push(abierta)
    }
  })
  return palabras
}

export const paginas = (alineacion: Alineacion): Pagina[] => {
  const grupos: Palabra[][] = []
  for (const palabra of palabrasDe(alineacion)) {
    const grupo = grupos.at(-1)
    const anterior = grupo?.at(-1)
    const cabe =
      grupo &&
      anterior &&
      grupo.length < MAX_PALABRAS &&
      [...grupo, palabra].map((p) => p.texto).join(' ').length <= MAX_LETRAS &&
      !CIERRA_FRASE.test(anterior.texto) &&
      palabra.inicio_s - anterior.fin_s < PAUSA_S
    if (cabe) grupo.push(palabra)
    else grupos.push([palabra])
  }
  // Cada página se queda un momento después de su última palabra, sin pisar la siguiente.
  return grupos.map((palabras, i) => ({
    palabras,
    inicio_s: palabras[0].inicio_s,
    fin_s: Math.min(palabras[palabras.length - 1].fin_s + PERMANENCIA_S, grupos[i + 1]?.[0].inicio_s ?? Infinity)
  }))
}
