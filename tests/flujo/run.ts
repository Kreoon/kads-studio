// Ayuda de las pruebas con el run real: una cuenta, sus anuncios y cómo empujar sus esperas.
import { randomUUID } from 'node:crypto'
import { setTimeout as pausa } from 'node:timers/promises'
import { expect } from 'vitest'
import { getRun, resumeHook } from 'workflow/api'
import { arrancarAnuncio } from '../../src/modules/aprobaciones/index.server'
import { crearCuenta, type EscenaNueva } from './piezas'

export type FilaAnuncio = {
  estado: string
  progreso: number
  error_mensaje: string | null
  en_fila_desde: string | null
  workflow_run_id: string | null
  producto_id: string
}
type FilaGasto = { id: string; concepto: string; escena_id: string | null; estado: string; id_externo: string | null }
type FilaAprobacion = { id: string; motivo: string; decision: string; costo_estimado_microusd: number }
type FilaVersion = { numero: number; ruta_mp4: string }

export type Banco = Awaited<ReturnType<typeof crearRun>>

export async function crearRun(nombre: string) {
  const cuenta = await crearCuenta(nombre)
  const { usuarioId, api } = cuenta
  const [{ id: productoId }] = await api<{ id: string }[]>(`rest/v1/producto?usuario_id=eq.${usuarioId}&select=id`)
  const conArchivos: string[] = []
  const runs = new Set<string>()

  const anuncio = async (id: string) => (await api<FilaAnuncio[]>(`rest/v1/anuncio?id=eq.${id}`))[0]
  const gastos = (id: string) => api<FilaGasto[]>(`rest/v1/gasto?anuncio_id=eq.${id}&order=creado_en`)
  const aprobaciones = (id: string) => api<FilaAprobacion[]>(`rest/v1/aprobacion?anuncio_id=eq.${id}&order=creado_en`)
  const versiones = (id: string) => api<FilaVersion[]>(`rest/v1/version?anuncio_id=eq.${id}`)

  async function crearAnuncio(cambios: object = {}) {
    const [{ id }] = await api<{ id: string }[]>('rest/v1/anuncio', 'POST', {
      id: randomUUID(),
      usuario_id: usuarioId,
      producto_id: productoId,
      estilo: 'ugc',
      ...cambios
    })
    return id
  }

  async function run(id: string) {
    const runId = String((await anuncio(id)).workflow_run_id)
    runs.add(runId)
    return getRun(runId)
  }

  /** Un anuncio con su guion y el run cotizado esperando la respuesta. */
  async function anuncioPorAprobar(escenas: EscenaNueva[]) {
    const id = await crearAnuncio()
    conArchivos.push(id)
    await api('rest/v1/rpc/guardar_guion', 'POST', { p_usuario_id: usuarioId, p_anuncio_id: id, p_escenas: escenas })
    await arrancarAnuncio(usuarioId, id)
    await run(id)
    await expect.poll(async () => (await aprobaciones(id)).length, { timeout: 60_000 }).toBe(1)
    return id
  }

  /** Lo que hace la ruta del «sí»: registrarlo y avisar al run. */
  async function decirQueSi(id: string) {
    const pendiente = (await aprobaciones(id)).find((a) => a.decision === 'pendiente')!
    const { resultado } = await api<{ resultado: string }>('rest/v1/rpc/decidir_aprobacion', 'POST', {
      p_usuario_id: usuarioId,
      p_aprobacion_id: pendiente.id,
      p_decision: 'aprobada',
      p_costo_mostrado_microusd: pendiente.costo_estimado_microusd,
      p_tope_diario_microusd: 1_000_000_000_000,
      p_tope_mensual_microusd: 1_000_000_000_000
    })
    expect(resultado).toBe('ok')
    await resumeHook(`anuncio:${id}`, {})
  }

  /** Acorta las esperas del run hasta que se cumpla la condición. */
  async function hasta(id: string, condicion: () => Promise<boolean>) {
    const vivo = await run(id)
    for (;;) {
      if (await condicion()) return
      const estado = await vivo.status
      if (estado === 'failed' || estado === 'cancelled') throw new Error(`El run quedó ${estado}`)
      await vivo.wakeUp()
      await pausa(1000)
    }
  }

  /** Espera, sin despertarlo, a que termine una vuelta: nada reservado ni enviándose. */
  async function hastaQueRepose(id: string) {
    let previo = ''
    await expect
      .poll(
        async () => {
          const filas = await gastos(id)
          const quietas = filas.every((g) => g.estado === 'confirmado' || (g.estado === 'enviado' && g.id_externo))
          const foto = JSON.stringify(filas)
          const igual = filas.length > 0 && quietas && foto === previo
          previo = foto
          return igual
        },
        { timeout: 90_000, interval: 1500 }
      )
      .toBe(true)
  }

  async function descargar(ruta: string) {
    const clave = process.env.SUPABASE_SECRET_KEY!
    const res = await fetch(`${process.env.VITE_SUPABASE_URL}/storage/v1/object/videos/${ruta}`, {
      headers: { apikey: clave, authorization: `Bearer ${clave}` }
    })
    expect(res.status).toBe(200)
    return { tipo: res.headers.get('content-type'), bytes: Buffer.from(await res.arrayBuffer()) }
  }

  async function cancelarRuns() {
    for (const runId of runs) {
      const vivo = getRun(runId)
      if ((await vivo.status) === 'running') await vivo.cancel()
    }
    runs.clear()
  }

  async function borrarArchivo(bucket: string, ruta: string) {
    const clave = process.env.SUPABASE_SECRET_KEY!
    await fetch(`${process.env.VITE_SUPABASE_URL}/storage/v1/object/${bucket}/${ruta}`, {
      method: 'DELETE',
      headers: { apikey: clave, authorization: `Bearer ${clave}` }
    })
  }

  async function borrar() {
    await cancelarRuns()
    const todos = await api<{ id: string }[]>(`rest/v1/anuncio?usuario_id=eq.${usuarioId}&select=id`)
    for (const { id } of todos) {
      for (const version of await versiones(id)) await borrarArchivo('videos', version.ruta_mp4)
      for (const bucket of ['clips', 'audios']) {
        for (const archivo of await cuenta.archivos(bucket, id)) await borrarArchivo(bucket, `${usuarioId}/${id}/${archivo}`)
      }
    }
    await cuenta.borrar()
  }

  return {
    cuenta,
    usuarioId,
    anuncio,
    gastos,
    aprobaciones,
    versiones,
    crearAnuncio,
    anuncioPorAprobar,
    decirQueSi,
    run,
    hasta,
    hastaQueRepose,
    descargar,
    cancelarRuns,
    borrar
  }
}
