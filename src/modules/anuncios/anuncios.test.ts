import { describe, it, expect } from 'vitest'
import { anuncios } from './index'

describe('anuncios', () => {
  it('expone su contrato público', () => {
    expect(anuncios.nombre).toBe('anuncios')
  })
})
