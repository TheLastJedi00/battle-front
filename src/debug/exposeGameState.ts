import { useMapStore } from '../state/mapStore'
import { usePlayerStore } from '../state/playerStore'

export function exposeGameState() {
  if (!import.meta.env.DEV) return

  window.__game = {
    player: () => usePlayerStore.getState(),
    map: () => useMapStore.getState().map,
  }
}
