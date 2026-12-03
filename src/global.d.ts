import type { EngineKind } from './battle/registry'
import type { BattleEvent } from './battle/types'
import type { MapData } from './logic/types'
import type { PlayerStoreState } from './state/playerStore'

export interface GameDebugHandle {
  player: () => PlayerStoreState
  map: () => MapData | null
  battleSmoke: (engine?: EngineKind) => Promise<BattleEvent['type'][]>
  teleport: (x: number, y: number, elevation?: number) => void
}

declare global {
  interface Window {
    __game?: GameDebugHandle
  }
}

export {}
