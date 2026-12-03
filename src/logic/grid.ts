import { ledgeDirectionFor } from './behaviors'
import type { Direction, MapData, MoveKind, PlayerGridState, TilePos } from './types'

export const DIRECTION_VECTORS: Record<Direction, TilePos> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
}

export function isInside(map: MapData, pos: TilePos): boolean {
  return pos.x >= 0 && pos.x < map.width && pos.y >= 0 && pos.y < map.height
}

export function isBlocked(map: MapData, pos: TilePos): boolean {
  if (!isInside(map, pos)) return true
  return Boolean(map.blocked[pos.y * map.width + pos.x])
}

export function canTransitionElevation(fromElev: number, toElev: number): boolean {
  return (
    fromElev === toElev ||
    fromElev === 0 ||
    toElev === 0 ||
    fromElev === 15 ||
    toElev === 15
  )
}

export type TryMoveOptions = {
  isDynamicBlocked?: (pos: TilePos) => boolean
}

export function tryMove(
  map: MapData,
  state: PlayerGridState,
  dir: Direction,
  options?: TryMoveOptions,
): { moved: boolean; kind: MoveKind; state: PlayerGridState } {
  const delta = DIRECTION_VECTORS[dir]
  const next: TilePos = { x: state.pos.x + delta.x, y: state.pos.y + delta.y }

  const stay = (): { moved: boolean; kind: MoveKind; state: PlayerGridState } => ({
    moved: false,
    kind: 'none',
    state:
      state.elevation !== undefined
        ? { pos: { ...state.pos }, facing: dir, elevation: state.elevation }
        : { pos: { ...state.pos }, facing: dir },
  })

  if (!isInside(map, next)) {
    return stay()
  }

  const nextIdx = next.y * map.width + next.x

  // Check unidirectional ledge jump (jumps 2 tiles over the ledge tile)
  if (map.behaviors) {
    const ledgeDir = ledgeDirectionFor(map.behaviors[nextIdx] ?? 0, map.behaviorConstants)
    if (ledgeDir !== null) {
      if (ledgeDir !== dir) {
        return stay()
      }
      const landing: TilePos = { x: state.pos.x + delta.x * 2, y: state.pos.y + delta.y * 2 }
      if (isBlocked(map, landing) || options?.isDynamicBlocked?.(landing)) {
        return stay()
      }
      const landIdx = landing.y * map.width + landing.x
      const nextState: PlayerGridState = { pos: landing, facing: dir }
      if (map.elevation) {
        const landElev = map.elevation[landIdx] ?? 0
        nextState.elevation = landElev === 15 ? (state.elevation ?? 3) : landElev
      } else if (state.elevation !== undefined) {
        nextState.elevation = state.elevation
      }
      return { moved: true, kind: 'jump', state: nextState }
    }
  }

  if (isBlocked(map, next) || options?.isDynamicBlocked?.(next)) {
    return stay()
  }

  if (map.elevation) {
    const curIdx = state.pos.y * map.width + state.pos.x
    const fromElev = state.elevation ?? map.elevation[curIdx] ?? 0
    const toElev = map.elevation[nextIdx] ?? 0
    if (!canTransitionElevation(fromElev, toElev)) {
      return stay()
    }
    const nextElev = toElev === 15 ? fromElev : toElev
    return {
      moved: true,
      kind: 'walk',
      state: { pos: next, facing: dir, elevation: nextElev },
    }
  }

  return {
    moved: true,
    kind: 'walk',
    state:
      state.elevation !== undefined
        ? { pos: next, facing: dir, elevation: state.elevation }
        : { pos: next, facing: dir },
  }
}
