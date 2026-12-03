import { ledgeDirectionFor } from './behaviors'
import { canTransitionElevation, DIRECTION_VECTORS, isBlocked, isInside } from './grid'
import type { Direction, MapData, NpcMovementType, NpcPlacement, TilePos } from './types'

export type NpcAnimationKind = 'walk-in-place-fast' | 'sudowoodo-shake' | 'water-splash'

export type NpcAnimationOverride = {
  kind: NpcAnimationKind
  startedAtMs: number
  durationMs: number
}

export type NpcRuntimeState = {
  id: string
  spriteKey: string
  widthTiles: number
  heightTiles: number
  originX: number
  originY: number
  x: number
  y: number
  fromX: number
  fromY: number
  elevation: number
  facing: Direction
  originalFacing: Direction
  movementType: NpcMovementType
  rangeX: number
  rangeY: number
  scriptId: string
  flag?: string
  moving: boolean
  moveProgress: number
  stepDurationMs: number
  waitMs: number
  patrolDir: Direction
  sequenceIndex: number
  locked: boolean
  hidden: boolean
  animOverride: NpcAnimationOverride | null
}

export type NpcSimulationContext = {
  rng?: () => number
  isOccupied: (pos: TilePos) => boolean
}

const ALL_DIRECTIONS: Direction[] = ['down', 'up', 'left', 'right']
const CLOCKWISE_NEXT: Record<Direction, Direction> = {
  down: 'left',
  left: 'up',
  up: 'right',
  right: 'down',
}
const COUNTERCLOCKWISE_NEXT: Record<Direction, Direction> = {
  down: 'right',
  right: 'up',
  up: 'left',
  left: 'down',
}
const WALK_SEQUENCE_DRUL: Direction[] = ['down', 'right', 'up', 'left']

// GBA movement delay tables (converted from 60Hz frames to ms)
const DELAYS_SHORT_MS = [530, 800, 1060, 1330]
const DELAYS_MEDIUM_MS = [800, 1200, 1600, 2130]
const ROTATE_DELAY_MS = 800

function pickFrom<T>(items: readonly T[], rng: () => number): T {
  const idx = Math.floor(rng() * items.length) % items.length
  return items[idx < 0 ? 0 : idx]
}

export function stepDurationForSprite(spriteKey: string): number {
  if (spriteKey === 'cycling_triathlete_f') return 145
  if (spriteKey === 'running_triathlete_m') return 190
  return 280
}

function initialPatrolDir(movementType: NpcMovementType, fallback: Direction): Direction {
  switch (movementType) {
    case 'MOVEMENT_TYPE_WALK_LEFT_AND_RIGHT':
      return 'left'
    case 'MOVEMENT_TYPE_WALK_RIGHT_AND_LEFT':
      return 'right'
    case 'MOVEMENT_TYPE_WALK_DOWN_AND_UP':
      return 'down'
    case 'MOVEMENT_TYPE_WALK_SEQUENCE_DOWN_RIGHT_UP_LEFT':
      return 'down'
    default:
      return fallback
  }
}

export function createNpcRuntimeState(
  npc: NpcPlacement,
  rng: () => number = Math.random,
): NpcRuntimeState {
  const movementType: NpcMovementType = npc.movementType ?? 'MOVEMENT_TYPE_FACE_DOWN'
  const isContinuousPatrol =
    movementType === 'MOVEMENT_TYPE_WALK_LEFT_AND_RIGHT' ||
    movementType === 'MOVEMENT_TYPE_WALK_RIGHT_AND_LEFT' ||
    movementType === 'MOVEMENT_TYPE_WALK_DOWN_AND_UP' ||
    movementType === 'MOVEMENT_TYPE_WALK_SEQUENCE_DOWN_RIGHT_UP_LEFT'

  return {
    id: npc.id,
    spriteKey: npc.spriteKey,
    widthTiles: npc.widthTiles ?? 1,
    heightTiles: npc.heightTiles ?? 2,
    originX: npc.x,
    originY: npc.y,
    x: npc.x,
    y: npc.y,
    fromX: npc.x,
    fromY: npc.y,
    elevation: npc.elevation,
    facing: npc.facing,
    originalFacing: npc.facing,
    movementType,
    rangeX: npc.movementRangeX ?? 0,
    rangeY: npc.movementRangeY ?? 0,
    scriptId: npc.scriptId ?? '0x0',
    flag: npc.flag,
    moving: false,
    moveProgress: 0,
    stepDurationMs: stepDurationForSprite(npc.spriteKey),
    waitMs: isContinuousPatrol ? Math.floor(rng() * 350) : Math.floor(rng() * 1400),
    patrolDir: initialPatrolDir(movementType, npc.facing),
    sequenceIndex: 0,
    locked: false,
    hidden: false,
    animOverride: null,
  }
}

