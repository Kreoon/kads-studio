import { sleep } from 'workflow'

export async function salud() {
  'use workflow'

  await sleep('1s')
  return responder()
}

async function responder() {
  'use step'

  return { ok: true }
}
