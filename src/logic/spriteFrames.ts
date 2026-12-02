import type { Direction } from './types'

const ROW_BY_DIRECTION: Record<Direction, number> = {
  down: 0,
  left: 1,
  right: 2,
  up: 3,
}

const WALK_SEQUENCE = [0, 1, 0, 2] as const
const WALK_FPS = 8

export function frameFor(
  facing: Direction,
  moving: boolean,
  tSeconds: number,
): { col: number; row: number } {
  const row = ROW_BY_DIRECTION[facing]
  if (!moving) {
    return { col: 0, row }
  }
  const index = Math.floor(Math.max(0, tSeconds) * WALK_FPS) % WALK_SEQUENCE.length
  return { col: WALK_SEQUENCE[index], row }
}
