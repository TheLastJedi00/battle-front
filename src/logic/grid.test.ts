import { describe, expect, it } from 'vitest'
import { MB_JUMP_EAST, MB_JUMP_SOUTH } from './behaviors'
import { canTransitionElevation, DIRECTION_VECTORS, isBlocked, isInside, tryMove } from './grid'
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
      kind: 'walk',
      state: { pos: { x: 2, y: 1 }, facing: 'right' },
    })
    expect(initial).toEqual({ pos: { x: 1, y: 1 }, facing: 'down' })
  })

  it('tryMove vira sem andar quando destino está bloqueado ou fora do mapa', () => {
    const blockedRes = tryMove(map, { pos: { x: 1, y: 1 }, facing: 'down' }, 'up')
    expect(blockedRes).toEqual({
      moved: false,
      kind: 'none',
      state: { pos: { x: 1, y: 1 }, facing: 'up' },
    })

    const outRes = tryMove(map, { pos: { x: 0, y: 1 }, facing: 'right' }, 'left')
    expect(outRes).toEqual({
      moved: false,
      kind: 'none',
      state: { pos: { x: 0, y: 1 }, facing: 'left' },
    })
  })
})

describe('elevation & ledge logic', () => {
  it('canTransitionElevation segue regras do GBA (igual, 0 transição, 15 ponte)', () => {
    expect(canTransitionElevation(3, 3)).toBe(true)
    expect(canTransitionElevation(3, 0)).toBe(true)
    expect(canTransitionElevation(0, 4)).toBe(true)
    expect(canTransitionElevation(3, 15)).toBe(true)
    expect(canTransitionElevation(15, 4)).toBe(true)
    expect(canTransitionElevation(3, 4)).toBe(false)
  })

  it('tryMove bloqueia elevação incompatível e permite transição via elevação 0', () => {
    const elevMap: MapData = {
      width: 3,
      height: 2,
      ground: Array(6).fill(1),
      blocked: Array(6).fill(false),
      elevation: [3, 4, 4, 3, 0, 4],
      objects: [],
      spawn: { x: 0, y: 0 },
    }

    // Direct 3 -> 4 blocked
    const blocked = tryMove(elevMap, { pos: { x: 0, y: 0 }, facing: 'down', elevation: 3 }, 'right')
    expect(blocked.moved).toBe(false)
    expect(blocked.kind).toBe('none')

    // Go south (3 -> 3), then east onto stair (0), then east onto 4
    const s1 = tryMove(elevMap, { pos: { x: 0, y: 0 }, facing: 'down', elevation: 3 }, 'down')
    expect(s1.moved).toBe(true)
    const s2 = tryMove(elevMap, s1.state, 'right')
    expect(s2.moved).toBe(true)
    expect(s2.state.elevation).toBe(0)
    const s3 = tryMove(elevMap, s2.state, 'right')
    expect(s3.moved).toBe(true)
    expect(s3.state.pos).toEqual({ x: 2, y: 1 })
    expect(s3.state.elevation).toBe(4)
  })

  it('tryMove pula 2 tiles em ledge na direção permitida e bloqueia na contrária ou se aterrissagem bloqueada', () => {
    const ledgeMap: MapData = {
      width: 4,
      height: 3,
      ground: Array(12).fill(1),
      blocked: [
        false, false, false, false,
        true, true, false, false,
        false, true, false, false,
      ],
      elevation: Array(12).fill(3),
      behaviors: [
        0, 0, MB_JUMP_EAST, 0,
        MB_JUMP_SOUTH, MB_JUMP_SOUTH, 0, 0,
        0, 0, 0, 0,
      ],
      objects: [],
      spawn: { x: 0, y: 0 },
    }

    // Jump south from (0,0) over ledge at (0,1) -> lands on (0,2)
    const jumpDown = tryMove(ledgeMap, { pos: { x: 0, y: 0 }, facing: 'down', elevation: 3 }, 'down')
    expect(jumpDown).toEqual({
      moved: true,
      kind: 'jump',
      state: { pos: { x: 0, y: 2 }, facing: 'down', elevation: 3 },
    })

    // Cannot climb back up from (0,2) over south ledge at (0,1)
    const climbBack = tryMove(ledgeMap, jumpDown.state, 'up')
    expect(climbBack.moved).toBe(false)
    expect(climbBack.kind).toBe('none')

    // Landing blocked at (1,2) -> cannot jump south from (1,0)
    const blockedLanding = tryMove(
      ledgeMap,
      { pos: { x: 1, y: 0 }, facing: 'down', elevation: 3 },
      'down',
    )
    expect(blockedLanding.moved).toBe(false)
    expect(blockedLanding.kind).toBe('none')

    // Jump east from (1,0) over east ledge at (2,0) -> lands on (3,0)
    const jumpEast = tryMove(
      ledgeMap,
      { pos: { x: 1, y: 0 }, facing: 'right', elevation: 3 },
      'right',
    )
    expect(jumpEast).toEqual({
      moved: true,
      kind: 'jump',
      state: { pos: { x: 3, y: 0 }, facing: 'right', elevation: 3 },
    })

    // Dynamic obstacle on ledge landing (3,0) blocks the jump
    const blockedJumpEast = tryMove(
      ledgeMap,
      { pos: { x: 1, y: 0 }, facing: 'right', elevation: 3 },
      'right',
      { isDynamicBlocked: (pos) => pos.x === 3 && pos.y === 0 },
    )
    expect(blockedJumpEast.moved).toBe(false)
    expect(blockedJumpEast.kind).toBe('none')
  })

  it('tryMove respeita isDynamicBlocked em caminhada normal e apenas gira o personagem', () => {
    const blocked = tryMove(
      map,
      { pos: { x: 1, y: 1 }, facing: 'down' },
      'right',
      { isDynamicBlocked: (pos) => pos.x === 2 && pos.y === 1 },
    )
    expect(blocked).toEqual({
      moved: false,
      kind: 'none',
      state: { pos: { x: 1, y: 1 }, facing: 'right' },
    })
  })
})
