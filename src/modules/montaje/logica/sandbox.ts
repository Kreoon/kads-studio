// Montar un anuncio en una máquina aparte que solo recibe enlaces firmados (MON-003, 004 y 005).
// Con MODO_PRUEBA=0 la máquina es Vercel Sandbox; si no, un proceso en este mismo equipo.
// Las dos corren montaje/render.mjs con el mismo manifiesto.
import { Sandbox } from '@vercel/sandbox'
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { dejarEnError, firmarLectura, firmarSubida, leerAnuncio, publicarVersion } from '../datos/videos'

const INTENTOS = 3
const MENSAJE_ERROR = 'No pudimos montar tu video. Tus escenas están guardadas y no se cobró nada por este paso.'

/** Lo que hay que guardar entre llamadas: es serializable. */
export type Trabajo = { intento: number; id: string }
export type Montaje =
  | { estado: 'montando'; trabajo: Trabajo }
  | { estado: 'listo' }
  | { estado: 'error'; mensaje: string }

type Maquina = {
  lanzar(manifiesto: string): Promise<string>
  consultar(id: string): Promise<'corriendo' | 'ok' | 'fallo'>
  cerrar(id: string): Promise<void>
}

// ---------- En este equipo (modo prueba) ----------

// Lista cerrada: el proceso no hereda ninguna clave del servidor.
const HEREDADAS = [
  'PATH', 'Path', 'HOME', 'USERPROFILE', 'LOCALAPPDATA', 'APPDATA', 'SystemRoot', 'TEMP', 'TMP', 'TMPDIR',
  'MONTAJE_PUERTO', 'MONTAJE_NAVEGADOR'
]

const leer = (ruta: string) => readFile(ruta, 'utf8').catch(() => null)

const sigueVivo = (pid: number) => {
  try {
    return process.kill(pid, 0)
  } catch {
    return false
  }
}

const local: Maquina = {
  async lanzar(manifiesto) {
    const carpeta = await mkdtemp(join(tmpdir(), 'kads-montaje-'))
    const salida = join(carpeta, 'anuncio.mp4')
    await writeFile(join(carpeta, 'manifiesto.json'), manifiesto)
    const proceso = spawn(
      process.execPath,
      [join(process.cwd(), 'montaje', 'render.mjs'), join(carpeta, 'manifiesto.json'), salida],
      {
        env: Object.fromEntries(HEREDADAS.flatMap((n) => (process.env[n] ? [[n, process.env[n]]] : []))) as NodeJS.ProcessEnv,
        stdio: 'ignore'
      }
    )
    const terminar = (codigo: number | null) => {
      writeFileSync(join(carpeta, 'fin'), String(codigo ?? 1))
      // El MP4 ya está subido y el manifiesto trae enlaces firmados: no se quedan en disco.
      void Promise.all([rm(salida, { force: true }), rm(join(carpeta, 'manifiesto.json'), { force: true })])
    }
    proceso.on('exit', terminar).on('error', () => terminar(1))
    await writeFile(join(carpeta, 'pid'), String(proceso.pid))
    return carpeta
  },
  async consultar(carpeta) {
    const fin = await leer(join(carpeta, 'fin'))
    if (fin !== null) return fin === '0' ? 'ok' : 'fallo'
    const pid = Number(await leer(join(carpeta, 'pid')))
    return pid && sigueVivo(pid) ? 'corriendo' : 'fallo'
  },
  async cerrar(carpeta) {
    await rm(carpeta, { recursive: true, force: true })
  }
}

// ---------- Vercel Sandbox (MODO_PRUEBA=0) ----------
// SIN VERIFICAR: escrito según vercel.com/docs/sandbox/sdk-reference y los tipos de @vercel/sandbox
// 5.3.1 (consultados el 2026-12-14). Nunca se ha ejecutado en una cuenta de Vercel.

const LIMITE_MS = 30 * 60 * 1000
// Bibliotecas de Chrome según remotion.dev/docs/miscellaneous/linux-dependencies (Ubuntu 24.04).
const BIBLIOTECAS =
  'libnss3 libdbus-1-3 libatk1.0-0 libatk-bridge2.0-0 libasound2t64 libxrandr2 libxkbcommon-dev ' +
  'libxfixes3 libxcomposite1 libxdamage1 libgbm-dev libcups2 libcairo2 libpango-1.0-0'
const PAQUETES = ['@remotion/bundler', '@remotion/renderer', 'remotion', 'react', 'react-dom']

const archivosDelMontaje = async () => {
  const { dependencies } = JSON.parse(await readFile(join(process.cwd(), 'package.json'), 'utf8'))
  const paquete = { type: 'module', dependencies: Object.fromEntries(PAQUETES.map((p) => [p, dependencies[p]])) }
  const entradas = await readdir(join(process.cwd(), 'montaje'), { recursive: true, withFileTypes: true })
  const archivos = await Promise.all(
    entradas
      .filter((e) => e.isFile())
      .map(async (e) => {
        const ruta = join(e.parentPath, e.name)
        const destino = ruta.slice(process.cwd().length + 1).replaceAll('\\', '/')
        return { path: destino, content: await readFile(ruta) }
      })
  )
  return [{ path: 'package.json', content: Buffer.from(JSON.stringify(paquete)) }, ...archivos]
}

