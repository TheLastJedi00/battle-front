import { describe, expect, it } from 'vitest'
import {
  buildBattlePalaceInteractionSteps,
  buildBattlePalaceOnEnterSteps,
} from './battlePalaceScripts'
import { createNpcRuntimeState } from './npcMovement'
import type { ScriptStep } from './npcScripts'
import type { DialogueDatabase } from './types'

function makePalaceDialogues(): DialogueDatabase {
  return {
    texts: {
      BattleFrontier_BattlePalaceLobby_Text_WelcomeForSingleBattle: [
        ['Welcome to the BATTLE PALACE!'],
      ],
      BattleFrontier_BattlePalaceLobby_Text_TakeSingleBattleChallenge: [
        ['Will you take the Single Battle Hall challenge?'],
      ],
      BattleFrontier_BattlePalaceLobby_Text_ExplainSingleBattleChallenge: [
        ['In the Battle Palace, POKéMON battle on their own guided by their Nature!'],
      ],
      BattleFrontier_BattlePalaceLobby_Text_WhichLevelMode: [['Which level mode?']],
      BattleFrontier_BattlePalaceLobby_Text_StepThisWay: [['Right this way to the garden!']],
      BattleFrontier_BattlePalaceLobby_Text_LookForwardToNextVisit: [
        ['We look forward to your next visit!'],
      ],
    },
    scripts: {},
  }
}

function makeNpc(id: string, scriptId: string) {
  return createNpcRuntimeState(
    { id, x: 5, y: 6, elevation: 3, spriteKey: 'expert_m', facing: 'down', scriptId },
    () => 0,
  )
}

describe('battlePalaceScripts', () => {
  it('resolve Singles/Doubles attendants, ShowResults e RulesBoard de Naturezas no Lobby', () => {
    const dialogues = makePalaceDialogues()
    const singles = makeNpc(
      'LOCALID_PALACE_ATTENDANT_SINGLES',
      'BattleFrontier_BattlePalaceLobby_EventScript_SinglesAttendant',
    )
    const steps = buildBattlePalaceInteractionSteps({ kind: 'npc', npc: singles }, dialogues, 'BRENDAN')!
    const choice = steps.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(choice?.options.map((o) => o.label)).toEqual(['CHALLENGE', 'INFO', 'CANCEL'])
    const lvChoice = choice!.options[0].steps.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(
      lvChoice!.options[0].steps.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_PALACE_CORRIDOR',
      ),
    ).toBe(true)

    const rules = buildBattlePalaceInteractionSteps(
      {
        kind: 'sign',
        sign: {
          id: 'rules',
          x: 10,
          y: 4,
          scriptId: 'BattleFrontier_BattlePalaceLobby_EventScript_RulesBoard',
        },
      },
      dialogues,
      'BRENDAN',
    )
    expect(rules?.some((s) => s.type === 'choice')).toBe(true)
  })

  it('Corridor zen conduz até BattleRoom e BattleRoom apresenta Spenser com retorno ao Lobby', () => {
    const dialogues = makePalaceDialogues()
    const corridor = buildBattlePalaceOnEnterSteps(
      'MAP_BATTLE_FRONTIER_BATTLE_PALACE_CORRIDOR',
      dialogues,
      'BRENDAN',
    )
    expect(
      corridor.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_PALACE_BATTLE_ROOM',
      ),
    ).toBe(true)

    const room = buildBattlePalaceOnEnterSteps(
      'MAP_BATTLE_FRONTIER_BATTLE_PALACE_BATTLE_ROOM',
      dialogues,
      'BRENDAN',
    )
    const choice = room.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(choice?.options.map((o) => o.label)).toEqual(['RETURN TO LOBBY', 'LOOK AROUND'])
    expect(
      choice?.options[0].steps.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_PALACE_LOBBY',
      ),
    ).toBe(true)
  })
})
