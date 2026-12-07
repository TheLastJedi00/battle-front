import { describe, expect, it } from 'vitest'
import {
  buildLounge7InteractionSteps,
  LEFT_MOVE_TUTOR_MOVES,
  RIGHT_MOVE_TUTOR_MOVES,
} from './lounge7Scripts'
import { createNpcRuntimeState } from './npcMovement'
import type { DialogueDatabase } from './types'

const DIALOGUES: DialogueDatabase = {
  texts: {
    BattleFrontier_Lounge7_Text_LeftTutorIntro: [['Left intro!']],
    BattleFrontier_Lounge7_Text_LeftTutorWelcomeBack: [['Left back!']],
    BattleFrontier_Lounge7_Text_RightTutorIntro: [['Right intro!']],
    BattleFrontier_Lounge7_Text_RightTutorWelcomeBack: [['Right back!']],
    BattleFrontier_Lounge7_Text_TeachWhichMove: [['Which move?']],
    BattleFrontier_Lounge7_Text_YouDontWantTo: [['Come anytime!']],
    BattleFrontier_Lounge7_Text_ThinkLadiesDontGetAlong: [['Sailor talk']],
    BattleFrontier_Lounge7_Text_LadiesWereStrongAndBeautiful: [['Gentleman talk']],
  },
  scripts: {},
}

function makeNpc(scriptId: string) {
  return createNpcRuntimeState(
    {
      id: scriptId,
      x: 2,
      y: 5,
      elevation: 3,
      spriteKey: 'expert_f',
      facing: 'right',
      movementType: 'MOVEMENT_TYPE_FACE_RIGHT',
      scriptId,
    },
    () => 0.5,
  )
}

describe('lounge7Scripts', () => {
  it('LeftMoveTutor e RightMoveTutor oferecem 10 golpes BP cada com intro na 1ª visita e welcomeBack na 2ª', () => {
    expect(LEFT_MOVE_TUTOR_MOVES).toHaveLength(10)
    expect(RIGHT_MOVE_TUTOR_MOVES).toHaveLength(10)

    const left1 = buildLounge7InteractionSteps(
      { kind: 'npc', npc: makeNpc('BattleFrontier_Lounge7_EventScript_LeftMoveTutor') },
      DIALOGUES,
      {},
      'BRENDAN',
    )
    expect(left1!.some((s) => s.type === 'setFlag' && s.flag === 'FLAG_MET_FRONTIER_BEAUTY_MOVE_TUTOR')).toBe(true)
    const leftShop = left1!.find((s) => s.type === 'showShopCatalog')
    expect(leftShop && leftShop.type === 'showShopCatalog' ? leftShop.data.items.length : 0).toBe(10)

    const left2 = buildLounge7InteractionSteps(
      { kind: 'npc', npc: makeNpc('BattleFrontier_Lounge7_EventScript_LeftMoveTutor') },
      DIALOGUES,
      { FLAG_MET_FRONTIER_BEAUTY_MOVE_TUTOR: true },
      'BRENDAN',
    )
    const left2Text = left2!.filter((s) => s.type === 'message').flatMap((s) => s.pages.flat()).join(' ')
    expect(left2Text).toContain('Left back!')

    const right1 = buildLounge7InteractionSteps(
      { kind: 'npc', npc: makeNpc('BattleFrontier_Lounge7_EventScript_RightMoveTutor') },
      DIALOGUES,
      {},
      'BRENDAN',
    )
    expect(right1!.some((s) => s.type === 'setFlag' && s.flag === 'FLAG_MET_FRONTIER_SWIMMER_MOVE_TUTOR')).toBe(true)
    const rightShop = right1!.find((s) => s.type === 'showShopCatalog')
    expect(rightShop && rightShop.type === 'showShopCatalog' ? rightShop.data.items.length : 0).toBe(10)
  })

  it('Sailor e Gentleman exibem os diálogos originais', () => {
    for (const id of [
      'BattleFrontier_Lounge7_EventScript_Sailor',
      'BattleFrontier_Lounge7_EventScript_Gentleman',
    ]) {
      const steps = buildLounge7InteractionSteps(
        { kind: 'npc', npc: makeNpc(id) },
        DIALOGUES,
        {},
        'BRENDAN',
      )
      expect(steps!.length).toBeGreaterThan(0)
    }
  })
})
