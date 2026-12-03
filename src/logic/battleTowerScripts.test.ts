import { describe, expect, it } from 'vitest'
import {
  buildBattleTowerInteractionSteps,
  buildBattleTowerOnEnterSteps,
  TOWER_PARTNERS,
  type TowerSessionView,
} from './battleTowerScripts'
import { createNpcRuntimeState } from './npcMovement'
import type { ScriptStep } from './npcScripts'
import type { DialogueDatabase, NpcPlacement } from './types'

function makeTowerDialogues(): DialogueDatabase {
  return {
    texts: {
      BattleFrontier_BattleTowerLobby_Text_WelcomSingleBattle: [['Welcome to SINGLE BATTLE ROOMS!']],
      BattleFrontier_BattleTowerLobby_Text_TakeSinglesChallenge: [['Take a SINGLE BATTLE challenge?']],
      BattleFrontier_BattleTowerLobby_Text_ExplainSinglesChallenge: [['Singles rules explained.']],
      BattleFrontier_BattleTowerLobby_Text_WelcomeDoubleBattle: [['Welcome to DOUBLE BATTLE ROOMS!']],
      BattleFrontier_BattleTowerLobby_Text_TakeDoublesChallenge: [['Take a DOUBLE BATTLE challenge?']],
      BattleFrontier_BattleTowerLobby_Text_ExplainDoublesChallenge: [['Doubles rules explained.']],
      BattleFrontier_BattleTowerLobby_Text_WelcomeMultiBattle: [['Welcome to MULTI BATTLE ROOMS!']],
      BattleFrontier_BattleTowerLobby_Text_TakeMultisChallenge: [['Take a MULTI BATTLE challenge?']],
      BattleFrontier_BattleTowerLobby_Text_ExplainMultisChallenge: [['Multis rules explained.']],
      BattleFrontier_BattleTowerLobby_Text_WelcomeLinkMultiBattle: [['Welcome to LINK MULTI ROOMS!']],
      BattleFrontier_BattleTowerLobby_Text_TakeLinkMultisChallenge: [['Take a LINK MULTI challenge?']],
      BattleFrontier_BattleTowerLobby_Text_ExplainLinkMultisChallenge: [['Link Multi rules explained.']],
      BattleFrontier_BattleTowerLobby_Text_WhichLevelMode: [['Which level mode?']],
      BattleFrontier_BattleTowerLobby_Text_ShowYouToBattleRoom: [['Right this way to the BATTLE ROOM!']],
      BattleFrontier_BattleTowerLobby_Text_LookForwardToAnotherChallenge: [['We look forward to your next challenge!']],
      BattleFrontier_BattleTowerLobby_Text_RulesAreListed: [['The BATTLE TOWER rules are listed.']],
      BattleFrontier_BattleTowerLobby_Text_ReadWhichHeading: [['Which heading do you want to read?']],
      BattleFrontier_BattleTowerLobby_Text_ExplainTowerRules: [['Tower basics.']],
      BattleFrontier_BattleTowerLobby_Text_ExplainMonRules: [['Pokémon rules.']],
      BattleFrontier_BattleTowerLobby_Text_ExplainSalonRules: [['Battle Salon rules.']],
      BattleFrontier_BattleTowerLobby_Text_ExplainMultiLinkRules: [['Multi Link rules.']],
      BattleFrontier_BattleTowerLobby_Text_DescribeFeelingsAboutBattleTower: [['Describe your feelings!']],
      BattleFrontier_BattleTowerLobby_Text_ThatsHowYouFeel: [["So that's how you feel!"]],
      BattleFrontier_BattleTowerLobby_Text_DontThinkMuchAboutIt: [["Don't think much about it."]],
      BattleFrontier_BattleTowerLobby_Text_WinsInRowRecorded: [['Wins in a row are recorded!']],
      BattleFrontier_BattleTowerLobby_Text_CanLeaveUntilLossOrSevenWins: [['Keep winning up to seven!']],
    },
    scripts: {
      BattleFrontier_BattleTowerLobby_EventScript_Woman: {
        facePlayer: true,
        textLabels: ['BattleFrontier_BattleTowerLobby_Text_WinsInRowRecorded'],
      },
      BattleFrontier_BattleTowerLobby_EventScript_Boy: {
        facePlayer: true,
        textLabels: ['BattleFrontier_BattleTowerLobby_Text_CanLeaveUntilLossOrSevenWins'],
      },
    },
  }
}

