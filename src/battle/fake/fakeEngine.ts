import {
  InvalidChoiceError,
  type BattleEngine,
  type EngineBundle,
} from '../ports'
import type {
  BattleEvent,
  BattleOptions,
  BattleRequest,
  Choice,
  Side,
} from '../types'
import { fakeDex } from './fakeDex'
import { sfc32 } from './rng'

type ActiveCreature = {
  id: string
  hp: number
  maxHp: number
  atk: number
  def: number
  spe: number
  actions: string[]
}

type SideState = {
  team: ActiveCreature[]
  activeSlot: number
  forceSwitch: boolean
}

export function createFakeEngine(): EngineBundle {
  let rng: () => number = () => 0.5
  let sides: Record<Side, SideState> | null = null
  let pendingChoices: Partial<Record<Side, Choice>> = {}
  let turn = 0
  let ended = false
  let disposed = false

  function assertUsable() {
    if (disposed) {
      throw new Error('BattleEngine has been disposed')
    }
    if (!sides) {
      throw new Error('Battle has not started')
    }
  }

  function hasLivingCreature(state: SideState): boolean {
    return state.team.some((c) => c.hp > 0)
  }

  function buildRequest(side: Side): BattleRequest | null {
    if (disposed || ended || !sides) return null
    const state = sides[side]
    const other: Side = side === 'p1' ? 'p2' : 'p1'
    const otherState = sides[other]

    // If only the opponent must forceSwitch, this side waits
    if (!state.forceSwitch && otherState.forceSwitch) {
      return null
    }

    const active = state.team[state.activeSlot]
    return {
      side,
      forceSwitch: state.forceSwitch,
      actions: state.forceSwitch
        ? []
        : active.actions.map((id, index) => ({
            index,
            id,
            disabled: false,
          })),
      switches: state.team.map((c, slot) => ({
        slot,
        id: c.id,
        fainted: c.hp <= 0,
        active: slot === state.activeSlot,
      })),
    }
  }

  function validateChoice(req: BattleRequest | null, choice: Choice) {
    if (!req) {
      throw new InvalidChoiceError('No pending request for this side')
    }

    if (req.forceSwitch) {
      if (choice.kind !== 'switch') {
        throw new InvalidChoiceError('Must switch when forceSwitch is active')
      }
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

  function resolveForceSwitches(): BattleEvent[] {
    const events: BattleEvent[] = []
    if (!sides) return events

    for (const side of ['p1', 'p2'] as Side[]) {
      const choice = pendingChoices[side]
      if (choice && choice.kind === 'switch' && sides[side].forceSwitch) {
        sides[side].activeSlot = choice.slot
        sides[side].forceSwitch = false
        events.push({
          type: 'switch',
          side,
          slot: choice.slot,
          creatureId: sides[side].team[choice.slot].id,
        })
      }
    }

    pendingChoices = {}
    return events
  }

  function resolveNormalTurn(): BattleEvent[] {
    const events: BattleEvent[] = []
    if (!sides) return events

    turn += 1
    events.push({ type: 'turn', turn })

    const p1Choice = pendingChoices.p1!
    const p2Choice = pendingChoices.p2!
    pendingChoices = {}

    // Switches happen first
    const order: Side[] = ['p1', 'p2']
    for (const side of order) {
      const choice = side === 'p1' ? p1Choice : p2Choice
      if (choice.kind === 'switch') {
        sides[side].activeSlot = choice.slot
        events.push({
          type: 'switch',
          side,
          slot: choice.slot,
          creatureId: sides[side].team[choice.slot].id,
        })
      }
    }

    // Determine action order by speed (tie broken by rng)
    const p1Spe = sides.p1.team[sides.p1.activeSlot].spe
    const p2Spe = sides.p2.team[sides.p2.activeSlot].spe
    const actionOrder: Side[] =
      p1Spe > p2Spe
        ? ['p1', 'p2']
        : p2Spe > p1Spe
          ? ['p2', 'p1']
          : rng() < 0.5
            ? ['p1', 'p2']
            : ['p2', 'p1']

    for (const attackerSide of actionOrder) {
      const choice = attackerSide === 'p1' ? p1Choice : p2Choice
      if (choice.kind !== 'action') continue

      const defenderSide: Side = attackerSide === 'p1' ? 'p2' : 'p1'
      const attacker = sides[attackerSide].team[sides[attackerSide].activeSlot]
      const defender = sides[defenderSide].team[sides[defenderSide].activeSlot]

      if (attacker.hp <= 0 || defender.hp <= 0) continue

      const actionId = attacker.actions[choice.index]
      events.push({ type: 'action', side: attackerSide, actionId })

      const damage = Math.max(1, Math.floor(attacker.atk * (0.85 + rng() * 0.15)) - Math.floor(defender.def / 2))
      defender.hp = Math.max(0, defender.hp - damage)
      events.push({
        type: 'damage',
        side: defenderSide,
        hp: defender.hp,
        maxHp: defender.maxHp,
      })

      if (defender.hp === 0) {
        events.push({ type: 'faint', side: defenderSide })
        if (!hasLivingCreature(sides[defenderSide])) {
          ended = true
          events.push({ type: 'end', winner: attackerSide })
          return events
        }
        sides[defenderSide].forceSwitch = true
      }
    }

    return events
  }

  const engine: BattleEngine = {
    async start(opts: BattleOptions) {
      if (disposed) {
        throw new Error('BattleEngine has been disposed')
      }
      rng = sfc32(opts.seed)
      turn = 0
      ended = false
      pendingChoices = {}

      const buildSide = (side: Side): SideState => ({
        activeSlot: 0,
        forceSwitch: false,
        team: opts.teams[side].map((set) => {
          const info = fakeDex.get(set.id)
          if (!info) {
            throw new Error(`Unknown creature id: ${set.id}`)
          }
          return {
            id: info.id,
            hp: info.baseStats.hp,
            maxHp: info.baseStats.hp,
            atk: info.baseStats.atk,
            def: info.baseStats.def,
            spe: info.baseStats.spe,
            actions: [...set.actions],
          }
        }),
      })

      sides = {
        p1: buildSide('p1'),
        p2: buildSide('p2'),
      }

      return [
        { type: 'start' },
        { type: 'switch', side: 'p1', slot: 0, creatureId: sides.p1.team[0].id },
        { type: 'switch', side: 'p2', slot: 0, creatureId: sides.p2.team[0].id },
      ]
    },

    async request(side: Side) {
      return buildRequest(side)
    },

    async choose(side: Side, choice: Choice) {
      assertUsable()
      if (ended) {
        throw new InvalidChoiceError('Battle has already ended')
      }
      const req = buildRequest(side)
      validateChoice(req, choice)
      pendingChoices[side] = choice

      const requiredSides = (['p1', 'p2'] as Side[]).filter((s) => buildRequest(s) !== null)
      const allChosen = requiredSides.every((s) => pendingChoices[s] !== undefined)
      if (!allChosen) {
        return []
      }

      const isForceSwitchPhase = sides!.p1.forceSwitch || sides!.p2.forceSwitch
      if (isForceSwitchPhase) {
        return resolveForceSwitches()
      }

      return resolveNormalTurn()
    },

    async dispose() {
      disposed = true
      sides = null
      pendingChoices = {}
    },
  }

  return { engine, dex: fakeDex }
}
