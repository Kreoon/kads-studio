import { describe, it, expect } from 'vitest'
import { aprobaciones } from './index'

describe('aprobaciones', () => {
  it('expone su contrato público', () => {
    expect(aprobaciones.nombre).toBe('aprobaciones')
  })
})
