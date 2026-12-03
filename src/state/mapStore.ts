import { create } from 'zustand'
import { isFrontierMapJson, parseFrontierMap } from '../logic/frontierMap'
import { parseTiledMap, type TiledMapJson } from '../logic/tiledMap'
import type { MapData } from '../logic/types'

export type MapStatus = 'idle' | 'loading' | 'ready' | 'error'

export type MapStoreState = {
  map: MapData | null
  status: MapStatus
  error?: string
  load: (url: string) => Promise<void>
}

export const useMapStore = create<MapStoreState>((set) => ({
  map: null,
  status: 'idle',
  error: undefined,
  async load(url: string) {
    set({ status: 'loading', error: undefined })
    try {
      const res = await fetch(url)
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`)
      }
      const json: unknown = await res.json()
      const map = isFrontierMapJson(json)
        ? parseFrontierMap(json)
        : parseTiledMap(json as TiledMapJson)
      set({ map, status: 'ready', error: undefined })
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      set({ map: null, status: 'error', error: message })
    }
  },
}))
