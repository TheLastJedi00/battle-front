import { describe, expect, it } from 'vitest'
import { DIRECTION_VECTORS, isBlocked, isInside, tryMove } from './grid'
import type { MapData, PlayerGridState } from './types'

const map: MapData = {
  width: 3,
  height: 3,
  ground: Array(9).fill(1),
  blocked: [false, true, false, false, false, false, false, false, false],
  objects: [],
  spawn: { x: 1, y: 1 },
}

describe('grid logic', () => {
  it('define DIRECTION_VECTORS nas 4 direções', () => {
    expect(DIRECTION_VECTORS).toEqual({
      up: { x: 0, y: -1 },
      down: { x: 0, y: 1 },
      left: { x: -1, y: 0 },
      right: { x: 1, y: 0 },
    })
  })

  it('isInside verifica limites do mapa', () => {
    expect(isInside(map, { x: 0, y: 0 })).toBe(true)
    expect(isInside(map, { x: 2, y: 2 })).toBe(true)
    expect(isInside(map, { x: -1, y: 0 })).toBe(false)
    expect(isInside(map, { x: 3, y: 1 })).toBe(false)
    expect(isInside(map, { x: 1, y: -1 })).toBe(false)
    expect(isInside(map, { x: 1, y: 3 })).toBe(false)
  })

  it('isBlocked retorna true fora do mapa e em tiles bloqueados', () => {
    expect(isBlocked(map, { x: -1, y: 0 })).toBe(true)
    expect(isBlocked(map, { x: 1, y: 0 })).toBe(true)
    expect(isBlocked(map, { x: 1, y: 1 })).toBe(false)
  })

  it('tryMove avança quando destino está livre sem mutar o estado', () => {
    const initial: PlayerGridState = { pos: { x: 1, y: 1 }, facing: 'down' }
    const result = tryMove(map, initial, 'right')

    expect(result).toEqual({
      moved: true,
      state: { pos: { x: 2, y: 1 }, facing: 'right' },
    })
    expect(initial).toEqual({ pos: { x: 1, y: 1 }, facing: 'down' })
  })

  it('tryMove vira sem andar quando destino está bloqueado ou fora do mapa', () => {
    const blockedRes = tryMove(map, { pos: { x: 1, y: 1 }, facing: 'down' }, 'up')
    expect(blockedRes).toEqual({
      moved: false,
      state: { pos: { x: 1, y: 1 }, facing: 'up' },
    })

    const outRes = tryMove(map, { pos: { x: 0, y: 1 }, facing: 'right' }, 'left')
    expect(outRes).toEqual({
      moved: false,
      state: { pos: { x: 0, y: 1 }, facing: 'left' },
    })
  })
})
