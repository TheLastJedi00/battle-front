import { describe, expect, it } from 'vitest'
import { footprintAnchor, tileToWorld } from './coords'

describe('coords helpers', () => {
  it('converte tile (0,0) para [0.5, 0, 0.5]', () => {
    expect(tileToWorld({ x: 0, y: 0 })).toEqual([0.5, 0, 0.5])
    expect(tileToWorld({ x: 20, y: 26 })).toEqual([20.5, 0, 26.5])
  })

  it('calcula footprintAnchor na base frontal do objeto', () => {
    expect(
      footprintAnchor({
        id: 1,
        kind: 'building',
        variant: 'facility-a',
        x: 8,
        y: 6,
        w: 4,
        h: 3,
      }),
    ).toEqual([10, 0, 9])

    expect(
      footprintAnchor({
        id: 2,
        kind: 'tree',
        variant: 'pine',
        x: 3,
        y: 5,
        w: 1,
        h: 1,
      }),
    ).toEqual([3.5, 0, 6])
  })
})
