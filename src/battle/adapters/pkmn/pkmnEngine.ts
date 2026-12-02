import { Protocol } from '@pkmn/protocol'
import {
  BattleStreams,
  Dex,
  Teams,
  extractChannelMessages,
  toID,
  type PokemonSet,
} from '@pkmn/sim'
import { InvalidChoiceError, type BattleEngine, type EngineBundle } from '../../ports'
import type {
  BattleEvent,
  BattleOptions,
  BattleRequest,
  Choice,
  CreatureSet,
  Side,
} from '../../types'
import { createPkmnDex } from './pkmnDex'
import { mapProtocolChunk } from './protocolMapper'

const P1_NAME = 'Player 1'
const P2_NAME = 'Player 2'

function toPokemonSets(format: string, sets: CreatureSet[]): PokemonSet[] {
  const dex = Dex.forFormat(format)
  return sets.map((set) => {
    const species = dex.species.get(set.id)
    const speciesName = species.exists ? species.name : set.id
    const defaultAbility = species.exists ? species.abilities['0'] : ''

    return {
      name: speciesName,
      species: speciesName,
      item: '',
      ability: defaultAbility,
      moves: [...set.actions],
      nature: 'Hardy',
      gender: '',
      evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      level: set.level,
    }
  })
}

function parseSideRequest(side: Side, rawJson: string): BattleRequest | null {
  const parsed = Protocol.parseRequest(rawJson as Protocol.RequestJSON)
  if (parsed.requestType === 'wait') {
    return null
  }

  const switches = parsed.side.pokemon.map((poke, slot) => {
    const details = Protocol.parseDetails(
      poke.ident,
      poke.ident as Protocol.PokemonIdent,
      poke.details as Protocol.PokemonDetails,
    )
    const health = Protocol.parseHealth(poke.condition as Protocol.PokemonHPStatus)
    return {
      slot,
      id: toID(details.speciesForme),
      fainted: Boolean(health?.fainted || health?.hp === 0),
      active: Boolean(poke.active),
    }
  })

  if (parsed.requestType === 'switch') {
    return {
      side,
      forceSwitch: true,
      actions: [],
      switches,
    }
  }

  if (parsed.requestType === 'move') {
    const activeMoves = parsed.active[0]?.moves ?? []
    const actions = activeMoves.map((m, index) => ({
      index,
      id: toID(m.id),
      disabled: 'disabled' in m ? Boolean(m.disabled) : false,
    }))
    return {
      side,
      forceSwitch: false,
      actions,
      switches,
    }
  }

  return null
}

class CapturingBattleStream extends BattleStreams.BattleStream {
  public readonly messages: { type: string; data: string }[] = []

  constructor() {
    super({ noCatch: true })
  }

  override pushMessage(type: string, data: string): void {
    this.messages.push({ type, data })
  }
}

