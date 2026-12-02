import { describe, expect, it } from 'vitest'
import { mapProtocolChunk } from './protocolMapper'

describe('mapProtocolChunk', () => {
  it('traduz start, switch, turn, move, damage, faint e win para BattleEvent[]', () => {
    const chunk = [
      '|start',
      '|switch|p1a: Pikachu|Pikachu, L50, M|110/110',
      '|switch|p2a: Blastoise|Blastoise, L50, M|154/154',
      '|turn|1',
      '|move|p1a: Pikachu|Thunderbolt|p2a: Blastoise',
      '|-damage|p2a: Blastoise|64/154',
      '|-damage|p2a: Blastoise|0 fnt',
      '|faint|p2a: Blastoise',
      '|win|Player 1',
    ].join('\n')

    const events = mapProtocolChunk(chunk, {
      p1Name: 'Player 1',
      p2Name: 'Player 2',
      resolveSlot: (_side, speciesId) => (speciesId === 'pikachu' ? 0 : 0),
    })

    expect(events).toEqual([
      { type: 'start' },
      { type: 'switch', side: 'p1', slot: 0, creatureId: 'pikachu' },
      { type: 'switch', side: 'p2', slot: 0, creatureId: 'blastoise' },
      { type: 'turn', turn: 1 },
      { type: 'action', side: 'p1', actionId: 'thunderbolt' },
      { type: 'damage', side: 'p2', hp: 64, maxHp: 154 },
      { type: 'damage', side: 'p2', hp: 0, maxHp: 154 },
      { type: 'faint', side: 'p2' },
      { type: 'end', winner: 'p1' },
    ])
  })

  it('traduz |tie para end com winner null', () => {
    const events = mapProtocolChunk('|tie', {
      p1Name: 'Player 1',
      p2Name: 'Player 2',
      resolveSlot: () => 0,
    })

    expect(events).toEqual([{ type: 'end', winner: null }])
  })
})
