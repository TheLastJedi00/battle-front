import { describe, expect, it } from 'vitest'
import { LOUNGE_ROOF_TINTS, pickRoofTint } from './buildingVariation'

describe('pickRoofTint', () => {
  it('é determinístico por id', () => {
    expect(pickRoofTint('lounge-3')).toEqual(pickRoofTint('lounge-3'))
  })

  it('sempre devolve um tom da paleta', () => {
    for (let i = 1; i <= 9; i++) {
      expect(LOUNGE_ROOF_TINTS).toContainEqual(pickRoofTint(`lounge-${i}`))
    }
  })

  it('distribui os lounges vizinhos (1, 2, 4) em tons diferentes', () => {
    const tints = new Set(['lounge-1', 'lounge-2', 'lounge-4'].map((id) => pickRoofTint(id).roof))
    expect(tints.size).toBeGreaterThan(1)
  })
})
