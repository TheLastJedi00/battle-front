import type { BattleOptions } from '../types'

export const FAKE_FIXTURE: BattleOptions = {
  format: 'fake-singles',
  seed: [1, 2, 3, 4],
  teams: {
    p1: [
      { id: 'placeholder-a', level: 50, actions: ['strike'] },
      { id: 'placeholder-b', level: 50, actions: ['strike'] },
    ],
    p2: [
      { id: 'placeholder-b', level: 50, actions: ['strike'] },
      { id: 'placeholder-a', level: 50, actions: ['strike'] },
    ],
  },
}
