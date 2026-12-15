import { describe, expect, it } from 'vitest'
import { leerEnvCliente } from './env'
import { correoPermitido, leerEnvServidor } from './env.server'
import { ErrorApi, respuestaDeError } from './errores'

const cliente = {
  VITE_SUPABASE_URL: 'https://ejemplo.supabase.co',
  VITE_SUPABASE_PUBLISHABLE_KEY: 'publica-de-prueba'
}
const servidor = {
  VITE_SUPABASE_URL: 'https://ejemplo.supabase.co',
  SUPABASE_SECRET_KEY: 'secreta-de-prueba'
}
const clavesReales = {
  APIMART_API_KEY: 'a',
  ELEVENLABS_API_KEY: 'e',
  ELEVENLABS_VOCES: 'voz-1',
  CRON_SECRET: 'c'
}

describe('variables obligatorias', () => {
  it.each(Object.keys(cliente))('el navegador no arranca sin %s y la nombra', (nombre) => {
    expect(() => leerEnvCliente({ ...cliente, [nombre]: undefined })).toThrow(nombre)
  })

  it.each(Object.keys(servidor))('el servidor no arranca sin %s y la nombra', (nombre) => {
    expect(() => leerEnvServidor({ ...servidor, [nombre]: '' })).toThrow(nombre)
  })

  it.each(Object.keys(clavesReales))('con gasto real no arranca sin %s', (nombre) => {
    const fuente = { ...servidor, ...clavesReales, MODO_PRUEBA: '0', [nombre]: undefined }
    expect(() => leerEnvServidor(fuente)).toThrow(nombre)
  })

  it('nombra todas las que faltan de una vez', () => {
    expect(() => leerEnvServidor({ MODO_PRUEBA: '0' })).toThrow(
      /SUPABASE_SECRET_KEY.*APIMART_API_KEY/
    )
  })

  it('no repite en el error el valor recibido', () => {
    const fuente = { ...servidor, MODO_PRUEBA: 'valor-privado' }
    expect(() => leerEnvServidor(fuente)).toThrow('MODO_PRUEBA')
    expect(() => leerEnvServidor(fuente)).not.toThrow('valor-privado')
  })
})

describe('MODO_PRUEBA', () => {
  it.each([undefined, ''])('vale 1 si llega %j', (valor) => {
    expect(leerEnvServidor({ ...servidor, MODO_PRUEBA: valor }).MODO_PRUEBA).toBe('1')
  })

  it('vale 0 solo si se pide', () => {
    const env = leerEnvServidor({ ...servidor, ...clavesReales, MODO_PRUEBA: '0' })
    expect(env.MODO_PRUEBA).toBe('0')
  })
})

describe('invitación y topes', () => {
  it.each([undefined, '', ' , '])('con CORREOS_PERMITIDOS = %j nadie pasa', (valor) => {
    const env = leerEnvServidor({ ...servidor, CORREOS_PERMITIDOS: valor })
    expect(correoPermitido(env, 'ana@ejemplo.com')).toBe(false)
    expect(correoPermitido(env, '')).toBe(false)
  })

  it('pasa solo quien está en la lista, sin distinguir mayúsculas', () => {
    const env = leerEnvServidor({
      ...servidor,
      CORREOS_PERMITIDOS: ' Ana@Ejemplo.com, leo@ejemplo.com'
    })
    expect(correoPermitido(env, 'ana@ejemplo.com')).toBe(true)
    expect(correoPermitido(env, 'LEO@ejemplo.com')).toBe(true)
    expect(correoPermitido(env, 'otra@ejemplo.com')).toBe(false)
  })

  it('usa 20 y 150 dólares si no hay topes', () => {
    const env = leerEnvServidor(servidor)
    expect([env.TOPE_DIARIO_USD, env.TOPE_MENSUAL_USD]).toEqual([20, 150])
  })

  it('no arranca con un tope que no es un número', () => {
    expect(() => leerEnvServidor({ ...servidor, TOPE_DIARIO_USD: 'veinte' })).toThrow(
      'TOPE_DIARIO_USD'
    )
  })
})

describe('sobre de error', () => {
  it('un error no controlado responde INTERNO sin traza ni secretos', () => {
    const error = new Error('falló con la clave sk-secreta-123')
    const { estado, cuerpo } = respuestaDeError(error, 'req-1')
    expect(estado).toBe(500)
    expect(cuerpo).toEqual({
      error: {
        codigo: 'INTERNO',
        mensaje: 'Algo falló de nuestro lado. Inténtalo de nuevo.',
        campos: {},
        requestId: 'req-1'
      }
    })
    expect(JSON.stringify(cuerpo)).not.toMatch(/sk-secreta|env\.test|stack/)
  })

  it('un error INTERNO lanzado a propósito tampoco muestra su mensaje', () => {
    const { cuerpo } = respuestaDeError(new ErrorApi('INTERNO', 'clave sk-secreta-123'), 'req-2')
    expect(JSON.stringify(cuerpo)).not.toContain('sk-secreta')
  })

  it('un error controlado conserva código, mensaje y campos', () => {
    const error = new ErrorApi('VALIDACION', 'Falta el nombre del producto.', { nombre: 'vacío' })
    expect(respuestaDeError(error, 'req-3')).toEqual({
      estado: 400,
      cuerpo: {
        error: {
          codigo: 'VALIDACION',
          mensaje: 'Falta el nombre del producto.',
          campos: { nombre: 'vacío' },
          requestId: 'req-3'
        }
      }
    })
  })

  it.each([
    ['NO_AUTENTICADO', 401],
    ['SIN_PERMISO', 403],
    ['NO_ENCONTRADO', 404],
    ['CONFLICTO', 409],
    ['TOPE', 402],
    ['LIMITE', 429]
  ] as const)('%s responde %i', (codigo, estado) => {
    expect(respuestaDeError(new ErrorApi(codigo, 'x'), 'r').estado).toBe(estado)
  })

  it('crea un requestId si no le dan uno', () => {
    expect(respuestaDeError(new Error('x')).cuerpo.error.requestId).toMatch(/^[0-9a-f-]{36}$/)
  })
})
