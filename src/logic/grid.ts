import type { Direction, MapData, PlayerGridState, TilePos } from './types'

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

export function tryMove(
  map: MapData,
  state: PlayerGridState,
  dir: Direction,
): { moved: boolean; state: PlayerGridState } {
  const delta = DIRECTION_VECTORS[dir]
  const next: TilePos = { x: state.pos.x + delta.x, y: state.pos.y + delta.y }

  if (isBlocked(map, next)) {
    return {
      moved: false,
      state: { pos: { ...state.pos }, facing: dir },
    }
  }

  return {
    moved: true,
    state: { pos: next, facing: dir },
  }
}
