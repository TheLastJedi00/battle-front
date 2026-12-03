import { describe, expect, it } from 'vitest'
import { createNpcRuntimeState } from './npcMovement'
import { buildScottsHouseInteractionSteps } from './scottsHouseScripts'
import type { DialogueDatabase } from './types'

const DIALOGUES: DialogueDatabase = {
  texts: {
    BattleFrontier_ScottsHouse_Text_WelcomeToBattleFrontier: [['Welcome {PLAYER}!']],
    BattleFrontier_ScottsHouse_Text_HowMuchEffortItTookToMakeReal: [['It took years.']],
    BattleFrontier_ScottsHouse_Text_HaveThisAsMementoOfOurPathsCrossing: [['Take this memento.']],
    BattleFrontier_ScottsHouse_Text_ObtainedXBattlePoints: [['{PLAYER} obtained {STR_VAR_1} BP.']],
    BattleFrontier_ScottsHouse_Text_ExplainBattlePoints: [['Use BP wisely.']],
    BattleFrontier_ScottsHouse_Text_ExpectingGreatThings: [['Expecting great things!']],
    BattleFrontier_ScottsHouse_Text_WhyIGoSeekingTrainers: [['Purity of battle.']],
    BattleFrontier_ScottsHouse_Text_HaveYouMetFrontierBrain: [['Met any Frontier Brains?']],
    BattleFrontier_ScottsHouse_Text_MayFindWildMonsInFrontier: [['Wild mons in Frontier!']],
    BattleFrontier_ScottsHouse_Text_YouveCollectedAllSilverSymbols: [['All Silver Symbols!']],
    BattleFrontier_ScottsHouse_Text_YouveCollectedAllGoldSymbols: [['All Gold Symbols!']],
    BattleFrontier_ScottsHouse_Text_SoGladIBroughtYouHere: [['So glad I brought you here!']],
    BattleFrontier_ScottsHouse_Text_Beat50TrainersInARow: [['Beat 50 trainers!']],
    BattleFrontier_ScottsHouse_Text_Beat100TrainersInARow: [['Beat 100 trainers!']],
    BattleFrontier_ScottsHouse_Text_ExpectingToHearEvenGreaterThings: [['Greater things!']],
  },
  scripts: {},
}

function makeScott() {
  return createNpcRuntimeState(
    {
      id: 'LOCALID_SCOTTS_HOUSE_SCOTT',
      x: 2,
      y: 3,
      elevation: 3,
      spriteKey: 'scott',
      facing: 'down',
      widthTiles: 1,
      heightTiles: 2,
      movementType: 'MOVEMENT_TYPE_LOOK_AROUND',
      movementRangeX: 1,
      movementRangeY: 1,
      scriptId: 'BattleFrontier_ScottsHouse_EventScript_Scott',
    },
    () => 0.5,
  )
}

describe('scottsHouseScripts', () => {
  it('primeira visita entrega boas-vindas, +3 BP e ativa FLAG_SCOTT_GIVES_BATTLE_POINTS', () => {
    const steps = buildScottsHouseInteractionSteps(
      { kind: 'npc', npc: makeScott() },
      DIALOGUES,
      {},
      'BRENDAN',
    )
    expect(steps).not.toBeNull()
    expect(steps!.some((s) => s.type === 'adjustBattlePoints' && s.delta === 3)).toBe(true)
    expect(
      steps!.some(
        (s) => s.type === 'setFlag' && s.flag === 'FLAG_SCOTT_GIVES_BATTLE_POINTS' && s.value,
      ),
    ).toBe(true)
    const msgTexts = steps!
      .filter((s) => s.type === 'message')
      .flatMap((s) => s.pages.flat())
      .join(' ')
    expect(msgTexts).toContain('BRENDAN obtained 3 BP.')
  })

  it('visitas subsequentes oferecem menu de comentários e marcos Silver/Gold/Shields', () => {
    const steps = buildScottsHouseInteractionSteps(
      { kind: 'npc', npc: makeScott() },
      DIALOGUES,
      { FLAG_SCOTT_GIVES_BATTLE_POINTS: true },
      'BRENDAN',
    )
    expect(steps).not.toBeNull()
    const choice = steps!.find((s) => s.type === 'choice')
    expect(choice).toBeDefined()
    if (choice && choice.type === 'choice') {
      const labels = choice.options.map((o) => o.label)
      expect(labels).toContain('SILVER SYMBOLS')
      expect(labels).toContain('GOLD SYMBOLS')
      expect(labels).toContain('TOWER SHIELDS')
      expect(labels).toContain('FRONTIER TIPS')
    }
  })
})