function makeLobbyNpc(id: string, scriptId: string, overrides: Partial<NpcPlacement> = {}) {
  return createNpcRuntimeState(
    {
      id,
      x: 6,
      y: 5,
      elevation: 3,
      spriteKey: 'teala',
      facing: 'down',
      scriptId,
      ...overrides,
    },
    () => 0,
  )
}

describe('battleTowerScripts — BattleTowerLobby', () => {
  it('Singles / Doubles / Multis / LinkMultis attendants oferecem CHALLENGE / INFO / CANCEL e guiam para o elevador', () => {
    const dialogues = makeTowerDialogues()
    const singles = makeLobbyNpc(
      'LOCALID_TOWER_ATTENDANT_SINGLES',
      'BattleFrontier_BattleTowerLobby_EventScript_SinglesAttendant',
    )

    const steps = buildBattleTowerInteractionSteps({ kind: 'npc', npc: singles }, dialogues, 'BRENDAN')
    expect(steps).not.toBeNull()

    const mainChoice = steps!.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(mainChoice?.options.map((o) => o.label)).toEqual(['CHALLENGE', 'INFO', 'CANCEL'])

    // INFO explains rules and returns to menu
    expect(mainChoice!.options[1].reopenParentChoice).toBe(true)

    // CHALLENGE opens level choice (LV. 50 / OPEN LEVEL / CANCEL)
    const levelChoice = mainChoice!.options[0].steps.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(levelChoice?.options.map((o) => o.label)).toEqual(['LV. 50', 'OPEN LEVEL', 'CANCEL'])

    // Selecting LV. 50 updates towerSession and warps to BattleTowerElevator
    const lv50Steps = levelChoice!.options[0].steps
    expect(
      lv50Steps.some(
        (s) => s.type === 'setTowerSession' && s.patch.mode === 'singles' && s.patch.levelMode === 'lv50',
      ),
    ).toBe(true)
    expect(
      lv50Steps.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_ELEVATOR',
      ),
    ).toBe(true)

    // Multis attendant sets mode='multis' and clears chosenPartnerId
    const multis = makeLobbyNpc(
      'LOCALID_TOWER_ATTENDANT_MULTIS',
      'BattleFrontier_BattleTowerLobby_EventScript_MultisAttendant',
    )
    const multiSteps = buildBattleTowerInteractionSteps({ kind: 'npc', npc: multis }, dialogues, 'BRENDAN')!
    const multiChoice = multiSteps.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )!
    const multiLevel = multiChoice.options[0].steps.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )!
    expect(
      multiLevel.options[0].steps.some(
        (s) => s.type === 'setTowerSession' && s.patch.mode === 'multis' && s.patch.chosenPartnerId === null,
      ),
    ).toBe(true)
  })

  it('gera showResults para os 4 quadros de recordes e menu multi-tópico para o RulesBoard', () => {
    const dialogues = makeTowerDialogues()

    for (const scriptId of [
      'BattleFrontier_BattleTowerLobby_EventScript_ShowSinglesResults',
      'BattleFrontier_BattleTowerLobby_EventScript_ShowDoublesResults',
      'BattleFrontier_BattleTowerLobby_EventScript_ShowMultisResults',
      'BattleFrontier_BattleTowerLobby_EventScript_ShowLinkMultisResults',
    ]) {
      const steps = buildBattleTowerInteractionSteps(
        { kind: 'sign', sign: { id: 's', x: 4, y: 5, scriptId } },
        dialogues,
        'BRENDAN',
      )
      expect(steps?.some((s) => s.type === 'showResults')).toBe(true)
    }

    const rulesSteps = buildBattleTowerInteractionSteps(
      {
        kind: 'sign',
        sign: {
          id: 'rules',
          x: 2,
          y: 1,
          scriptId: 'BattleFrontier_BattleTowerLobby_EventScript_RulesBoard',
        },
      },
      dialogues,
      'BRENDAN',
    )
    const rulesChoice = rulesSteps?.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(rulesChoice?.options.map((o) => o.label)).toEqual([
      'BATTLE TOWER',
      'POKéMON',
      'BATTLE SALON',
      'MULTI LINK',
      'EXIT',
    ])
    expect(rulesChoice?.options[0].reopenParentChoice).toBe(true)
  })

  it('resolve FeelingsMan, Reporter e Apprentice do Lobby', () => {
    const dialogues = makeTowerDialogues()

    for (const [id, scriptId] of [
      ['man', 'BattleFrontier_BattleTowerLobby_EventScript_FeelingsMan'],
      ['LOCALID_TOWER_LOBBY_REPORTER', 'BattleFrontier_BattleTowerLobby_EventScript_Reporter'],
      ['LOCALID_APPRENTICE', 'BattleFrontier_BattleTowerLobby_EventScript_Apprentice'],
    ]) {
      const steps = buildBattleTowerInteractionSteps(
        { kind: 'npc', npc: makeLobbyNpc(id, scriptId) },
        dialogues,
        'BRENDAN',
      )
      expect(steps && steps.length > 0, `expected steps for ${scriptId}`).toBe(true)
    }
  })
})

