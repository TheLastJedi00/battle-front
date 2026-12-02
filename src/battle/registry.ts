import type { EngineBundle, EngineFactory } from './ports'

export type EngineKind = 'fake' | 'pkmn'

export const ENGINES: Record<EngineKind, EngineFactory> = {
  fake: async () => {
    const { createFakeEngine } = await import('./fake/fakeEngine')
    return createFakeEngine()
  },
  pkmn: async () => {
    const { createPkmnEngine } = await import('./adapters/pkmn')
    return createPkmnEngine()
  },
}

const DEFAULT_ENGINE: EngineKind = 'pkmn'

export async function createBattleEngine(kind?: string): Promise<EngineBundle> {
  const selected = (kind ?? import.meta.env.VITE_BATTLE_ENGINE) || DEFAULT_ENGINE
  const factory = ENGINES[selected as EngineKind]
  if (!factory) {
    const valid = Object.keys(ENGINES).join(', ')
    throw new Error(`Unknown battle engine "${selected}". Valid engines: ${valid}`)
  }
  return factory()
}
