import { describe, expect, it } from 'vitest'
import { createNpcRuntimeState } from './npcMovement'
import { buildPokemonCenterInteractionSteps } from './pokemonCenterScripts'
import type { DialogueDatabase } from './types'

const DIALOGUES: DialogueDatabase = {
  texts: {
    BattleFrontier_PokemonCenter_1F_Text_NeverSeenPokemon: [['Never seen that mon!']],
    BattleFrontier_PokemonCenter_1F_Text_NextStopBattleArena: [['Next stop, Battle Arena!']],
    BattleFrontier_PokemonCenter_1F_Text_GoingThroughEveryChallenge: [['Giggle... this baby!']],
    BattleFrontier_PokemonCenter_1F_Text_Skitty: [['SKITTY: Mya myaaah!']],
  },
  scripts: {},
}

function makeNpc(id: string, scriptId: string) {
  return createNpcRuntimeState(
    {
      id,
      x: 7,
      y: 2,
      elevation: 3,
      spriteKey: 'nurse',
      facing: 'down',
      movementType: 'MOVEMENT_TYPE_FACE_DOWN',
      scriptId,
    },
    () => 0.5,
  )
}

describe('pokemonCenterScripts', () => {
  it('Nurse oferece cura YES (sfx heal + animação) e NO (despedida)', () => {
    const steps = buildPokemonCenterInteractionSteps(
      {
        kind: 'npc',
        npc: makeNpc('LOCALID_FRONTIER_NURSE', 'BattleFrontier_PokemonCenter_1F_EventScript_Nurse'),
      },
      DIALOGUES,
      'BRENDAN',
    )
    expect(steps).not.toBeNull()
    const choice = steps!.find((s) => s.type === 'choice')
    expect(choice).toBeDefined()
    if (choice && choice.type === 'choice') {
      const yes = choice.options.find((o) => o.label === 'YES')
      const no = choice.options.find((o) => o.label === 'NO')
      expect(yes).toBeDefined()
      expect(no).toBeDefined()
      expect(yes!.steps.some((s) => s.type === 'sfx' && s.sound === 'heal')).toBe(true)
      expect(no!.steps.some((s) => s.type === 'message')).toBe(true)
    }
  })

  it('Skitty toca skitty-cry e mostra fala original; visitantes do 1F e Cable Club 2F resolvem', () => {
    const skittySteps = buildPokemonCenterInteractionSteps(
      {
        kind: 'npc',
        npc: makeNpc('skitty', 'BattleFrontier_PokemonCenter_1F_EventScript_Skitty'),
      },
      DIALOGUES,
      'BRENDAN',
    )
    expect(skittySteps!.some((s) => s.type === 'sfx' && s.sound === 'skitty-cry')).toBe(true)

    for (const scriptId of [
      'BattleFrontier_PokemonCenter_1F_EventScript_SchoolKid',
      'BattleFrontier_PokemonCenter_1F_EventScript_Man',
      'BattleFrontier_PokemonCenter_1F_EventScript_Picnicker',
      'Common_EventScript_UnionRoomAttendant',
      'Common_EventScript_WirelessClubAttendant',
      'Common_EventScript_DirectCornerAttendant',
      'CableClub_EventScript_MysteryGiftMan',
    ]) {
      const steps = buildPokemonCenterInteractionSteps(
        { kind: 'npc', npc: makeNpc(scriptId, scriptId) },
        DIALOGUES,
        'BRENDAN',
      )
      expect(steps, `missing steps for ${scriptId}`).not.toBeNull()
      expect(steps!.length).toBeGreaterThan(0)
    }
  })
})
