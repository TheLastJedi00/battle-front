export type Side = 'p1' | 'p2'

export type Seed = [number, number, number, number]

export type CreatureSet = {
  id: string
  level: number
  actions: string[]
}

export type BattleOptions = {
  format: string
  seed: Seed
  teams: Record<Side, CreatureSet[]>
}

export type Choice =
  | { kind: 'action'; index: number }
  | { kind: 'switch'; slot: number }

export type BattleRequest = {
  side: Side
  actions: { index: number; id: string; disabled: boolean }[]
  switches: { slot: number; id: string; fainted: boolean; active: boolean }[]
  forceSwitch: boolean
}

export type BattleEvent =
  | { type: 'start' }
  | { type: 'turn'; turn: number }
  | { type: 'switch'; side: Side; slot: number; creatureId: string }
  | { type: 'action'; side: Side; actionId: string }
  | { type: 'damage'; side: Side; hp: number; maxHp: number }
  | { type: 'faint'; side: Side }
  | { type: 'end'; winner: Side | null }