export function createPkmnEngine(defaultFormat = 'gen9customgame'): EngineBundle {
  const dex = createPkmnDex(defaultFormat)
  let stream: CapturingBattleStream | null = null
  let requests: Record<Side, BattleRequest | null> = { p1: null, p2: null }
  let pendingChosen: Partial<Record<Side, boolean>> = {}
  let teamPreviewSides: Set<Side> = new Set()
  let teamIds: Record<Side, string[]> = { p1: [], p2: [] }
  let maxHpBySide: Partial<Record<Side, number>> = {}
  let ended = false
  let disposed = false

  function resolveSlot(side: Side, creatureId: string): number {
    const idx = teamIds[side].indexOf(creatureId)
    return idx >= 0 ? idx : 0
  }

  function drainBuffer(): BattleEvent[] {
    if (!stream) return []
    const events: BattleEvent[] = []
    const batch = stream.messages.splice(0, stream.messages.length)

    for (const msg of batch) {
      if (msg.type === 'sideupdate') {
        const lines = msg.data.split('\n')
        const side = lines[0] as Side
        const payload = lines.slice(1).join('\n')
        if (payload.startsWith('|request|')) {
          const json = payload.slice('|request|'.length).trim()
          if (json) {
            const parsed = Protocol.parseRequest(json as Protocol.RequestJSON)
            if (parsed.requestType === 'team') {
              teamPreviewSides.add(side)
              requests[side] = null
            } else {
              teamPreviewSides.delete(side)
              requests[side] = parseSideRequest(side, json)
            }
          }
        }
        continue
      }

      if (msg.type === 'update') {
        const omniscientLines = extractChannelMessages(msg.data, [-1])[-1]
        if (omniscientLines && omniscientLines.length > 0) {
          const mapped = mapProtocolChunk(omniscientLines.join('\n'), {
            p1Name: P1_NAME,
            p2Name: P2_NAME,
            resolveSlot,
            maxHpBySide,
          })
          for (const ev of mapped) {
            if (ev.type === 'end') {
              ended = true
              requests = { p1: null, p2: null }
            }
            events.push(ev)
          }
        }
        continue
      }

      if (msg.type === 'end') {
        ended = true
        requests = { p1: null, p2: null }
      }
    }

    return events
  }

  function validateChoice(req: BattleRequest | null, choice: Choice) {
    if (!req) {
      throw new InvalidChoiceError('No pending request for this side')
    }
    if (req.forceSwitch && choice.kind !== 'switch') {
      throw new InvalidChoiceError('Must switch when forceSwitch is active')
    }
    if (choice.kind === 'action') {
      const action = req.actions.find((a) => a.index === choice.index)
      if (!action || action.disabled) {
        throw new InvalidChoiceError(`Invalid action index: ${choice.index}`)
      }
    } else {
      const target = req.switches.find((s) => s.slot === choice.slot)
      if (!target || target.fainted || target.active) {
        throw new InvalidChoiceError(`Invalid switch slot: ${choice.slot}`)
      }
    }
  }

  const engine: BattleEngine = {
    async start(opts: BattleOptions) {
      if (disposed) {
        throw new Error('BattleEngine has been disposed')
      }

      stream = new CapturingBattleStream()
      requests = { p1: null, p2: null }
      pendingChosen = {}
      teamPreviewSides = new Set()
      maxHpBySide = {}
      ended = false
      teamIds = {
        p1: opts.teams.p1.map((s) => toID(s.id)),
        p2: opts.teams.p2.map((s) => toID(s.id)),
      }

      const p1Spec = {
        name: P1_NAME,
        team: Teams.pack(toPokemonSets(opts.format, opts.teams.p1)),
      }
      const p2Spec = {
        name: P2_NAME,
        team: Teams.pack(toPokemonSets(opts.format, opts.teams.p2)),
      }

      await stream.write(
        `>start ${JSON.stringify({ formatid: opts.format, seed: opts.seed })}\n` +
          `>player p1 ${JSON.stringify(p1Spec)}\n` +
          `>player p2 ${JSON.stringify(p2Spec)}`,
      )

      let events = drainBuffer()

      // If format uses Team Preview (e.g. gen9customgame), auto-confirm team order
      if (teamPreviewSides.size > 0) {
        const previewCmds = Array.from(teamPreviewSides)
          .map((s) => `>${s} default`)
          .join('\n')
        teamPreviewSides.clear()
        await stream.write(previewCmds)
        events = [...events, ...drainBuffer()]
      }

      return events
    },

    async request(side: Side) {
      if (disposed || ended) return null
      return requests[side]
    },

    async choose(side: Side, choice: Choice) {
      if (disposed) {
        throw new Error('BattleEngine has been disposed')
      }
      if (!stream || ended) {
        throw new InvalidChoiceError('Battle is not active')
      }

      const req = requests[side]
      validateChoice(req, choice)

      const command =
        choice.kind === 'action' ? `move ${choice.index + 1}` : `switch ${choice.slot + 1}`

      pendingChosen[side] = true
      await stream.write(`>${side} ${command}`)

      const events = drainBuffer()
      if (events.length > 0 || ended) {
        pendingChosen = {}
      } else {
        const requiredSides = (['p1', 'p2'] as Side[]).filter((s) => requests[s] !== null)
        if (requiredSides.every((s) => pendingChosen[s])) {
          pendingChosen = {}
        }
      }

      return events
    },

    async dispose() {
      disposed = true
      if (stream) {
        try {
          await stream.writeEnd()
        } catch {
          // ignore stream shutdown errors
        }
        stream = null
      }
      requests = { p1: null, p2: null }
      pendingChosen = {}
    },
  }

  return { engine, dex }
}
