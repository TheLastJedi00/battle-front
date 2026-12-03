import { create } from 'zustand'
import { tryMove } from '../logic/grid'
import type { Direction, MapData, PlayerGridState, TilePos } from '../logic/types'

export type PlayerStoreState = {
  grid: PlayerGridState
  from: TilePos
  moving: boolean
  moveKind: 'walk' | 'jump'
  init: (spawn: TilePos, elevation?: number) => void
  step: (map: MapData, dir: Direction) => boolean
  finishStep: () => void
}

export const usePlayerStore = create<PlayerStoreState>((set, get) => ({
  grid: { pos: { x: 0, y: 0 }, facing: 'down' },
  from: { x: 0, y: 0 },
  moving: false,
  moveKind: 'walk',
  init(spawn: TilePos, elevation?: number) {
    set({
      grid:
        elevation !== undefined
          ? { pos: { ...spawn }, facing: 'down', elevation }
          : { pos: { ...spawn }, facing: 'down' },
      from: { ...spawn },
      moving: false,
      moveKind: 'walk',
    })
  },
  step(map: MapData, dir: Direction) {
    const { moving, grid } = get()
    if (moving) return false

    const result = tryMove(map, grid, dir)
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
}))
