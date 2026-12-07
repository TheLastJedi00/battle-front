import { create } from 'zustand'
import { playGbaSfx } from '../audio/gbaSfx'
import type { MusicTrackId } from '../audio/types'
import { isFrontierMapJson, parseFrontierMap } from '../logic/frontierMap'
import {
  INTERIOR_MAP_URLS,
  isInteriorMapJson,
  isOutsideMapId,
  normalizeMapId,
  OUTSIDE_MAP_ID,
  parseInteriorMap,
  resolveWarpSpawn,
  type ResolvedWarpSpawn,
} from '../logic/interiorMap'
import type { GbaSfxId } from '../logic/npcScripts'
import type { FactorySessionView } from '../logic/battleFactoryScripts'
import type { PikeSessionView } from '../logic/battlePikeScripts'
import { parseTiledMap, type TiledMapJson } from '../logic/tiledMap'
import type { Direction, MapData } from '../logic/types'
import { useAudioStore } from './audioStore'
import { useMapStore } from './mapStore'
import { useNpcStore } from './npcStore'
import { usePlayerStore } from './playerStore'

export type TowerBattleMode = 'singles' | 'doubles' | 'multis' | 'link-multis'
export type TowerLevelMode = 'lv50' | 'open'

export type TowerSessionState = {
  mode: TowerBattleMode
  levelMode: TowerLevelMode
  chosenPartnerId: string | null
  partnerSpriteKey: string | null
  partnerName: string | null
  partnerClass: string | null
  floor: number
  visitedCount: number
}

export type DomeSessionState = {
  mode: 'singles' | 'doubles'
  levelMode: TowerLevelMode
  round: number
}

export type PyramidSessionState = {
  levelMode: TowerLevelMode
  floor: number
  lightRadius: number
  itemsCollected: number
}

export type WarpRequest = {
  mapId: string
  warpId?: number
  x?: number
  y?: number
  facing?: Direction
  sfx?: GbaSfxId
}

export type TransitionPhase = 'idle' | 'fading-out' | 'fading-in'

export type WorldStoreState = {
  currentMapId: string
  visitedMaps: string[]
  map: MapData | null
  status: 'idle' | 'loading' | 'ready' | 'error'
  error?: string
  transitionPhase: TransitionPhase
  transitioning: boolean
  pendingSpawn: ResolvedWarpSpawn | null
  towerSession: TowerSessionState
  domeSession: DomeSessionState
  pyramidSession: PyramidSessionState
  pikeSession: PikeSessionView
  factorySession: FactorySessionView
  battlePoints: number
  pokedollars: number
  loadInitial: (url?: string) => Promise<void>
  canWarpTo: (destMapId: string) => boolean
  warpTo: (req: WarpRequest) => Promise<boolean>
  consumePendingSpawn: () => ResolvedWarpSpawn | null
  setTowerSession: (patch: Partial<TowerSessionState>) => void
  resetTowerSession: () => void
  setDomeSession: (patch: Partial<DomeSessionState>) => void
  setPyramidSession: (patch: {
    levelMode?: TowerLevelMode
    floor?: number
    lightRadius?: number
    lightRadiusDelta?: number
    itemsCollected?: number
    itemsCollectedDelta?: number
  }) => void
  setPikeSession: (patch: Partial<PikeSessionView>) => void
  setFactorySession: (patch: Partial<FactorySessionView>) => void
  spendBattlePoints: (amount: number) => void
  addBattlePoints: (amount: number) => void
  spendPokedollars: (amount: number) => void
  registerOnEnterHandler: (handler: ((mapId: string, map: MapData) => void) | null) => void
}

const DEFAULT_OUTSIDE_URL = '/maps/battle-frontier/frontier.json'
const FADE_MS = 180

const INITIAL_TOWER_SESSION: TowerSessionState = {
  mode: 'singles',
  levelMode: 'lv50',
  chosenPartnerId: null,
  partnerSpriteKey: null,
  partnerName: null,
  partnerClass: null,
  floor: 1,
  visitedCount: 0,
}

