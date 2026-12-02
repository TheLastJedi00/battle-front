import type { MapData } from './logic/types'
import type { PlayerStoreState } from './state/playerStore'

export interface GameDebugHandle {
  player: () => PlayerStoreState
  map: () => MapData | null
}

declare global {
  interface Window {
    __game?: GameDebugHandle
  }
}

export {}
