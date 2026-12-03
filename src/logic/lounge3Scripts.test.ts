import { describe, expect, it } from 'vitest'
import { buildLounge3InteractionSteps } from './lounge3Scripts'
import { createNpcRuntimeState } from './npcMovement'
import type { DialogueDatabase } from './types'

const DIALOGUES: DialogueDatabase = {
  texts: {
    BattleFrontier_Lounge3_Text_YouLookToughExplainGambling: [['Tough trainer!']],
    BattleFrontier_Lounge3_Text_Oh: [['Oh...']],
    BattleFrontier_Lounge3_Text_ChallengeBattleTowerSingle: [['Looking for Tower Singles!']],
    BattleFrontier_Lounge3_Text_HowMuchCanYouSpot: [['How much can you spot?']],
    BattleFrontier_Lounge3_Text_ThanksOffYouGo: [['Thanks! Off you go!']],
    BattleFrontier_Lounge3_Text_GetToBattleTowerSingle: [['Get to Battle Tower!']],
    BattleFrontier_Lounge3_Text_NotInterested: [['Not interested?!']],
    BattleFrontier_Lounge3_Text_TrainerGoodButRattled: [['Rattled at Dome']],
    BattleFrontier_Lounge3_Text_BackedWrongTrainer: [['Backed wrong trainer']],
    BattleFrontier_Lounge3_Text_KnowWinnerWhenISeeOne: [['Giggle!']],
    BattleFrontier_Lounge3_Text_ShouldBeTakingChallenges: [['Taking challenges']],
  },
  scripts: {},
}

function makeNpc(scriptId: string) {
  return createNpcRuntimeState(
    {
      id: scriptId,
      x: 4,
      y: 6,
      elevation: 0,
      spriteKey: 'hiker',
      facing: 'up',
      movementType: 'MOVEMENT_TYPE_FACE_UP',
      scriptId,
    },
    () => 0.5,
  )
}

describe('lounge3Scripts', () => {
  it('Gambler oferece menu de aposta 5 BP / 10 BP / 15 BP / CANCEL e aplica adjustBattlePoints + flag', () => {
    const steps = buildLounge3InteractionSteps(
      { kind: 'npc', npc: makeNpc('BattleFrontier_Lounge3_EventScript_Gambler') },
      DIALOGUES,
      {},
      'BRENDAN',
    )
    expect(steps).not.toBeNull()
    const choice = steps!.find((s) => s.type === 'choice')
    expect(choice).toBeDefined()
    if (choice && choice.type === 'choice') {
      expect(choice.options.map((o) => o.label)).toEqual(['5 BP', '10 BP', '15 BP', 'CANCEL'])
      expect(choice.options[0].steps.some((s) => s.type === 'adjustBattlePoints' && s.delta === -5)).toBe(true)
      expect(choice.options[1].steps.some((s) => s.type === 'adjustBattlePoints' && s.delta === -10)).toBe(true)
      expect(choice.options[2].steps.some((s) => s.type === 'adjustBattlePoints' && s.delta === -15)).toBe(true)
    }

    const activeBetSteps = buildLounge3InteractionSteps(
      { kind: 'npc', npc: makeNpc('BattleFrontier_Lounge3_EventScript_Gambler') },
      DIALOGUES,
      { FLAG_MET_BATTLE_FRONTIER_GAMBLER: true, FLAG_GAMBLER_BET_ACTIVE: true },
      'BRENDAN',
    )
    const msg = activeBetSteps!.filter((s) => s.type === 'message').flatMap((s) => s.pages.flat()).join(' ')
    expect(msg).toContain('Get to Battle Tower!')
  })

  it('4 frequentadores (FatMan, Woman, PokefanF, Man) resolvem diálogos originais', () => {
    for (const id of [
      'BattleFrontier_Lounge3_EventScript_FatMan',
      'BattleFrontier_Lounge3_EventScript_Woman',
      'BattleFrontier_Lounge3_EventScript_PokefanF',
      'BattleFrontier_Lounge3_EventScript_Man',
    ]) {
      const steps = buildLounge3InteractionSteps(
        { kind: 'npc', npc: makeNpc(id) },
        DIALOGUES,
        {},
        'BRENDAN',
      )
      expect(steps!.length).toBeGreaterThan(0)
    }
  })
})