const mapCache = new Map<string, MapData>()
let outsideUrl = DEFAULT_OUTSIDE_URL
let onEnterHandler: ((mapId: string, map: MapData) => void) | null = null

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function fetchAndParseMap(url: string): Promise<MapData> {
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText}`)
  }
  const json: unknown = await res.json()
  if (isInteriorMapJson(json)) return parseInteriorMap(json)
  if (isFrontierMapJson(json)) return parseFrontierMap(json)
  return parseTiledMap(json as TiledMapJson)
}

export const useWorldStore = create<WorldStoreState>((set, get) => ({
  currentMapId: OUTSIDE_MAP_ID,
  visitedMaps: [],
  map: null,
  status: 'idle',
  error: undefined,
  transitionPhase: 'idle',
  transitioning: false,
  pendingSpawn: null,
  towerSession: { ...INITIAL_TOWER_SESSION },
  domeSession: { mode: 'singles', levelMode: 'lv50', round: 1 },
  pyramidSession: { levelMode: 'lv50', floor: 1, lightRadius: 4.5, itemsCollected: 0 },
  pikeSession: {
    levelMode: 'lv50',
    roomIndex: 1,
    totalRooms: 2,
    paths: { left: 'HEAL_FULL', center: 'WILD_MONS', right: 'PIKE_QUEEN_LUCY' },
    hintedPath: 'left',
    activeRoomType: 'HEAL_FULL',
  },
  factorySession: { mode: 'singles', levelMode: 'lv50', selectedIds: [] },
  battlePoints: 128,
  pokedollars: 50000,

  async loadInitial(url = DEFAULT_OUTSIDE_URL) {
    outsideUrl = url
    set({ status: 'loading', error: undefined })
    useMapStore.setState({ status: 'loading', error: undefined })
    try {
      const map = await fetchAndParseMap(url)
      const mapId = map.id ?? OUTSIDE_MAP_ID
      mapCache.set(mapId, map)
      set({
        currentMapId: mapId,
        visitedMaps: [mapId],
        map,
        status: 'ready',
        error: undefined,
        pendingSpawn: null,
      })
      useMapStore.setState({ map, status: 'ready', error: undefined })
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      set({ map: null, status: 'error', error: message })
      useMapStore.setState({ map: null, status: 'error', error: message })
    }
  },

  canWarpTo(destMapId: string) {
    return isOutsideMapId(destMapId) || Boolean(INTERIOR_MAP_URLS[destMapId])
  },

  async warpTo(req: WarpRequest) {
    const state = get()
    if (state.transitioning) return false

    const normDest = normalizeMapId(req.mapId)
    const targetUrl = normDest === OUTSIDE_MAP_ID ? outsideUrl : INTERIOR_MAP_URLS[normDest]
    if (!targetUrl) return false

    const fromMapId = state.currentMapId
    set({ transitioning: true, transitionPhase: 'fading-out' })

    if (req.sfx) {
      playGbaSfx(req.sfx)
    }

    try {
      const [destMap] = await Promise.all([
        (async () => {
          const cached = mapCache.get(normDest)
          if (cached) return cached
          const parsed = await fetchAndParseMap(targetUrl)
          mapCache.set(normDest, parsed)
          return parsed
        })(),
        waitMs(FADE_MS),
      ])

      const resolvedSpawn = resolveWarpSpawn(req.mapId, destMap, req.warpId, fromMapId, {
        x: req.x,
        y: req.y,
        facing: req.facing,
      })

      // Switch music automatically if the destination map specifies a different track
      const nextTrack = (destMap.musicTrack ??
        (isOutsideMapId(normDest) ? 'mus_b_frontier' : 'mus_b_tower')) as MusicTrackId
      const audio = useAudioStore.getState()
      if (audio.currentTrack !== nextTrack) {
        audio.setTrack(nextTrack)
      }

      // Initialize NPCs & player synchronously before mounting the destination map so onEnter never races with React effects
      useNpcStore.getState().init(destMap.npcs ?? [])
      usePlayerStore
        .getState()
        .init(
          resolvedSpawn.pos,
          resolvedSpawn.elevation ?? destMap.spawnElevation,
          resolvedSpawn.facing,
        )

      set((s) => ({
        currentMapId: normDest,
        visitedMaps: [...s.visitedMaps, normDest],
        map: destMap,
        status: 'ready',
        pendingSpawn: resolvedSpawn,
        transitionPhase: 'fading-in',
      }))
      useMapStore.setState({ map: destMap, status: 'ready', error: undefined })

      await waitMs(FADE_MS)
      set({ transitioning: false, transitionPhase: 'idle' })

      // Notify optional map onEnter cutscene handler (e.g., Battle Tower Elevator/Corridor)
      if (onEnterHandler) {
        onEnterHandler(normDest, destMap)
      }

      return true
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      set({ transitioning: false, transitionPhase: 'idle', error: message })
      return false
    }
  },

  consumePendingSpawn() {
    const spawn = get().pendingSpawn
    if (spawn) {
      set({ pendingSpawn: null })
    }
    return spawn
  },

  setTowerSession(patch) {
    set((s) => ({
      towerSession: { ...s.towerSession, ...patch },
    }))
  },

  resetTowerSession() {
    set({ towerSession: { ...INITIAL_TOWER_SESSION } })
  },

  setDomeSession(patch) {
    set((s) => ({
      domeSession: { ...s.domeSession, ...patch },
    }))
  },

  setPyramidSession(patch) {
    set((s) => {
      const nextRadius =
        patch.lightRadius !== undefined
          ? patch.lightRadius
          : Math.min(18, s.pyramidSession.lightRadius + (patch.lightRadiusDelta ?? 0))
      const nextItems =
        patch.itemsCollected !== undefined
          ? patch.itemsCollected
          : s.pyramidSession.itemsCollected + (patch.itemsCollectedDelta ?? 0)
      return {
        pyramidSession: {
          levelMode: patch.levelMode ?? s.pyramidSession.levelMode,
          floor: patch.floor ?? s.pyramidSession.floor,
          lightRadius: nextRadius,
          itemsCollected: nextItems,
        },
      }
    })
  },

  setPikeSession(patch) {
    set((s) => ({
      pikeSession: { ...s.pikeSession, ...patch },
    }))
  },

  setFactorySession(patch) {
    set((s) => ({
      factorySession: { ...s.factorySession, ...patch },
    }))
  },

  spendBattlePoints(amount) {
    set((s) => ({ battlePoints: Math.max(0, s.battlePoints - amount) }))
  },

  addBattlePoints(amount) {
    set((s) => ({ battlePoints: Math.max(0, s.battlePoints + amount) }))
  },

  spendPokedollars(amount) {
    set((s) => ({ pokedollars: Math.max(0, s.pokedollars - amount) }))
  },

  registerOnEnterHandler(handler) {
    onEnterHandler = handler
  },
}))
