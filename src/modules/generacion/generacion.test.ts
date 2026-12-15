import { describe, it, expect } from 'vitest'
import { generacion } from './index'

describe('generacion', () => {
  it('expone su contrato público', () => {
    expect(generacion.nombre).toBe('generacion')
  })
})