export function isTileOccupiedByNpcs(
  npcs: Iterable<NpcRuntimeState>,
  pos: TilePos,
  ignoreId?: string,
): boolean {
  for (const npc of npcs) {
    if (npc.hidden || npc.id === ignoreId) continue
    if (npc.x === pos.x && npc.y === pos.y) return true
    if (npc.moving && npc.fromX === pos.x && npc.fromY === pos.y) return true
  }
  return false
}

export function canNpcEnterTile(
  map: MapData,
  npc: NpcRuntimeState,
  next: TilePos,
  isOccupied: (pos: TilePos) => boolean,
): boolean {
  if (!isInside(map, next)) return false
  if (Math.abs(next.x - npc.originX) > npc.rangeX) return false
  if (Math.abs(next.y - npc.originY) > npc.rangeY) return false
  if (isBlocked(map, next)) return false

  const nextIdx = next.y * map.width + next.x

  // NPCs never jump over ledges
  if (map.behaviors && ledgeDirectionFor(map.behaviors[nextIdx] ?? 0, map.behaviorConstants) !== null) {
    return false
  }

  if (map.elevation) {
    const curIdx = npc.y * map.width + npc.x
    const fromElev = npc.elevation || (map.elevation[curIdx] ?? 0)
    const toElev = map.elevation[nextIdx] ?? 0
    if (!canTransitionElevation(fromElev, toElev)) return false
  }

  if (isOccupied(next)) return false
  return true
}

function startStep(map: MapData, npc: NpcRuntimeState, dir: Direction, isOccupied: (pos: TilePos) => boolean): boolean {
  const delta = DIRECTION_VECTORS[dir]
  const next: TilePos = { x: npc.x + delta.x, y: npc.y + delta.y }
  npc.facing = dir

  if (!canNpcEnterTile(map, npc, next, isOccupied)) {
    return false
  }

  npc.fromX = npc.x
  npc.fromY = npc.y
  npc.x = next.x
  npc.y = next.y
  if (map.elevation) {
    const nextElev = map.elevation[next.y * map.width + next.x] ?? npc.elevation
    if (nextElev !== 15 && nextElev !== 0) {
      npc.elevation = nextElev
    }
  }
  npc.moving = true
  npc.moveProgress = 0
  return true
}

function flipAxisDir(dir: Direction): Direction {
  switch (dir) {
    case 'left':
      return 'right'
    case 'right':
      return 'left'
    case 'up':
      return 'down'
    case 'down':
      return 'up'
  }
}

function handleWander(
  npc: NpcRuntimeState,
  allowedDirs: readonly Direction[],
  map: MapData,
  ctx: NpcSimulationContext,
  rng: () => number,
): void {
  const dir = pickFrom(allowedDirs, rng)
  startStep(map, npc, dir, ctx.isOccupied)
  npc.waitMs = pickFrom(DELAYS_MEDIUM_MS, rng)
}

function handleLinearPatrol(
  npc: NpcRuntimeState,
  map: MapData,
  ctx: NpcSimulationContext,
): void {
  const primary = npc.patrolDir
  if (startStep(map, npc, primary, ctx.isOccupied)) {
    npc.waitMs = 0
    return
  }
  const opposite = flipAxisDir(primary)
  npc.patrolDir = opposite
  if (startStep(map, npc, opposite, ctx.isOccupied)) {
    npc.waitMs = 0
    return
  }
  // Both directions temporarily blocked (e.g., player standing in corridor)
  npc.waitMs = 240
}

function reachedSequenceCorner(npc: NpcRuntimeState, dir: Direction): boolean {
  switch (dir) {
    case 'down':
      return npc.y >= npc.originY + npc.rangeY
    case 'right':
      return npc.x >= npc.originX + npc.rangeX
    case 'up':
      return npc.y <= npc.originY
    case 'left':
      return npc.x <= npc.originX
  }
}

