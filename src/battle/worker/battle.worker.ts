import * as Comlink from 'comlink'
import type { BattleEngine } from '../ports'
import { createBattleEngine } from '../registry'
import type { BattleEvent, BattleOptions, BattleRequest, Choice, Side } from '../types'

export interface BattleWorkerApi extends BattleEngine {
  init(kind?: string): Promise<void>
}

let engine: BattleEngine | null = null

function getEngine(): BattleEngine {
  if (!engine) {
    throw new Error('Battle worker not initialized. Call init(kind) first.')
  }
  return engine
}

const api: BattleWorkerApi = {
  async init(kind?: string) {
    if (engine) {
      await engine.dispose()
      engine = null
    }
    const bundle = await createBattleEngine(kind)
    engine = bundle.engine
  },
  async start(opts: BattleOptions): Promise<BattleEvent[]> {
    return getEngine().start(opts)
  },
  async request(side: Side): Promise<BattleRequest | null> {
    return getEngine().request(side)
  },
  async choose(side: Side, choice: Choice): Promise<BattleEvent[]> {
    return getEngine().choose(side, choice)
  },
  async dispose(): Promise<void> {
    if (engine) {
      await engine.dispose()
      engine = null
    }
  },
}

Comlink.expose(api)
