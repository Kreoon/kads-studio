import { describe, it, expect } from 'vitest'
import { productos } from './index'

describe('productos', () => {
  it('expone su contrato público', () => {
    expect(productos.nombre).toBe('productos')
  })
})
