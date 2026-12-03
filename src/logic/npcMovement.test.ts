import { describe, expect, it } from 'vitest'
import { MB_JUMP_SOUTH } from './behaviors'
import {
  canNpcEnterTile,
  createNpcRuntimeState,
  isTileOccupiedByNpcs,
  stepNpcSimulation,
  type NpcRuntimeState,
} from './npcMovement'
import type { MapData, NpcPlacement, TilePos } from './types'

function makeOpenMap(width = 12, height = 12): MapData {
  return {
    width,
    height,
    ground: Array(width * height).fill(1),
    blocked: Array(width * height).fill(false),
    elevation: Array(width * height).fill(3),
    behaviors: Array(width * height).fill(0),
    objects: [],
    spawn: { x: 0, y: 0 },
  }
}

function makeNpc(overrides: Partial<NpcPlacement> = {}): NpcPlacement {
  return {
    id: 'npc-test',
    x: 5,
    y: 5,
    elevation: 3,
    spriteKey: 'boy_2',
    facing: 'down',
    movementType: 'MOVEMENT_TYPE_FACE_DOWN',
    movementRangeX: 2,
    movementRangeY: 2,
    scriptId: 'Test_Script',
    ...overrides,
  }
}

describe('npcMovement', () => {
  it('inicializa velocidades diferenciadas para bicicleta, corredor e caminhada padrão', () => {
    const bike = createNpcRuntimeState(
      makeNpc({ spriteKey: 'cycling_triathlete_f', movementType: 'MOVEMENT_TYPE_WALK_DOWN_AND_UP' }),
      () => 0,
    )
    const runner = createNpcRuntimeState(
      makeNpc({ spriteKey: 'running_triathlete_m', movementType: 'MOVEMENT_TYPE_WALK_RIGHT_AND_LEFT' }),
      () => 0,
    )
    const walker = createNpcRuntimeState(
      makeNpc({ spriteKey: 'boy_2', movementType: 'MOVEMENT_TYPE_WANDER_AROUND' }),
      () => 0,
    )

    expect(bike.stepDurationMs).toBeLessThan(runner.stepDurationMs)
    expect(runner.stepDurationMs).toBeLessThan(walker.stepDurationMs)
    expect(walker.originX).toBe(5)
    expect(walker.originY).toBe(5)
    expect(walker.hidden).toBe(false)
  })

  it('MOVEMENT_TYPE_WANDER_AROUND / UP_AND_DOWN / LEFT_AND_RIGHT nunca ultrapassam rx/ry e respeitam obstáculos/ledges', () => {
    const map = makeOpenMap(12, 12)
    // Put a ledge below (5,6) so NPC cannot jump/enter it
    map.behaviors![6 * 12 + 5] = MB_JUMP_SOUTH

    let seed = 0.13
    const rng = () => {
      seed = (seed * 73.123 + 0.37) % 1
      return seed
    }

    const wander = createNpcRuntimeState(
      makeNpc({
        id: 'w-around',
        x: 5,
        y: 5,
        movementType: 'MOVEMENT_TYPE_WANDER_AROUND',
        movementRangeX: 2,
        movementRangeY: 1,
      }),
      rng,
    )
    const wanderUD = createNpcRuntimeState(
      makeNpc({
        id: 'w-ud',
        x: 2,
        y: 5,
        movementType: 'MOVEMENT_TYPE_WANDER_UP_AND_DOWN',
        movementRangeX: 0,
        movementRangeY: 2,
      }),
      rng,
    )
    const wanderLR = createNpcRuntimeState(
      makeNpc({
        id: 'w-lr',
        x: 8,
        y: 2,
        movementType: 'MOVEMENT_TYPE_WANDER_LEFT_AND_RIGHT',
        movementRangeX: 2,
        movementRangeY: 0,
      }),
      rng,
    )

    const all = [wander, wanderUD, wanderLR]
    for (let i = 0; i < 120; i++) {
      for (const npc of all) {
        stepNpcSimulation(npc, 200, map, {
          rng,
          isOccupied: (pos: TilePos) => isTileOccupiedByNpcs(all, pos, npc.id),
        })
        expect(Math.abs(npc.x - npc.originX)).toBeLessThanOrEqual(npc.rangeX)
        expect(Math.abs(npc.y - npc.originY)).toBeLessThanOrEqual(npc.rangeY)
        // Never steps onto the ledge tile (5,6)
        expect(!(npc.x === 5 && npc.y === 6)).toBe(true)
      }
    }

    expect(wanderUD.x).toBe(2)
    expect(wanderLR.y).toBe(2)
  })

  it('MOVEMENT_TYPE_WALK_LEFT_AND_RIGHT, WALK_RIGHT_AND_LEFT e WALK_DOWN_AND_UP patrulham continuamente ida e volta', () => {
    const map = makeOpenMap(15, 15)
    const patrolLR = createNpcRuntimeState(
      makeNpc({
        id: 'p-lr',
        x: 5,
        y: 5,
        facing: 'left',
        movementType: 'MOVEMENT_TYPE_WALK_LEFT_AND_RIGHT',
        movementRangeX: 2,
        movementRangeY: 0,
      }),
      () => 0,
    )
    patrolLR.waitMs = 0

    const visitedX = new Set<number>([patrolLR.x])
    for (let i = 0; i < 60; i++) {
      stepNpcSimulation(patrolLR, 150, map, { rng: () => 0, isOccupied: () => false })
      visitedX.add(patrolLR.x)
    }
    // Should walk left down to 3 and bounce back right up to 7
    expect(visitedX.has(3)).toBe(true)
    expect(visitedX.has(7)).toBe(true)
    expect(Math.min(...visitedX)).toBe(3)
    expect(Math.max(...visitedX)).toBe(7)

    const patrolDU = createNpcRuntimeState(
      makeNpc({
        id: 'p-du',
        x: 10,
        y: 5,
        facing: 'down',
        spriteKey: 'cycling_triathlete_f',
        movementType: 'MOVEMENT_TYPE_WALK_DOWN_AND_UP',
        movementRangeX: 0,
        movementRangeY: 2,
      }),
      () => 0,
    )
    patrolDU.waitMs = 0

    const visitedY = new Set<number>([patrolDU.y])
    for (let i = 0; i < 50; i++) {
      stepNpcSimulation(patrolDU, 100, map, { rng: () => 0, isOccupied: () => false })
      visitedY.add(patrolDU.y)
    }
    expect(visitedY.has(7)).toBe(true)
    expect(visitedY.has(3)).toBe(true)
  })

  it('MOVEMENT_TYPE_WALK_SEQUENCE_DOWN_RIGHT_UP_LEFT percorre o circuito retangular na ordem exata', () => {
    const map = makeOpenMap(15, 15)
    const psychic = createNpcRuntimeState(
      makeNpc({
        id: 'psychic',
        x: 4,
        y: 4,
        facing: 'down',
        movementType: 'MOVEMENT_TYPE_WALK_SEQUENCE_DOWN_RIGHT_UP_LEFT',
        movementRangeX: 2,
        movementRangeY: 2,
      }),
      () => 0,
    )
    psychic.waitMs = 0

    const cornersHit: string[] = []
    const recordCorner = (s: NpcRuntimeState) => {
      const key = `${s.x},${s.y}`
      if (
        (key === '4,6' || key === '6,6' || key === '6,4' || key === '4,4') &&
        cornersHit[cornersHit.length - 1] !== key
      ) {
        cornersHit.push(key)
      }
    }
    recordCorner(psychic)

    for (let i = 0; i < 80; i++) {
      stepNpcSimulation(psychic, 150, map, { rng: () => 0, isOccupied: () => false })
      if (!psychic.moving) recordCorner(psychic)
    }

    // Must hit down corner (4,6) -> right corner (6,6) -> up corner (6,4) -> back to start (4,4)
    expect(cornersHit.slice(0, 5)).toEqual(['4,4', '4,6', '6,6', '6,4', '4,4'])
  })

  it('LOOK_AROUND, FACE_*_AND_* e ROTATE_CLOCKWISE/COUNTERCLOCKWISE giram sem sair do tile', () => {
    const map = makeOpenMap(10, 10)

    const cw = createNpcRuntimeState(
      makeNpc({
        id: 'cw',
        x: 3,
        y: 3,
        facing: 'down',
        movementType: 'MOVEMENT_TYPE_ROTATE_CLOCKWISE',
      }),
      () => 0,
    )
    cw.waitMs = 0
    const cwDirs: string[] = [cw.facing]
    for (let i = 0; i < 4; i++) {
      stepNpcSimulation(cw, 850, map, { rng: () => 0, isOccupied: () => false })
      cwDirs.push(cw.facing)
    }
    expect(cwDirs).toEqual(['down', 'left', 'up', 'right', 'down'])
    expect(cw.x).toBe(3)
    expect(cw.y).toBe(3)

    const ccw = createNpcRuntimeState(
      makeNpc({
        id: 'ccw',
        x: 4,
        y: 4,
        facing: 'down',
        movementType: 'MOVEMENT_TYPE_ROTATE_COUNTERCLOCKWISE',
      }),
      () => 0,
    )
    ccw.waitMs = 0
    const ccwDirs: string[] = [ccw.facing]
    for (let i = 0; i < 4; i++) {
      stepNpcSimulation(ccw, 850, map, { rng: () => 0, isOccupied: () => false })
      ccwDirs.push(ccw.facing)
    }
    expect(ccwDirs).toEqual(['down', 'right', 'up', 'left', 'down'])

    const facePair = createNpcRuntimeState(
      makeNpc({
        id: 'pair',
        x: 5,
        y: 5,
        facing: 'down',
        movementType: 'MOVEMENT_TYPE_FACE_DOWN_AND_LEFT',
      }),
      () => 0,
    )
    const seenPair = new Set<string>()
    let t = 0
    for (let i = 0; i < 20; i++) {
      stepNpcSimulation(facePair, 500, map, {
        rng: () => (t++ % 3 === 0 ? 0.1 : 0.9),
        isOccupied: () => false,
      })
      seenPair.add(facePair.facing)
    }
    expect([...seenPair].sort()).toEqual(['down', 'left'])
    expect(facePair.x).toBe(5)
    expect(facePair.y).toBe(5)
  })

  it('reserva from e to durante o passo, respeita locked e ignora hidden na ocupação', () => {
    const map = makeOpenMap(10, 10)
    const mover = createNpcRuntimeState(
      makeNpc({
        id: 'mover',
        x: 5,
        y: 5,
        facing: 'right',
        movementType: 'MOVEMENT_TYPE_WALK_RIGHT_AND_LEFT',
        movementRangeX: 2,
        movementRangeY: 0,
      }),
      () => 0,
    )
    mover.waitMs = 0

    // Start moving right: from=(5,5) -> to=(6,5)
    stepNpcSimulation(mover, 50, map, { rng: () => 0, isOccupied: () => false })
    expect(mover.moving).toBe(true)
    expect(isTileOccupiedByNpcs([mover], { x: 5, y: 5 })).toBe(true)
    expect(isTileOccupiedByNpcs([mover], { x: 6, y: 5 })).toBe(true)
    expect(isTileOccupiedByNpcs([mover], { x: 6, y: 5 }, 'mover')).toBe(false)

    // Locked NPC does not start a new step once idle
    stepNpcSimulation(mover, 400, map, { rng: () => 0, isOccupied: () => false })
    expect(mover.moving).toBe(false)
    mover.locked = true
    const beforeX = mover.x
    stepNpcSimulation(mover, 2000, map, { rng: () => 0, isOccupied: () => false })
    expect(mover.x).toBe(beforeX)
    expect(mover.moving).toBe(false)

    // Hidden NPC does not occupy tiles
    mover.hidden = true
    expect(isTileOccupiedByNpcs([mover], { x: mover.x, y: mover.y })).toBe(false)

    // canNpcEnterTile rejects occupied tile
    expect(canNpcEnterTile(map, mover, { x: 5, y: 5 }, () => true)).toBe(false)
  })
})
