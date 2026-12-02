import type { CreatureDex, CreatureInfo } from '../ports'

const PLACEHOLDERS: CreatureInfo[] = [
  {
    id: 'placeholder-a',
    name: 'Placeholder A',
    spriteKey: 'player',
    types: ['Neutral'],
    baseStats: { hp: 40, atk: 18, def: 10, spa: 12, spd: 10, spe: 15 },
  },
  {
    id: 'placeholder-b',
    name: 'Placeholder B',
    spriteKey: 'player',
    types: ['Neutral'],
    baseStats: { hp: 45, atk: 16, def: 12, spa: 12, spd: 12, spe: 12 },
  },
]

const BY_ID = new Map(PLACEHOLDERS.map((c) => [c.id, c]))

export const fakeDex: CreatureDex = {
  get(id: string) {
    return BY_ID.get(id)
  },
  list() {
    return [...PLACEHOLDERS]
  },
}
