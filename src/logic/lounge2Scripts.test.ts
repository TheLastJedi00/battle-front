import { describe, expect, it } from 'vitest'
import { buildLounge2InteractionSteps } from './lounge2Scripts'
import { createNpcRuntimeState } from './npcMovement'
import type { DialogueDatabase } from './types'

const DIALOGUES: DialogueDatabase = {
  texts: {
    BattleFrontier_Lounge2_Text_FrontierManiacIntro: [['I am the Frontier Maniac!']],
    BattleFrontier_Lounge2_Text_SwingByForTheLatestWord: [['Latest word!']],
    BattleFrontier_Lounge2_Text_FacilityIsHottest: [['{STR_VAR_1} is hottest!']],
    BattleFrontier_Lounge2_Text_SalonMaidenIsThere: [['Salon Maiden!']],
    BattleFrontier_Lounge2_Text_SalonMaidenSilverMons: [['Silver mons']],
    BattleFrontier_Lounge2_Text_DomeAceIsThere: [['Dome Ace!']],
    BattleFrontier_Lounge2_Text_DomeAceSilverMons: [['Dome silver']],
    BattleFrontier_Lounge2_Text_FactoryHeadIsThere: [['Factory Head!']],
    BattleFrontier_Lounge2_Text_FactoryHeadSilverMons: [['Factory silver']],
    BattleFrontier_Lounge2_Text_PikeQueenIsThere: [['Pike Queen!']],
    BattleFrontier_Lounge2_Text_PikeQueenSilverMons: [['Pike silver']],
    BattleFrontier_Lounge2_Text_ArenaTycoonIsThere: [['Arena Tycoon!']],
    BattleFrontier_Lounge2_Text_ArenaTycoonSilverMons: [['Arena silver']],
    BattleFrontier_Lounge2_Text_PalaceMavenIsThere: [['Palace Maven!']],
    BattleFrontier_Lounge2_Text_PalaceMavenSilverMons: [['Palace silver']],
    BattleFrontier_Lounge2_Text_PyramidKingIsThere: [['Pyramid King!']],
    BattleFrontier_Lounge2_Text_PyramidKingSilverMons: [['Pyramid silver']],
    BattleFrontier_Lounge2_Text_NewsGatheringPower: [['News gathering!']],
    BattleFrontier_Lounge2_Text_AmazingPowersOfObservation: [['Observation!']],
    BattleFrontier_Lounge2_Text_AmazingPowerOfPersuasion: [['Persuasion!']],
    BattleFrontier_Lounge2_Text_ThisPlaceIsScaringMe: [['Scaring me!']],
  },
  scripts: {},
}

function makeNpc(scriptId: string) {
  return createNpcRuntimeState(
    {
      id: scriptId,
      x: 8,
      y: 4,
      elevation: 0,
      spriteKey: 'maniac',
      facing: 'right',
      movementType: 'MOVEMENT_TYPE_FACE_RIGHT',
      scriptId,
    },
    () => 0.5,
  )
}

describe('lounge2Scripts', () => {
  it('FrontierManiac oferece dicas das 7 instalações e ativa FLAG_MET_BATTLE_FRONTIER_MANIAC', () => {
    const steps = buildLounge2InteractionSteps(
      { kind: 'npc', npc: makeNpc('BattleFrontier_Lounge2_EventScript_FrontierManiac') },
      DIALOGUES,
      {},
      'BRENDAN',
    )
    expect(steps!.some((s) => s.type === 'setFlag' && s.flag === 'FLAG_MET_BATTLE_FRONTIER_MANIAC')).toBe(true)
    const choice = steps!.find((s) => s.type === 'choice')
    expect(choice).toBeDefined()
    if (choice && choice.type === 'choice') {
      expect(choice.options.length).toBe(8) // 7 facilities + EXIT
    }
  })

  it('Maniac1..3 e TriathleteF exibem os textos originais', () => {
    for (const id of [
      'BattleFrontier_Lounge2_EventScript_Maniac1',
      'BattleFrontier_Lounge2_EventScript_Maniac2',
      'BattleFrontier_Lounge2_EventScript_Maniac3',
      'BattleFrontier_Lounge2_EventScript_TriathleteF',
    ]) {
      const steps = buildLounge2InteractionSteps(
        { kind: 'npc', npc: makeNpc(id) },
        DIALOGUES,
        {},
        'BRENDAN',
      )
      expect(steps!.length).toBeGreaterThan(0)
    }
  })
})
