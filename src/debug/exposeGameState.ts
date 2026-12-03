import { audioEngine } from '../audio/audioEngine'
import { PKMN_FIXTURE } from '../battle/adapters/pkmn/fixture'
import { FAKE_FIXTURE } from '../battle/fake/fixture'
import type { EngineKind } from '../battle/registry'
import type { BattleEvent, BattleRequest, Choice, Side } from '../battle/types'
import { createWorkerEngine } from '../battle/worker/createWorkerEngine'
import { tileToWorld } from '../logic/coords'
import { playerVisual } from '../player/playerVisual'
import { useAudioStore } from '../state/audioStore'
import { useInteractionStore } from '../state/interactionStore'
import { useMapStore } from '../state/mapStore'
import { useNpcStore } from '../state/npcStore'
import { usePlayerStore } from '../state/playerStore'
import { useWorldStore, type WarpRequest } from '../state/worldStore'

function pickChoice(req: BattleRequest): Choice {
  if (req.forceSwitch) {
    const target = req.switches.find((s) => !s.fainted && !s.active)
    if (!target) throw new Error(`No valid switch for ${req.side}`)
    return { kind: 'switch', slot: target.slot }
  }
  const action = req.actions.find((a) => !a.disabled)
  if (!action) {
    const fallback = req.switches.find((s) => !s.fainted && !s.active)
    if (!fallback) throw new Error(`No valid action or switch for ${req.side}`)
    return { kind: 'switch', slot: fallback.slot }
  }
  return { kind: 'action', index: action.index }
}

async function runBattleSmoke(kind: EngineKind = 'pkmn'): Promise<BattleEvent['type'][]> {
  const fixture = kind === 'fake' ? FAKE_FIXTURE : PKMN_FIXTURE
  const { engine, terminate } = await createWorkerEngine(kind)
  const types: BattleEvent['type'][] = []

  try {
    const startEvents = await engine.start(fixture)
    types.push(...startEvents.map((e) => e.type))

    const sides: Side[] = ['p1', 'p2']
    for (let step = 0; step < 100; step++) {
      if (types.includes('end')) break
      const reqs = await Promise.all(sides.map((s) => engine.request(s)))
      const pending = reqs.filter((r): r is BattleRequest => r !== null)
      if (pending.length === 0) break

      for (const req of pending) {
        const evs = await engine.choose(req.side, pickChoice(req))
        types.push(...evs.map((e) => e.type))
        if (types.includes('end')) break
      }
    }

    await engine.dispose()
  } finally {
    terminate()
  }

  return types
}

export function exposeGameState() {
  if (!import.meta.env.DEV) return

  window.__game = {
    player: () => usePlayerStore.getState(),
    map: () => useMapStore.getState().map,
    npcs: () => useNpcStore.getState().getSnapshot(),
    interaction: () => useInteractionStore.getState(),
    flags: () => ({ ...useNpcStore.getState().flags }),
    audio: () => ({
      ...useAudioStore.getState(),
      engine: audioEngine.getDebugState(),
    }),
    world: () => useWorldStore.getState(),
    warpTo: (req: WarpRequest) => useWorldStore.getState().warpTo(req),
    battleSmoke: (engine?: EngineKind) => runBattleSmoke(engine),
    teleport: (x: number, y: number, elevation?: number) => {
      const map = useMapStore.getState().map
      const resolvedElev =
        elevation ??
        (map?.elevation && x >= 0 && x < map.width && y >= 0 && y < map.height
          ? map.elevation[y * map.width + x]
          : undefined)
      usePlayerStore.getState().init({ x, y }, resolvedElev)
      const [wx, wy, wz] = tileToWorld({ x, y })
      playerVisual.set(wx, wy, wz)
    },
  }
}
