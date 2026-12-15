// Un run por anuncio (masterplan/api.md › Trabajo en segundo plano). Se arranca con
// arrancarAnuncio(). Por ahora llega hasta la respuesta de la persona; generar y montar vienen después.
import { createHook, sleep } from 'workflow'
import { prepararDecision, vencerDecision } from '../src/modules/aprobaciones/index.server'

export async function anuncio(usuarioId: string, anuncioId: string) {
  'use workflow'

  // Lo que llega por el hook es solo un aviso de «mira la base»: la decisión vale la que quedó ahí.
  const hook = createHook({ token: `anuncio:${anuncioId}` })
  const avisos = hook[Symbol.asyncIterator]()
  // Se pide el siguiente solo cuando este llega: uno abandonado se llevaría el aviso.
  let aviso = avisos.next()

  for (;;) {
    const actual = await preparar(usuarioId, anuncioId)
    if (actual.decision !== 'pendiente') return actual.decision

    // El plazo son los 8 días de la base; el mínimo evita girar en falso si los relojes difieren.
    const plazo = new Date(Math.max(Date.parse(actual.expira_en), Date.now() + 60_000))
    const avisado = await Promise.race([aviso.then(() => true), sleep(plazo).then(() => false)])
    if (avisado) aviso = avisos.next()
    else await vencer(usuarioId, actual.id)
  }
}

async function preparar(usuarioId: string, anuncioId: string) {
  'use step'

  return prepararDecision(usuarioId, anuncioId)
}

async function vencer(usuarioId: string, aprobacionId: string) {
  'use step'

  await vencerDecision(usuarioId, aprobacionId)
}
