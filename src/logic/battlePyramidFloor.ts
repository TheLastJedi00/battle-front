import type { TilePos } from './types'

export type PyramidFloorLayout = {
  floorNumber: number
  exitTile: TilePos
  items: { id: string; x: number; y: number; itemName: string }[]
  guides: { id: string; x: number; y: number }[]
}

export function cardinalDirectionToExit(from: TilePos, exit: TilePos): string {
  const dx = exit.x - from.x
  const dy = exit.y - from.y
  const ns = dy < 0 ? 'north' : dy > 0 ? 'south' : ''
  const ew = dx > 0 ? 'east' : dx < 0 ? 'west' : ''
  if (ns && ew) return `${ns}${ew}`
  return ns || ew || 'right here'
}

export function generatePyramidFloorLayout(floorNumber: number): PyramidFloorLayout {
  const clamped = Math.max(1, Math.min(7, floorNumber))
  const itemTable = [
    ['HYPER POTION', 'FULL HEAL'],
    ['MAX POTION', 'REVIVE'],
    ['SACRED ASH', 'ETHER'],
    ['FULL RESTORE', 'BRIGHTPOWDER'],
    ['CHOICE BAND', 'LEFTOVERS'],
    ['MAX REVIVE', 'ELIXIR'],
    ['HYPER POTION', 'LUM BERRY'],
  ]
  const pair = itemTable[(clamped - 1) % itemTable.length]
  return {
    floorNumber: clamped,
    exitTile: { x: 6, y: 1 },
    items: [
      { id: 'LOCALID_PYRAMID_FLOOR_ITEM_1', x: 2, y: 2, itemName: pair[0] },
      { id: 'LOCALID_PYRAMID_FLOOR_ITEM_2', x: 6, y: 6, itemName: pair[1] },
    ],
    guides: [
      { id: 'LOCALID_PYRAMID_FLOOR_GUIDE_1', x: 2, y: 4 },
      { id: 'LOCALID_PYRAMID_FLOOR_GUIDE_2', x: 5, y: 5 },
    ],
  }
}
