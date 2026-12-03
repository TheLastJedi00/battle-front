import { describe, expect, it } from 'vitest'
import {
  BATTLE_PALACE_NATURE_TEXT,
  buildLounge5InteractionSteps,
  getNatureGirlTextLabel,
} from './lounge5Scripts'
import { createNpcRuntimeState } from './npcMovement'
import type { DialogueDatabase } from './types'

const DIALOGUES: DialogueDatabase = {
  texts: {
    BattleFrontier_Lounge5_Text_NatureGirlGreeting: [['Can I see your mon?']],
    BattleFrontier_Lounge5_Text_NatureGirlNoneShown: [['Boo! Cheapie!']],
    BattleFrontier_Lounge5_Text_NatureGirlAttackHighAttackLow: [['Attack/Attack']],
    BattleFrontier_Lounge5_Text_NatureGirlAttackHighDefenseLow: [['Attack/Defense']],
    BattleFrontier_Lounge5_Text_NatureGirlAttackHighSupportLow: [['Attack/Support']],
    BattleFrontier_Lounge5_Text_NatureGirlDefenseHighAttackLow: [['Defense/Attack']],
    BattleFrontier_Lounge5_Text_NatureGirlDefenseHighDefenseLow: [['Defense/Defense']],
    BattleFrontier_Lounge5_Text_NatureGirlDefenseHighSupportLow: [['Defense/Support']],
    BattleFrontier_Lounge5_Text_NatureGirlSupportHighAttackLow: [['Support/Attack']],
    BattleFrontier_Lounge5_Text_NatureGirlSupportHighDefenseLow: [['Support/Defense']],
    BattleFrontier_Lounge5_Text_NatureGirlSupportHighSupportLow: [['Support/Support']],
    BattleFrontier_Lounge5_Text_NatureGirlEgg: [['Egg is asleep!']],
    BattleFrontier_Lounge5_Text_LadyClaimsSheUnderstandsPokemon: [['How charming!']],
    BattleFrontier_Lounge5_Text_GirlSayingSomethingProfound: [['Profound']],
    BattleFrontier_Lounge5_Text_GirlPlaysAtRedHouseALot: [['Red house']],
  },
  scripts: {},
}

function makeNpc(scriptId: string) {
  return createNpcRuntimeState(
    {
      id: scriptId,
      x: 12,
      y: 4,
      elevation: 4,
      spriteKey: 'little_girl',
      facing: 'left',
      movementType: 'MOVEMENT_TYPE_FACE_LEFT',
      scriptId,
    },
    () => 0.5,
  )
}

describe('lounge5Scripts (Nature Girl)', () => {
  it('mapeia todas as 25 Naturezas oficiais do Emerald para o comportamento na Battle Palace', () => {
    expect(Object.keys(BATTLE_PALACE_NATURE_TEXT)).toHaveLength(25)
    expect(getNatureGirlTextLabel('Hardy')).toBe(
      'BattleFrontier_Lounge5_Text_NatureGirlAttackHighAttackLow',
    )
    expect(getNatureGirlTextLabel('Adamant')).toBe(
      'BattleFrontier_Lounge5_Text_NatureGirlAttackHighSupportLow',
    )
    expect(getNatureGirlTextLabel('Bold')).toBe(
      'BattleFrontier_Lounge5_Text_NatureGirlDefenseHighAttackLow',
    )
    expect(getNatureGirlTextLabel('Calm')).toBe(
      'BattleFrontier_Lounge5_Text_NatureGirlSupportHighDefenseLow',
    )
    expect(getNatureGirlTextLabel('Timid')).toBe(
      'BattleFrontier_Lounge5_Text_NatureGirlAttackHighSupportLow',
    )
  })

  it('NatureGirl oferece consulta interativa e os 3 visitantes exibem textos originais', () => {
    const steps = buildLounge5InteractionSteps(
      { kind: 'npc', npc: makeNpc('BattleFrontier_Lounge5_EventScript_NatureGirl') },
      DIALOGUES,
      'BRENDAN',
    )
    expect(steps!.some((s) => s.type === 'choice')).toBe(true)

    for (const id of [
      'BattleFrontier_Lounge5_EventScript_Gentleman',
      'BattleFrontier_Lounge5_EventScript_BlackBelt',
      'BattleFrontier_Lounge5_EventScript_LittleBoy',
    ]) {
      expect(
        buildLounge5InteractionSteps({ kind: 'npc', npc: makeNpc(id) }, DIALOGUES, 'BRENDAN')!.length,
      ).toBeGreaterThan(0)
    }
  })
})
