import type { Direction } from './types'

export const MB_JUMP_EAST = 0x38
export const MB_JUMP_WEST = 0x39
export const MB_JUMP_NORTH = 0x3a
export const MB_JUMP_SOUTH = 0x3b
export const MB_COUNTER = 0x80

export type BehaviorConstants = {
  MB_JUMP_EAST: number
  MB_JUMP_WEST: number
  MB_JUMP_NORTH: number
  MB_JUMP_SOUTH: number
  MB_COUNTER?: number
}

export const DEFAULT_BEHAVIOR_CONSTANTS: BehaviorConstants = {
  MB_JUMP_EAST,
  MB_JUMP_WEST,
  MB_JUMP_NORTH,
  MB_JUMP_SOUTH,
  MB_COUNTER,
}

export function ledgeDirectionFor(
  behavior: number,
  constants: BehaviorConstants = DEFAULT_BEHAVIOR_CONSTANTS,
): Direction | null {
  if (behavior === constants.MB_JUMP_EAST) return 'right'
  if (behavior === constants.MB_JUMP_WEST) return 'left'
  if (behavior === constants.MB_JUMP_NORTH) return 'up'
  if (behavior === constants.MB_JUMP_SOUTH) return 'down'
  return null
}
