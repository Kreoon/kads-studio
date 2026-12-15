import { describe, it, expect } from 'vitest'
import { montaje } from './index'

describe('montaje', () => {
  it('expone su contrato público', () => {
    expect(montaje.nombre).toBe('montaje')
  })
})
