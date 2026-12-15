import type { Response } from 'express'
import { describe, it, expect, vi } from 'vitest'
import { cuentas } from './index'
import { verificarSesion, usuarioDe } from './logica/guardia'

const env = { CORREOS_PERMITIDOS: ['ana@ejemplo.com'] }

function autenticador(claims: object | null, correoVerificado: string | null = 'ana@ejemplo.com') {
  return {
    leerClaims: vi.fn(async () => claims as never),
    leerCorreoVerificado: vi.fn(async () => correoVerificado)
  }
}
const deAna = { sub: 'id-de-ana', email: 'Ana@Ejemplo.com', role: 'authenticated' }

describe('cuentas', () => {
  it('expone su contrato público', () => {
    expect(cuentas.nombre).toBe('cuentas')
  })
})

describe('guardia de sesión', () => {
  it.each([undefined, '', 'Bearer ', 'Basic abc', 'abc'])(
    'con Authorization = %j responde 401 sin consultar nada',
    async (cabecera) => {
      const auth = autenticador(deAna)
      await expect(verificarSesion(cabecera, env, auth)).rejects.toMatchObject({
        codigo: 'NO_AUTENTICADO'
      })
      expect(auth.leerClaims).not.toHaveBeenCalled()
      expect(auth.leerCorreoVerificado).not.toHaveBeenCalled()
    }
  )

  it.each([
    ['inválido', null],
    ['sin sub', { email: 'ana@ejemplo.com', role: 'authenticated' }],
    ['que no es de una cuenta', { sub: 'x', email: 'ana@ejemplo.com', role: 'service_role' }],
    ['anónimo', { ...deAna, is_anonymous: true }]
  ])('un token %s responde 401', async (_caso, claims) => {
    const auth = autenticador(claims)
    await expect(verificarSesion('Bearer t', env, auth)).rejects.toMatchObject({
      codigo: 'NO_AUTENTICADO'
    })
    expect(auth.leerCorreoVerificado).not.toHaveBeenCalled()
  })

  it.each([
    ['no está en la lista', { ...deAna, email: 'otra@ejemplo.com' }, 'otra@ejemplo.com'],
    ['no está verificado', deAna, null],
    ['verificado es otro', deAna, 'otra@ejemplo.com'],
    ['no viene en el token', { sub: 'x', role: 'authenticated' }, 'ana@ejemplo.com']
  ])('si el correo %s responde 403', async (_caso, claims, verificado) => {
    await expect(
      verificarSesion('Bearer t', env, autenticador(claims, verificado))
    ).rejects.toMatchObject({ codigo: 'SIN_PERMISO', message: 'Esta cuenta no está invitada' })
  })

  it('con invitación devuelve el usuario_id del token y el correo', async () => {
    await expect(verificarSesion('Bearer t', env, autenticador(deAna))).resolves.toEqual({
      usuarioId: 'id-de-ana',
      correo: 'ana@ejemplo.com'
    })
  })

  it('usuarioDe falla si la ruta no pasó por la guardia', () => {
    expect(() => usuarioDe({ locals: {} } as Response)).toThrow()
  })
})
