import { describe, it, expect } from 'vitest'
import { cuentas } from './index'

describe('cuentas', () => {
  it('expone su contrato público', () => {
    expect(cuentas.nombre).toBe('cuentas')
  })
})
