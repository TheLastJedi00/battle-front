import { describe, expect, it } from 'vitest'
import { buildLounge6InteractionSteps } from './lounge6Scripts'
import { createNpcRuntimeState } from './npcMovement'
import type { DialogueDatabase } from './types'

const DIALOGUES: DialogueDatabase = {
  texts: {
    BattleFrontier_Lounge6_Text_WouldYouLikeToTrade: [
      ['Trade a {STR_VAR_1} for my {STR_VAR_2}?'],
    ],
    BattleFrontier_Lounge6_Text_PromiseIllBeGoodToIt: [['Be good to my {STR_VAR_2}!']],
    BattleFrontier_Lounge6_Text_WellThatsFineToo: [['Well, fine too.']],
    BattleFrontier_Lounge6_Text_SkittySoMuchCuterThanImagined: [['SKITTY is so much cuter!']],
  },
  scripts: {},
}

function makeTrader() {
  return createNpcRuntimeState(
    {
      id: 'lounge-6-npc-0',
      x: 2,
      y: 4,
      elevation: 0,
      spriteKey: 'beauty',
      facing: 'right',
      movementType: 'MOVEMENT_TYPE_FACE_RIGHT',
      scriptId: 'BattleFrontier_Lounge6_EventScript_Trader',
    },
    () => 0.5,
  )
}

describe('lounge6Scripts (Skitty <-> Meowth Trade)', () => {
  it('interpola SKITTY/MEOWTH, suporta recusa e aceite (meowth-cry + FLAG_BATTLE_FRONTIER_TRADE_DONE)', () => {
    const steps = buildLounge6InteractionSteps(
      { kind: 'npc', npc: makeTrader() },
      DIALOGUES,
      {},
      'BRENDAN',
    )
    expect(steps).not.toBeNull()
    const choice = steps!.find((s) => s.type === 'choice')
    expect(choice).toBeDefined()
    if (choice && choice.type === 'choice') {
      const prompt = (choice.promptPages ?? []).flat().join(' ')
      expect(prompt).toContain('SKITTY')
      expect(prompt).toContain('MEOWTH')
      expect(prompt).not.toContain('{STR_VAR_')

      const yes = choice.options.find((o) => o.label === 'YES')!
      expect(yes.steps.some((s) => s.type === 'sfx' && s.sound === 'meowth-cry')).toBe(true)
      expect(
        yes.steps.some(
          (s) => s.type === 'setFlag' && s.flag === 'FLAG_BATTLE_FRONTIER_TRADE_DONE' && s.value,
        ),
      ).toBe(true)

      const no = choice.options.find((o) => o.label === 'NO')!
      expect(no.steps.some((s) => s.type === 'message')).toBe(true)
    }
  })

  it('após a troca concluída exibe SkittySoMuchCuterThanImagined', () => {
    const steps = buildLounge6InteractionSteps(
      { kind: 'npc', npc: makeTrader() },
      DIALOGUES,
      { FLAG_BATTLE_FRONTIER_TRADE_DONE: true },
      'BRENDAN',
    )
    const text = steps!
      .filter((s) => s.type === 'message')
      .flatMap((s) => s.pages.flat())
      .join(' ')
    expect(text).toContain('SKITTY is so much cuter!')
  })
})
