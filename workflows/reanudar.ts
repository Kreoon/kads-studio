// «Continuar» (ANU-008): otro run del mismo anuncio. No tiene lógica propia: el run de
// workflows/anuncio.ts lee la base y sigue donde quedó (montar, o esperar el «sí»).
import { setTimeout as pausa } from 'node:timers/promises'
import { getRun } from 'workflow/api'
import { arrancarAnuncio } from '../src/modules/aprobaciones/index.server'

const VUELTAS = 20
const PAUSA_MS = 500

/**
 * El anuncio queda en error un instante antes de que su run termine; mientras viva, conserva el
 * aviso y uno nuevo no arrancaría. Por eso se espera a que termine.
 */
async function esperarAlAnterior(runId: string) {
  const anterior = getRun(runId)
  for (let i = 0; i < VUELTAS; i++) {
    if (!(await anterior.exists)) return
    const estado = await anterior.status
    if (estado !== 'pending' && estado !== 'running') return
    await pausa(PAUSA_MS)
  }
  throw new Error('El run anterior sigue vivo')
}

export async function reanudar(usuarioId: string, anuncioId: string, runAnterior: string | null) {
  if (runAnterior) await esperarAlAnterior(runAnterior)
  await arrancarAnuncio(usuarioId, anuncioId)
}
