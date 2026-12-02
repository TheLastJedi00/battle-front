import type { BattleOptions } from '../../types'

export const PKMN_FIXTURE: BattleOptions = {
  format: 'gen9customgame',
  seed: [1, 2, 3, 4],
  teams: {
    p1: [
      { id: 'pikachu', level: 50, actions: ['thunderbolt', 'quickattack'] },
      { id: 'charizard', level: 50, actions: ['flamethrower', 'airslash'] },
    ],
    p2: [
      { id: 'blastoise', level: 50, actions: ['surf', 'icebeam'] },
      { id: 'venusaur', level: 50, actions: ['energyball', 'sludgebomb'] },
    ],
  },
}