function makePartnerRoomDialogues(): DialogueDatabase {
  const texts: Record<string, string[][]> = {
    BattleFrontier_BattleTowerMultiPartnerRoom_Text_PleaseFindPartner: [
      ['Please find a partner from out of', 'the TRAINERS gathered here.'],
    ],
    BattleFrontier_BattleTowerMultiPartnerRoom_Text_QuitLookingForPartner: [
      ['Would you like to quit looking', 'for a partner?'],
    ],
    BattleFrontier_BattleTowerMultiPartnerRoom_Text_PleaseFindPartner2: [
      ['Please find a partner from out of', 'the TRAINERS gathered here.'],
    ],
    BattleFrontier_BattleTowerMultiPartnerRoom_Text_ThankYouForChoosingPartner: [
      ['Thank you for choosing a partner.', 'I will now show you to the MULTI BATTLE ROOM.'],
    ],
    BattleFrontier_BattleTowerBattleRoom_Text_ReadyForOpponent: [
      ['Are you ready for your opponent?'],
    ],
  }
  for (let i = 1; i <= 8; i++) {
    texts[`BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice${i}Intro`] = [
      ["Hi, I'm {STR_VAR_3}, {STR_VAR_1}'s no. {STR_VAR_2} apprentice!"],
    ]
    texts[`BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice${i}Mon1`] = [
      ['{STR_VAR_3} advised me: one {STR_VAR_2} with {STR_VAR_1} and'],
    ]
    texts[`BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice${i}Mon2Ask`] = [
      ['one {STR_VAR_2} with {STR_VAR_1}. Team up with me?'],
    ]
    texts[`BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice${i}Accept`] = [
      ['Awesome! Let us go register!'],
    ]
    texts[`BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice${i}Reject`] = [
      ['Oh, maybe another time!'],
    ]
  }
  return { texts, scripts: {} }
}

function makeSession(overrides: Partial<TowerSessionView> = {}): TowerSessionView {
  return {
    mode: 'singles',
    levelMode: 'lv50',
    chosenPartnerId: null,
    partnerSpriteKey: null,
    partnerName: null,
    partnerClass: null,
    floor: 1,
    ...overrides,
  }
}

