import { describe, it, expect } from 'vitest'
import { guiones } from './index'

describe('guiones', () => {
  it('expone su contrato público', () => {
    expect(guiones.nombre).toBe('guiones')
  })
})
