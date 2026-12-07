import { describe, expect, it } from 'vitest'
import { buildLounge1InteractionSteps, evaluatePokemonIvs } from './lounge1Scripts'
import { createNpcRuntimeState } from './npcMovement'
import type { DialogueDatabase } from './types'

const DIALOGUES: DialogueDatabase = {
  texts: {
    BattleFrontier_Lounge1_Text_PokemonBreederIntro: [['For 70 years!']],
    BattleFrontier_Lounge1_Text_LetsLookAtYourPokemon: [['Lets look!']],
    BattleFrontier_Lounge1_Text_AverageAbility: [['Average']],
    BattleFrontier_Lounge1_Text_BetterThanAverageAbility: [['Better than average']],
    BattleFrontier_Lounge1_Text_ImpressiveAbility: [['Quite impressive']],
    BattleFrontier_Lounge1_Text_OutstandingAbility: [['Wonderfully outstanding']],
    BattleFrontier_Lounge1_Text_BestAspectHP: [['Best HP']],
    BattleFrontier_Lounge1_Text_BestAspectAtk: [['Best ATK']],
    BattleFrontier_Lounge1_Text_BestAspectDef: [['Best DEF']],
    BattleFrontier_Lounge1_Text_BestAspectSpAtk: [['Best SPATK']],
    BattleFrontier_Lounge1_Text_BestAspectSpDef: [['Best SPDEF']],
    BattleFrontier_Lounge1_Text_BestAspectSpeed: [['Best SPEED']],
    BattleFrontier_Lounge1_Text_StatRelativelyGood: [['Relatively good']],
    BattleFrontier_Lounge1_Text_StatImpressive: [['Stat impressive']],
    BattleFrontier_Lounge1_Text_StatOutstanding: [['Stat outstanding']],
    BattleFrontier_Lounge1_Text_StatFlawless: [['Flawless!']],
    BattleFrontier_Lounge1_Text_EvenICantTell: [['An egg!']],
    BattleFrontier_Lounge1_Text_NoTimeForMyAdvice: [['No time!']],
    BattleFrontier_Lounge1_Text_SaidMyMonIsOutstanding: [['Boy1']],
    BattleFrontier_Lounge1_Text_DidntDoAnythingSpecialRaisingIt: [['Boy2']],
  },
  scripts: {},
}

function makeNpc(scriptId: string) {
  return createNpcRuntimeState(
    {
      id: scriptId,
      x: 0,
      y: 6,
      elevation: 0,
      spriteKey: 'old_man',
      facing: 'right',
      movementType: 'MOVEMENT_TYPE_FACE_RIGHT',
      scriptId,
    },
    () => 0.5,
  )
}

describe('lounge1Scripts (IV Judge)', () => {
  it('evaluatePokemonIvs segue exatamente os limiares do Emerald (<=90, <=120, <=150, >=151 e <=15, <=25, <=30, 31)', () => {
    expect(evaluatePokemonIvs({ hp: 10, atk: 12, def: 10, spatk: 10, spdef: 10, speed: 15 })).toEqual({
      totalLabel: 'BattleFrontier_Lounge1_Text_AverageAbility',
      bestStatLabel: 'BattleFrontier_Lounge1_Text_BestAspectSpeed',
      bestValueLabel: 'BattleFrontier_Lounge1_Text_StatRelativelyGood',
    })
    expect(evaluatePokemonIvs({ hp: 22, atk: 18, def: 18, spatk: 18, spdef: 18, speed: 18 })).toEqual({
      totalLabel: 'BattleFrontier_Lounge1_Text_BetterThanAverageAbility',
      bestStatLabel: 'BattleFrontier_Lounge1_Text_BestAspectHP',
      bestValueLabel: 'BattleFrontier_Lounge1_Text_StatImpressive',
    })
    expect(evaluatePokemonIvs({ hp: 20, atk: 20, def: 20, spatk: 30, spdef: 25, speed: 25 })).toEqual({
      totalLabel: 'BattleFrontier_Lounge1_Text_ImpressiveAbility',
      bestStatLabel: 'BattleFrontier_Lounge1_Text_BestAspectSpAtk',
      bestValueLabel: 'BattleFrontier_Lounge1_Text_StatOutstanding',
    })
    expect(evaluatePokemonIvs({ hp: 31, atk: 31, def: 28, spatk: 20, spdef: 28, speed: 30 })).toEqual({
      totalLabel: 'BattleFrontier_Lounge1_Text_OutstandingAbility',
      bestStatLabel: 'BattleFrontier_Lounge1_Text_BestAspectHP',
      bestValueLabel: 'BattleFrontier_Lounge1_Text_StatFlawless',
    })
  })

  it('Breeder oferece menu de avaliação da equipe e Boy1/Boy2 resolvem diálogos', () => {
    const steps = buildLounge1InteractionSteps(
      { kind: 'npc', npc: makeNpc('BattleFrontier_Lounge1_EventScript_Breeder') },
      DIALOGUES,
      {},
      'BRENDAN',
    )
    expect(steps!.some((s) => s.type === 'choice')).toBe(true)

    for (const id of [
      'BattleFrontier_Lounge1_EventScript_Boy1',
      'BattleFrontier_Lounge1_EventScript_Boy2',
    ]) {
      expect(
        buildLounge1InteractionSteps({ kind: 'npc', npc: makeNpc(id) }, DIALOGUES, {}, 'BRENDAN')!
          .length,
      ).toBeGreaterThan(0)
    }
  })
})