const buscar = (id: string) => {
  const [nombre, comando] = id.split(' ')
  return Sandbox.get({ name: nombre, resume: false }).then((sandbox) => ({ sandbox, comando }))
}

const nube: Maquina = {
  async lanzar(manifiesto) {
    // Sin `env`: la máquina no recibe ninguna variable nuestra.
    const sandbox = await Sandbox.create({
      image: 'vercel/sandbox/node:24',
      persistent: false,
      timeout: LIMITE_MS,
      resources: { vcpus: 4 }
    })
    try {
      await sandbox.mkDir('montaje')
      await sandbox.mkDir('montaje/fuentes')
      // Los enlaces van en un archivo: los argumentos de un comando quedan guardados en Vercel.
      await sandbox.writeFiles([
        ...(await archivosDelMontaje()),
        { path: 'manifiesto.json', content: Buffer.from(manifiesto) }
      ])
      const comando = await sandbox.runCommand({
        cmd: 'bash',
        args: [
          '-c',
          `set -e; sudo apt-get update; sudo apt-get install -y ${BIBLIOTECAS}; npm install --no-audit --no-fund; ` +
            'node montaje/render.mjs manifiesto.json anuncio.mp4'
        ],
        detached: true
      })
      return `${sandbox.name} ${comando.cmdId}`
    } catch (error) {
      await sandbox.stop()
      throw error
    }
  },
  async consultar(id) {
    const { sandbox, comando } = await buscar(id)
    if (sandbox.status !== 'running') return 'fallo'
    const { exitCode } = await sandbox.getCommand(comando)
    if (exitCode === null) return 'corriendo'
    return exitCode === 0 ? 'ok' : 'fallo'
  },
  async cerrar(id) {
    const { sandbox } = await buscar(id)
    await sandbox.stop()
  }
}

// ---------- El montaje ----------

const maquina = () => (process.env.MODO_PRUEBA === '0' ? nube : local)

const rutaMp4 = (usuarioId: string, anuncioId: string) => `${usuarioId}/${anuncioId}/1.mp4`

async function manifiestoDe(usuarioId: string, anuncioId: string) {
  const { escenas, rutaMusica } = await leerAnuncio(usuarioId, anuncioId)
  return JSON.stringify({
    escenas: await Promise.all(
      escenas.map(async (e) => ({
        clip: await firmarLectura('clips', e.ruta_clip),
        voz: await firmarLectura('audios', e.ruta_audio),
        efecto: e.ruta_efecto ? await firmarLectura('audios', e.ruta_efecto) : null,
        duracion_s: e.duracion_s,
        alineacion: e.alineacion
      }))
    ),
    musica: await firmarLectura('audios', rutaMusica),
    subida: await firmarSubida(rutaMp4(usuarioId, anuncioId))
  })
}

// Un arranque que falla (una pieza que no está, la máquina que no abre) también gasta un intento.
async function lanzar(usuarioId: string, anuncioId: string, desde: number): Promise<Montaje> {
  for (let intento = desde; intento <= INTENTOS; intento++) {
    try {
      const id = await maquina().lanzar(await manifiestoDe(usuarioId, anuncioId))
      return { estado: 'montando', trabajo: { intento, id } }
    } catch (error) {
      // Solo el mensaje: el objeto de error podría arrastrar enlaces firmados.
      console.error(`Montaje ${anuncioId}, intento ${intento}: ${(error as Error).message}`)
    }
  }
  await dejarEnError(usuarioId, anuncioId, MENSAJE_ERROR)
  return { estado: 'error', mensaje: MENSAJE_ERROR }
}

/**
 * Avanza un paso el montaje de un anuncio en `montando`. Sin `trabajo`, lo lanza; con el `trabajo`
 * que devolvió la llamada anterior, lo consulta. Se repite (con una espera) mientras responda
 * `montando`. No genera piezas ni cobra.
 */
export async function montar(usuarioId: string, anuncioId: string, trabajo?: Trabajo): Promise<Montaje> {
  const { estado, escenas } = await leerAnuncio(usuarioId, anuncioId)
  if (estado === 'listo') return { estado: 'listo' }
  if (estado === 'error') return { estado: 'error', mensaje: MENSAJE_ERROR }
  if (estado !== 'montando') throw new Error(`El anuncio está en «${estado}», no en «montando»`)

  if (!trabajo) return lanzar(usuarioId, anuncioId, 1)

  const situacion = await maquina().consultar(trabajo.id)
  if (situacion === 'corriendo') return { estado: 'montando', trabajo }
  if (situacion === 'fallo') {
    await maquina().cerrar(trabajo.id)
    return lanzar(usuarioId, anuncioId, trabajo.intento + 1)
  }

  await publicarVersion(usuarioId, anuncioId, {
    numero: 1,
    gancho: escenas[0].texto_voz,
    rutaMp4: rutaMp4(usuarioId, anuncioId),
    duracionS: Number(escenas.reduce((total, e) => total + Number(e.duracion_s), 0).toFixed(2))
  })
  await maquina().cerrar(trabajo.id)
  return { estado: 'listo' }
}
