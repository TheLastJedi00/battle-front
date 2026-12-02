import { describe, expect, it } from 'vitest'
import { frameFor } from './spriteFrames'

describe('frameFor', () => {
  it('mapeia a direção para a linha correta do spritesheet', () => {
    expect(frameFor('down', false, 0)).toEqual({ col: 0, row: 0 })
    expect(frameFor('left', false, 0)).toEqual({ col: 0, row: 1 })
    expect(frameFor('right', false, 0)).toEqual({ col: 0, row: 2 })
    expect(frameFor('up', false, 0)).toEqual({ col: 0, row: 3 })
  })

  it('retorna coluna 0 quando parado independente do tempo', () => {
    expect(frameFor('down', false, 1.5)).toEqual({ col: 0, row: 0 })
  })

  it('cicla [0, 1, 0, 2] a 8 fps quando andando', () => {
    expect(frameFor('down', true, 0 / 8).col).toBe(0)
    expect(frameFor('down', true, 1 / 8).col).toBe(1)
    expect(frameFor('down', true, 2 / 8).col).toBe(0)
    expect(frameFor('down', true, 3 / 8).col).toBe(2)
    expect(frameFor('down', true, 4 / 8).col).toBe(0)
  })
})
