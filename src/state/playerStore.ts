import { create } from 'zustand'
import { DIRECTION_VECTORS, tryMove } from '../logic/grid'
import type { Direction, MapData, PlayerGridState, TilePos } from '../logic/types'
import { useNpcStore } from './npcStore'

export type PlayerStoreState = {
  grid: PlayerGridState
  from: TilePos
  moving: boolean
  moveKind: 'walk' | 'jump'
  hidden: boolean
  scriptedStepDurationMs: number | null
  init: (spawn: TilePos, elevation?: number, facing?: Direction) => void
  step: (map: MapData, dir: Direction) => boolean
  scriptedStep: (dir: Direction, stepMs?: number) => void
  setHidden: (hidden: boolean) => void
  finishStep: () => void
  isTileOccupiedByPlayer: (pos: TilePos) => boolean
}

export const usePlayerStore = create<PlayerStoreState>((set, get) => ({
  grid: { pos: { x: 0, y: 0 }, facing: 'down' },
  from: { x: 0, y: 0 },
  moving: false,
  moveKind: 'walk',
  hidden: false,
  scriptedStepDurationMs: null,
  init(spawn: TilePos, elevation?: number, facing: Direction = 'down') {
    set({
      grid:
        elevation !== undefined
          ? { pos: { ...spawn }, facing, elevation }
          : { pos: { ...spawn }, facing },
      from: { ...spawn },
      moving: false,
      moveKind: 'walk',
      hidden: false,
      scriptedStepDurationMs: null,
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
        scriptedStepDurationMs: null,
      })
      return true
    }

    set({ grid: result.state })
    return false
  },
  scriptedStep(dir: Direction, stepMs = 170) {
    const { grid } = get()
    const delta = DIRECTION_VECTORS[dir]
    const next: TilePos = { x: grid.pos.x + delta.x, y: grid.pos.y + delta.y }
    set({
      from: { ...grid.pos },
      grid: { ...grid, pos: next, facing: dir },
      moving: true,
      moveKind: 'walk',
      scriptedStepDurationMs: stepMs,
    })
  },
  setHidden(hidden: boolean) {
    set({ hidden })
  },
  finishStep() {
    set({ moving: false, moveKind: 'walk', scriptedStepDurationMs: null })
  },
  isTileOccupiedByPlayer(pos: TilePos) {
    const { grid, from, moving } = get()
    if (grid.pos.x === pos.x && grid.pos.y === pos.y) return true
    if (moving && from.x === pos.x && from.y === pos.y) return true
    return false
  },
}))