function handleWalkSequenceDrul(
  npc: NpcRuntimeState,
  map: MapData,
  ctx: NpcSimulationContext,
): void {
  for (let attempt = 0; attempt < 4; attempt++) {
    const dir = WALK_SEQUENCE_DRUL[npc.sequenceIndex % 4]
    if (reachedSequenceCorner(npc, dir)) {
      npc.sequenceIndex = (npc.sequenceIndex + 1) % 4
      continue
    }
    if (startStep(map, npc, dir, ctx.isOccupied)) {
      npc.waitMs = 0
      return
    }
    npc.sequenceIndex = (npc.sequenceIndex + 1) % 4
  }
  npc.waitMs = 240
}

export function stepNpcSimulation(
  npc: NpcRuntimeState,
  dtMs: number,
  map: MapData,
  ctx: NpcSimulationContext,
): void {
  if (npc.hidden || dtMs <= 0) return

  // Advance in-progress step even if newly locked so NPC finishes landing on tile cleanly
  if (npc.moving) {
    npc.moveProgress += dtMs / npc.stepDurationMs
    if (npc.moveProgress >= 1) {
      npc.moving = false
      npc.moveProgress = 0
      npc.fromX = npc.x
      npc.fromY = npc.y
    }
    return
  }

  if (npc.locked) return

  npc.waitMs -= dtMs
  if (npc.waitMs > 0) return

  const rng = ctx.rng ?? Math.random

  switch (npc.movementType) {
    case 'MOVEMENT_TYPE_WANDER_AROUND':
      handleWander(npc, ALL_DIRECTIONS, map, ctx, rng)
      break
    case 'MOVEMENT_TYPE_WANDER_UP_AND_DOWN':
      handleWander(npc, ['up', 'down'], map, ctx, rng)
      break
    case 'MOVEMENT_TYPE_WANDER_LEFT_AND_RIGHT':
      handleWander(npc, ['left', 'right'], map, ctx, rng)
      break
    case 'MOVEMENT_TYPE_WALK_LEFT_AND_RIGHT':
    case 'MOVEMENT_TYPE_WALK_RIGHT_AND_LEFT':
    case 'MOVEMENT_TYPE_WALK_DOWN_AND_UP':
      handleLinearPatrol(npc, map, ctx)
      break
    case 'MOVEMENT_TYPE_WALK_SEQUENCE_DOWN_RIGHT_UP_LEFT':
      handleWalkSequenceDrul(npc, map, ctx)
      break
    case 'MOVEMENT_TYPE_LOOK_AROUND':
      npc.facing = pickFrom(ALL_DIRECTIONS, rng)
      npc.waitMs = pickFrom(DELAYS_SHORT_MS, rng)
      break
    case 'MOVEMENT_TYPE_FACE_UP_AND_LEFT':
      npc.facing = pickFrom(['up', 'left'] as const, rng)
      npc.waitMs = pickFrom(DELAYS_SHORT_MS, rng)
      break
    case 'MOVEMENT_TYPE_FACE_DOWN_AND_LEFT':
      npc.facing = pickFrom(['down', 'left'] as const, rng)
      npc.waitMs = pickFrom(DELAYS_SHORT_MS, rng)
      break
    case 'MOVEMENT_TYPE_FACE_DOWN_AND_RIGHT':
      npc.facing = pickFrom(['down', 'right'] as const, rng)
      npc.waitMs = pickFrom(DELAYS_SHORT_MS, rng)
      break
    case 'MOVEMENT_TYPE_ROTATE_CLOCKWISE':
      npc.facing = CLOCKWISE_NEXT[npc.facing]
      npc.waitMs = ROTATE_DELAY_MS
      break
    case 'MOVEMENT_TYPE_ROTATE_COUNTERCLOCKWISE':
      npc.facing = COUNTERCLOCKWISE_NEXT[npc.facing]
      npc.waitMs = ROTATE_DELAY_MS
      break
    default:
      // Static FACE_UP / FACE_DOWN / FACE_LEFT / FACE_RIGHT
      npc.waitMs = 10_000
      break
  }
}