describe('battleTowerScripts — 6 salas restantes e 8 parceiros', () => {
  it('BattleTowerElevator executa shake/sfx e roteia para Corridor, MultiPartnerRoom ou MultiCorridor', () => {
    const dialogues = makePartnerRoomDialogues()

    // Singles -> Corridor
    const singlesSteps = buildBattleTowerOnEnterSteps(
      'MAP_BATTLE_FRONTIER_BATTLE_TOWER_ELEVATOR',
      dialogues,
      makeSession({ mode: 'singles' }),
      'BRENDAN',
    )
    expect(singlesSteps.some((s) => s.type === 'moveNpc')).toBe(true)
    expect(singlesSteps.some((s) => s.type === 'movePlayer')).toBe(true)
    expect(singlesSteps.some((s) => s.type === 'sfx' && s.sound === 'elevator')).toBe(true)
    expect(singlesSteps.some((s) => s.type === 'cameraShake')).toBe(true)
    expect(singlesSteps.some((s) => s.type === 'sfx' && s.sound === 'ding-dong')).toBe(true)
    expect(
      singlesSteps.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_CORRIDOR',
      ),
    ).toBe(true)

    // Multis without partner -> MultiPartnerRoom
    const multisSalon = buildBattleTowerOnEnterSteps(
      'MAP_BATTLE_FRONTIER_BATTLE_TOWER_ELEVATOR',
      dialogues,
      makeSession({ mode: 'multis', chosenPartnerId: null }),
      'BRENDAN',
    )
    expect(
      multisSalon.some(
        (s) =>
          s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_PARTNER_ROOM',
      ),
    ).toBe(true)

    // Multis with chosen partner -> MultiCorridor
    const multisCorridor = buildBattleTowerOnEnterSteps(
      'MAP_BATTLE_FRONTIER_BATTLE_TOWER_ELEVATOR',
      dialogues,
      makeSession({
        mode: 'multis',
        chosenPartnerId: 'Partner1',
        partnerSpriteKey: 'hiker',
        partnerName: 'SAWYER',
        partnerClass: 'HIKER',
      }),
      'BRENDAN',
    )
    expect(
      multisCorridor.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_CORRIDOR',
      ),
    ).toBe(true)
  })

  it('BattleTowerCorridor e MultiCorridor conduzem até as respectivas Battle Rooms', () => {
    const dialogues = makePartnerRoomDialogues()

    const corridor = buildBattleTowerOnEnterSteps(
      'MAP_BATTLE_FRONTIER_BATTLE_TOWER_CORRIDOR',
      dialogues,
      makeSession({ mode: 'singles' }),
      'BRENDAN',
    )
    expect(corridor.some((s) => s.type === 'moveNpc')).toBe(true)
    expect(corridor.some((s) => s.type === 'movePlayer')).toBe(true)
    expect(
      corridor.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_BATTLE_ROOM',
      ),
    ).toBe(true)

    const multiCorridor = buildBattleTowerOnEnterSteps(
      'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_CORRIDOR',
      dialogues,
      makeSession({
        mode: 'multis',
        chosenPartnerId: 'Partner2',
        partnerSpriteKey: 'lass',
        partnerName: 'LACEY',
        partnerClass: 'LASS',
      }),
      'BRENDAN',
    )
    expect(multiCorridor.some((s) => s.type === 'setPlayerVisible' && s.visible === false)).toBe(
      true,
    )
    expect(
      multiCorridor.some(
        (s) => s.type === 'moveNpc' && s.npcId === 'LOCALID_TOWER_MULTI_CORRIDOR_PLAYER',
      ),
    ).toBe(true)
    expect(
      multiCorridor.some(
        (s) => s.type === 'moveNpc' && s.npcId === 'LOCALID_TOWER_MULTI_CORRIDOR_PARTNER',
      ),
    ).toBe(true)
    expect(
      multiCorridor.some(
        (s) =>
          s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_BATTLE_ROOM',
      ),
    ).toBe(true)
  })

  it('MultiPartnerRoom, BattleRoom e MultiBattleRoom executam onEnter com diálogos e opções válidas', () => {
    const dialogues = makePartnerRoomDialogues()

    const salonEnter = buildBattleTowerOnEnterSteps(
      'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_PARTNER_ROOM',
      dialogues,
      makeSession({ mode: 'multis' }),
      'BRENDAN',
    )
    expect(salonEnter.some((s) => s.type === 'movePlayer')).toBe(true)
    expect(salonEnter.some((s) => s.type === 'message')).toBe(true)

    for (const roomId of [
      'MAP_BATTLE_FRONTIER_BATTLE_TOWER_BATTLE_ROOM',
      'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_BATTLE_ROOM',
    ]) {
      const steps = buildBattleTowerOnEnterSteps(
        roomId,
        dialogues,
        makeSession({
          mode: roomId.includes('MULTI') ? 'multis' : 'singles',
          chosenPartnerId: 'Partner1',
          partnerName: 'SAWYER',
          partnerClass: 'HIKER',
          partnerSpriteKey: 'hiker',
        }),
        'BRENDAN',
      )
      const choice = steps.find(
        (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
      )
      expect(choice?.options.map((o) => o.label)).toEqual(['RETURN TO LOBBY', 'LOOK AROUND'])
      expect(
        choice?.options[0].steps.some(
          (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY',
        ),
      ).toBe(true)
    }
  })

  it('resolve todos os 8 parceiros (Partner1..Partner8) e a atendente do MultiPartnerRoom', () => {
    const dialogues = makePartnerRoomDialogues()
    expect(TOWER_PARTNERS).toHaveLength(8)

    for (const partner of TOWER_PARTNERS) {
      const npc = makeLobbyNpc(`partner-${partner.slotIndex}`, partner.scriptId, {
        spriteKey: partner.spriteKey,
      })
      const steps = buildBattleTowerInteractionSteps({ kind: 'npc', npc }, dialogues, 'BRENDAN')
      expect(steps, `missing steps for ${partner.scriptId}`).not.toBeNull()

      const msgSteps = steps!.filter(
        (s): s is Extract<ScriptStep, { type: 'message' }> => s.type === 'message',
      )
      const joined = msgSteps.flatMap((m) => m.pages.flat()).join(' ')
      expect(joined).toContain(partner.name)
      expect(joined).not.toContain('{STR_VAR_')

      const choice = steps!.find(
        (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
      )
      expect(choice?.options.map((o) => o.label)).toEqual(['YES', 'NO'])

      // YES sets chosenPartner in towerSession and warps to BattleTowerElevator
      const yesSteps = choice!.options[0].steps
      expect(
        yesSteps.some(
          (s) =>
            s.type === 'setTowerSession' &&
            s.patch.chosenPartnerId === partner.id &&
            s.patch.partnerSpriteKey === partner.spriteKey &&
            s.patch.partnerName === partner.name,
        ),
      ).toBe(true)
      expect(
        yesSteps.some(
          (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_ELEVATOR',
        ),
      ).toBe(true)
    }

    // Attendant allows quitting back to Lobby
    const attNpc = makeLobbyNpc(
      'LOCALID_TOWER_PARTNER_ROOM_ATTENDANT',
      'BattleFrontier_BattleTowerMultiPartnerRoom_EventScript_Attendant',
    )
    const attSteps = buildBattleTowerInteractionSteps({ kind: 'npc', npc: attNpc }, dialogues, 'BRENDAN')
    const attChoice = attSteps?.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(attChoice?.options.map((o) => o.label)).toEqual(['YES', 'NO'])
    expect(
      attChoice?.options[0].steps.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY',
      ),
    ).toBe(true)

    // Battle Room attendant allows returning to Lobby when looking around
    const roomAtt = makeLobbyNpc('LOCALID_TOWER_BATTLE_ATTENDANT_1', '0x0')
    const roomAttSteps = buildBattleTowerInteractionSteps(
      { kind: 'npc', npc: roomAtt },
      dialogues,
      'BRENDAN',
    )
    const roomChoice = roomAttSteps?.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(
      roomChoice?.options[0].steps.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY',
      ),
    ).toBe(true)
  })
})
