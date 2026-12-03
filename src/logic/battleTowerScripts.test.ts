import { describe, expect, it } from 'vitest'
import { buildBattleTowerInteractionSteps } from './battleTowerScripts'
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
