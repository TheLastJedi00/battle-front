import type { AudioEngineDebugState } from './audio/audioEngine'
import type { EngineKind } from './battle/registry'
import type { BattleEvent } from './battle/types'
import type { MapData } from './logic/types'
import type { AudioStoreState } from './state/audioStore'
import type { InteractionStoreState } from './state/interactionStore'
import type { NpcSnapshot } from './state/npcStore'
import type { PlayerStoreState } from './state/playerStore'
import type { WarpRequest, WorldStoreState } from './state/worldStore'

export interface GameDebugHandle {
  player: () => PlayerStoreState
  map: () => MapData | null
  npcs: () => NpcSnapshot[]
  interaction: () => InteractionStoreState
  flags: () => Record<string, boolean>
  audio: () => AudioStoreState & { engine: AudioEngineDebugState }
  world: () => WorldStoreState
  warpTo: (req: WarpRequest) => Promise<boolean>
  battleSmoke: (engine?: EngineKind) => Promise<BattleEvent['type'][]>
  teleport: (x: number, y: number, elevation?: number) => void
}

/** Spec 028: counts of the 3D interior structure currently rendered (DEV only). */
export interface InteriorStructureDebug {
  mapId: string
  wallColumns: number
  facadeQuads: number
  counterSegments: number
  furnitureCount: number
}

declare global {
  interface Window {
    __game?: GameDebugHandle
    __interiorStructure?: InteriorStructureDebug | null
  }
}

export {}
