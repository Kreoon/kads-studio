// MON-004: a la máquina de montaje solo le llegan enlaces firmados. Se revisa todo lo que recibe,
// en este equipo (entorno y manifiesto) y en Vercel Sandbox (opciones, archivos y comando).
import { readFile } from 'node:fs/promises'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { montar } from '../../src/modules/montaje/index.server'

const entregado = vi.hoisted(() => ({ local: [] as unknown[], nube: [] as unknown[], manifiestos: [] as string[] }))

vi.mock('node:child_process', async (original) => {
  const { readFileSync } = await import('node:fs')
  return {
    ...(await original<typeof import('node:child_process')>()),
    spawn: (orden: string, args: string[], opciones: object) => {
      entregado.local.push({ orden, args, opciones })
      entregado.manifiestos.push(readFileSync(args[1], 'utf8'))
      const proceso = { pid: process.pid, on: () => proceso }
      return proceso
    }
  }
})

vi.mock('@vercel/sandbox', () => ({
  Sandbox: {
    create: async (opciones: object) => {
      entregado.nube.push(opciones)
      return {
        name: 'maquina-de-prueba',
        mkDir: async () => {},
        writeFiles: async (archivos: { path: string; content: Buffer }[]) => {
          entregado.nube.push(...archivos.map((a) => ({ path: a.path, content: a.content.toString('utf8') })))
        },
        runCommand: async (comando: object) => {
          entregado.nube.push(comando)
          return { cmdId: 'comando-1' }
        }
      }
    }
  }
}))

vi.mock('../../src/modules/montaje/datos/videos', () => ({
  leerAnuncio: async () => ({
    estado: 'montando',
    rutaMusica: 'u/a/musica.mp3',
    escenas: [
      {
        texto_voz: 'Hola',
        duracion_s: 2,
        alineacion: { letras: ['a'], inicios_s: [0], fines_s: [1] },
        ruta_clip: 'u/a/1.mp4',
        ruta_audio: 'u/a/1.mp3',
        ruta_efecto: null
      }
    ]
  }),
  firmarLectura: async (bucket: string, ruta: string) => `https://base.prueba/${bucket}/${ruta}?token=firmado`,
  firmarSubida: async (ruta: string) => `https://base.prueba/videos/${ruta}?token=subida`
}))

const CLAVES = [
  'SUPABASE_SECRET_KEY',
  'APIMART_API_KEY',
  'ELEVENLABS_API_KEY',
  'AI_GATEWAY_API_KEY',
  'CRON_SECRET',
  'VERCEL_TOKEN',
  'DB_PRUEBAS_URL'
]

beforeAll(() => {
  for (const nombre of CLAVES) vi.stubEnv(nombre, `centinela-${nombre}`)
})

const sinClaves = (algo: unknown) => {
  const texto = JSON.stringify(algo)
  for (const nombre of CLAVES) {
    expect(texto).not.toContain(`centinela-${nombre}`)
    expect(texto).not.toContain(nombre)
  }
}

describe('MON-004: la máquina de montaje no recibe claves', () => {
  it('en este equipo: el proceso arranca con un entorno de lista cerrada y solo enlaces firmados', async () => {
    vi.stubEnv('MODO_PRUEBA', '1')
    expect(await montar('u', 'a')).toMatchObject({ estado: 'montando', trabajo: { intento: 1 } })

    expect(entregado.local).toHaveLength(1)
    expect(entregado.nube).toHaveLength(0)
    sinClaves([entregado.local, entregado.manifiestos])
    const manifiesto = JSON.parse(entregado.manifiestos[0])
    expect(manifiesto.subida).toContain('videos/u/a/1.mp4?token=')
    expect(manifiesto.escenas[0].clip).toContain('?token=')
  })

  it('en Vercel Sandbox (sin verificar contra Vercel): sin variables, no persistente y sin claves', async () => {
    vi.stubEnv('MODO_PRUEBA', '0')
    expect(await montar('u', 'a')).toEqual({
      estado: 'montando',
      trabajo: { intento: 1, id: 'maquina-de-prueba comando-1' }
    })

    const [opciones] = entregado.nube as [Record<string, unknown>]
    expect(opciones.persistent).toBe(false)
    expect(opciones).not.toHaveProperty('env')
    expect(entregado.nube.at(-1)).toMatchObject({ detached: true })
    expect(entregado.nube.at(-1)).not.toHaveProperty('env')
    // El comando no lleva enlaces: van en el archivo del manifiesto.
    expect(JSON.stringify(entregado.nube.at(-1))).not.toContain('token=')
    const rutas = entregado.nube.flatMap((a) => (a as { path?: string }).path ?? [])
    expect(rutas).toEqual(expect.arrayContaining(['package.json', 'manifiesto.json', 'montaje/render.mjs']))
    sinClaves(entregado.nube)
  })

  it('el script que corre en la máquina no lee ninguna clave', async () => {
    const script = await readFile('montaje/render.mjs', 'utf8')
    const variables = [...script.matchAll(/process\.env\.(\w+)/g)].map((m) => m[1])
    expect(new Set(variables)).toEqual(new Set(['MONTAJE_NAVEGADOR', 'MONTAJE_PUERTO']))
  })
})
