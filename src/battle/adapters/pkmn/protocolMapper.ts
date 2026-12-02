import { Protocol } from '@pkmn/protocol'
import { toID } from '@pkmn/sim'
import type { BattleEvent, Side } from '../../types'

export type ProtocolMapperOptions = {
  p1Name: string
  p2Name: string
  resolveSlot: (side: Side, creatureId: string) => number
  maxHpBySide?: Partial<Record<Side, number>>
}

function toSide(player: string): Side | null {
  if (player === 'p1' || player === 'p2') return player
  return null
}

export function mapProtocolChunk(chunk: string, opts: ProtocolMapperOptions): BattleEvent[] {
  const events: BattleEvent[] = []
  const maxHpBySide: Partial<Record<Side, number>> = opts.maxHpBySide ?? {}

  for (const { args } of Protocol.parse(chunk)) {
    const cmd = args[0]

    switch (cmd) {
      case 'start': {
        events.push({ type: 'start' })
        break
      }

      case 'turn': {
        events.push({ type: 'turn', turn: Number(args[1]) })
        break
      }

      case 'switch':
      case 'drag': {
        const ident = args[1]
        const details = args[2]
        const hpStatus = args[3]
        const parsedIdent = Protocol.parsePokemonIdent(ident)
        const side = toSide(parsedIdent.player)
        if (!side) break

        const parsedDetails = Protocol.parseDetails(parsedIdent.name, ident, details)
        const creatureId = toID(parsedDetails.speciesForme)
        const health = Protocol.parseHealth(hpStatus)
        if (health && health.maxhp > 0) {
          maxHpBySide[side] = health.maxhp
        }

        events.push({
          type: 'switch',
          side,
          slot: opts.resolveSlot(side, creatureId),
          creatureId,
        })
        break
      }

      case 'move': {
        const ident = args[1]
        const moveName = args[2]
        const parsedIdent = Protocol.parsePokemonIdent(ident)
        const side = toSide(parsedIdent.player)
        if (!side) break

        events.push({
          type: 'action',
          side,
          actionId: toID(moveName),
        })
        break
      }

      case '-damage': {
        const ident = args[1]
        const hpStatus = args[2]
        const parsedIdent = Protocol.parsePokemonIdent(ident)
        const side = toSide(parsedIdent.player)
        if (!side) break

        const health = Protocol.parseHealth(hpStatus)
        if (!health) break

        const maxHp = health.fainted
          ? (maxHpBySide[side] ?? health.maxhp)
          : health.maxhp > 0
            ? health.maxhp
            : (maxHpBySide[side] ?? 0)
        if (!health.fainted && health.maxhp > 0) {
          maxHpBySide[side] = health.maxhp
        }

        events.push({
          type: 'damage',
          side,
          hp: health.fainted ? 0 : health.hp,
          maxHp,
        })
        break
      }

      case 'faint': {
        const ident = args[1]
        const parsedIdent = Protocol.parsePokemonIdent(ident)
        const side = toSide(parsedIdent.player)
        if (!side) break

        events.push({ type: 'faint', side })
        break
      }

      case 'win': {
        const winnerName = args[1]
        const winner: Side | null =
          winnerName === opts.p1Name ? 'p1' : winnerName === opts.p2Name ? 'p2' : null
        events.push({ type: 'end', winner })
        break
      }

      case 'tie': {
        events.push({ type: 'end', winner: null })
        break
      }

      default:
        break
    }
  }

  return events
}
