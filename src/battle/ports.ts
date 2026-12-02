import type { BattleEvent, BattleOptions, BattleRequest, Choice, Side } from './types'

export type BaseStats = Record<'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe', number>

export type CreatureInfo = {
  id: string
  name: string
  spriteKey: string
  types: string[]
  baseStats: BaseStats
}

export interface BattleEngine {
  start(opts: BattleOptions): Promise<BattleEvent[]>
  request(side: Side): Promise<BattleRequest | null>
  choose(side: Side, choice: Choice): Promise<BattleEvent[]>
  dispose(): Promise<void>
}

export interface CreatureDex {
  get(id: string): CreatureInfo | undefined
  list(): CreatureInfo[]
}

export class InvalidChoiceError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'InvalidChoiceError'
  }
}

export function isInvalidChoiceError(err: unknown): boolean {
  return err instanceof InvalidChoiceError || (err instanceof Error && err.name === 'InvalidChoiceError')
}

export type EngineBundle = {
  engine: BattleEngine
  dex: CreatureDex
}

export type EngineFactory = () => EngineBundle | Promise<EngineBundle>
