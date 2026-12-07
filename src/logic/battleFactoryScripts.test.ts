import { describe, expect, it } from 'vitest'
import { buildOpponentStyleHint, drawRentalDraft } from './battleFactorySets'
import {
  buildBattleFactoryInteractionSteps,
  buildBattleFactoryOnEnterSteps,
  type FactorySessionView,
} from './battleFactoryScripts'
import { createNpcRuntimeState } from './npcMovement'
import type { ScriptStep } from './npcScripts'
import type { DialogueDatabase } from './types'

function makeFactoryDialogues(): DialogueDatabase {
  return {
    texts: {
      BattleFrontier_BattleFactoryLobby_Text_WelcomeForSingleBattle: [
        ['Welcome to the BATTLE FACTORY!'],
      ],
      BattleFrontier_BattleFactoryLobby_Text_TakeSinglesChallenge: [
        ['Will you take the Battle Swap Single challenge?'],
      ],
      BattleFrontier_BattleFactoryLobby_Text_ExplainSinglesChallenge: [
        ['Rent three POKéMON and test your knowledge!'],
      ],
      BattleFrontier_BattleFactoryLobby_Text_WhichLevelMode: [['Which level mode?']],
      BattleFrontier_BattleFactoryLobby_Text_StepThisWay: [['Step this way, please!']],
      BattleFrontier_BattleFactoryLobby_Text_LookForwardToNextVisit: [
        ['We look forward to your next visit!'],
      ],
    },
    scripts: {},
  }
}

function makeNpc(id: string, scriptId: string) {
  return createNpcRuntimeState(
    { id, x: 4, y: 7, elevation: 3, spriteKey: 'scientist_1', facing: 'down', scriptId },
    () => 0,
  )
}

function makeFactorySession(overrides: Partial<FactorySessionView> = {}): FactorySessionView {
  return {
    mode: 'singles',
    levelMode: 'lv50',
    selectedIds: ['slaking', 'starmie', 'heracross'],
    ...overrides,
  }
}

describe('battleFactorySets & battleFactoryScripts', () => {
  it('sorteia 6 Rental Pokémon distintos com golpes, itens e naturezas e gera dica de estilo', () => {
    const draft = drawRentalDraft('lv50', 1)
    expect(draft).toHaveLength(6)
    const ids = new Set(draft.map((p) => p.id))
    expect(ids.size).toBe(6)
    for (const mon of draft) {
      expect(mon.moves).toHaveLength(4)
      expect(mon.heldItem.length).toBeGreaterThan(0)
      expect(mon.nature.length).toBeGreaterThan(0)
    }
    const hint = buildOpponentStyleHint(draft)
    expect(hint.length).toBeGreaterThan(10)
  })

  it('Lobby Singles/Doubles attendants, ShowResults e RulesBoard resolvem corretamente', () => {
    const dialogues = makeFactoryDialogues()
    const singles = makeNpc(
      'LOCALID_FACTORY_ATTENDANT_SINGLES',
      'BattleFrontier_BattleFactoryLobby_EventScript_SinglesAttendant',
    )
    const steps = buildBattleFactoryInteractionSteps(
      { kind: 'npc', npc: singles },
      dialogues,
      'BRENDAN',
    )!
    const choice = steps.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(choice?.options.map((o) => o.label)).toEqual(['CHALLENGE', 'INFO', 'CANCEL'])
    const lvChoice = choice!.options[0].steps.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(
      lvChoice!.options[0].steps.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_PRE_BATTLE_ROOM',
      ),
    ).toBe(true)

    const res = buildBattleFactoryInteractionSteps(
      {
        kind: 'sign',
        sign: {
          id: 'res',
          x: 2,
          y: 7,
          scriptId: 'BattleFrontier_BattleFactoryLobby_EventScript_ShowSinglesResults',
        },
      },
      dialogues,
      'BRENDAN',
    )
    expect(res?.some((s) => s.type === 'showResults')).toBe(true)
  })

  it('PreBattleRoom abre terminal de Rental (showRentalTerminal) e BattleRoom permite retornar ao Lobby', () => {
    const dialogues = makeFactoryDialogues()
    const pre = buildBattleFactoryOnEnterSteps(
      'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_PRE_BATTLE_ROOM',
      dialogues,
      makeFactorySession(),
      'BRENDAN',
    )
    expect(pre.some((s) => s.type === 'showRentalTerminal')).toBe(true)
    expect(
      pre.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_BATTLE_ROOM',
      ),
    ).toBe(true)

    const battle = buildBattleFactoryOnEnterSteps(
      'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_BATTLE_ROOM',
      dialogues,
      makeFactorySession(),
      'BRENDAN',
    )
    const choice = battle.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(choice?.options.map((o) => o.label)).toEqual(['RETURN TO LOBBY', 'LOOK AROUND'])
    expect(
      choice?.options[0].steps.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_LOBBY',
      ),
    ).toBe(true)
  })
})
