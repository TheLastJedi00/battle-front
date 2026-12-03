import { create } from 'zustand'
import { tryMove } from '../logic/grid'
import type { Direction, MapData, PlayerGridState, TilePos } from '../logic/types'
import { useNpcStore } from './npcStore'

export type PlayerStoreState = {
  grid: PlayerGridState
  from: TilePos
  moving: boolean
  moveKind: 'walk' | 'jump'
  init: (spawn: TilePos, elevation?: number, facing?: Direction) => void
  step: (map: MapData, dir: Direction) => boolean
  finishStep: () => void
  isTileOccupiedByPlayer: (pos: TilePos) => boolean
}

export const usePlayerStore = create<PlayerStoreState>((set, get) => ({
  grid: { pos: { x: 0, y: 0 }, facing: 'down' },
  from: { x: 0, y: 0 },
  moving: false,
  moveKind: 'walk',
  init(spawn: TilePos, elevation?: number, facing: Direction = 'down') {
    set({
      grid:
        elevation !== undefined
          ? { pos: { ...spawn }, facing, elevation }
          : { pos: { ...spawn }, facing },
      from: { ...spawn },
      moving: false,
      moveKind: 'walk',
    })
  },
  step(map: MapData, dir: Direction) {
    const { moving, grid } = get()
    if (moving) return false

    const result = tryMove(map, grid, dir, {
      isDynamicBlocked: (pos) => useNpcStore.getState().isTileOccupied(pos),
    })
    if (result.moved) {
      set({
        from: { ...grid.pos },
        grid: result.state,
        moving: true,
        moveKind: result.kind === 'jump' ? 'jump' : 'walk',
      })
      return true
    }

    set({ grid: result.state })
    return false
  },
  finishStep() {
    set({ moving: false, moveKind: 'walk' })
  },
  isTileOccupiedByPlayer(pos: TilePos) {
    const { grid, from, moving } = get()
    if (grid.pos.x === pos.x && grid.pos.y === pos.y) return true
    if (moving && from.x === pos.x && from.y === pos.y) return true
    return false
  },
}))
