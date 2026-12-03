import { describe, expect, it } from 'vitest'
import {
  buildBattleDomeInteractionSteps,
  buildBattleDomeOnEnterSteps,
  generateDomeBracket,
  type DomeSessionView,
} from './battleDomeScripts'
import { createNpcRuntimeState } from './npcMovement'
import type { ScriptStep } from './npcScripts'
import type { DialogueDatabase } from './types'

function makeDomeDialogues(): DialogueDatabase {
  return {
    texts: {
      BattleFrontier_BattleDomeLobby_Text_WelcomeSingleBattle: [['Welcome to the BATTLE DOME!']],
      BattleFrontier_BattleDomeLobby_Text_TakeSinglesChallenge: [['Take a SINGLE BATTLE tourney?']],
      BattleFrontier_BattleDomeLobby_Text_ExplainSinglesChallenge: [['Singles tourney rules.']],
      BattleFrontier_BattleDomeLobby_Text_WelcomeDoubleBattle: [['Welcome to DOUBLE TOURNEY!']],
      BattleFrontier_BattleDomeLobby_Text_TakeDoublesChallenge: [['Take a DOUBLE BATTLE tourney?']],
      BattleFrontier_BattleDomeLobby_Text_ExplainDoublesChallenge: [['Doubles tourney rules.']],
      BattleFrontier_BattleDomeLobby_Text_WhichLevelMode: [['Which level mode?']],
      BattleFrontier_BattleDomeLobby_Text_ShowYouToBattleDome: [['Right this way to the BATTLE DOME!']],
      BattleFrontier_BattleDomeLobby_Text_HopeToSeeYouAgain: [['We hope to see you again!']],
      BattleFrontier_BattleDomePreBattleRoom_Text_ReadyForRound1: [['Are you ready for ROUND 1?']],
      BattleFrontier_BattleDomePreBattleRoom_Text_RightThisWay: [['Right this way to the arena!']],
      BattleFrontier_BattleDomeBattleRoom_Text_PlayerHasEnteredDome: [
        ['{PLAYER} has entered the BATTLE DOME!'],
      ],
      BattleFrontier_BattleDomeBattleRoom_Text_PlayerVersusTrainer: [
        ['It is {PLAYER} versus {STR_VAR_1}!'],
      ],
    },
    scripts: {
      BattleFrontier_BattleDomeLobby_EventScript_Man: {
        facePlayer: true,
        textLabels: ['BattleFrontier_BattleDomeLobby_Text_WelcomeSingleBattle'],
      },
      BattleFrontier_BattleDomeLobby_EventScript_Lass: {
        facePlayer: true,
        textLabels: ['BattleFrontier_BattleDomeLobby_Text_WelcomeSingleBattle'],
      },
      BattleFrontier_BattleDomeLobby_EventScript_FatMan: {
        facePlayer: true,
        textLabels: ['BattleFrontier_BattleDomeLobby_Text_WelcomeSingleBattle'],
      },
      BattleFrontier_BattleDomeLobby_EventScript_Maniac: {
        facePlayer: true,
        textLabels: ['BattleFrontier_BattleDomeLobby_Text_WelcomeSingleBattle'],
      },
    },
  }
}

function makeNpc(id: string, scriptId: string) {
  return createNpcRuntimeState(
    { id, x: 5, y: 10, elevation: 3, spriteKey: 'teala', facing: 'down', scriptId },
    () => 0,
  )
}

function makeDomeSession(overrides: Partial<DomeSessionView> = {}): DomeSessionView {
  return {
    mode: 'singles',
    levelMode: 'lv50',
    round: 1,
    ...overrides,
  }
}

describe('battleDomeScripts', () => {
  it('gera chave determinística de 16 treinadores incluindo jogador e Dome Ace TUCKER', () => {
    const bracket = generateDomeBracket('BRENDAN', 'singles', 'lv50')
    expect(bracket.entrants).toHaveLength(16)
    expect(bracket.entrants[0].name).toBe('BRENDAN')
    expect(bracket.entrants.some((e) => e.name === 'TUCKER')).toBe(true)
    expect(bracket.title).toContain('SINGLES')
  })

  it('Singles / Doubles attendants do Lobby oferecem CHALLENGE / INFO / CANCEL e guiam para BattleDomeCorridor', () => {
    const dialogues = makeDomeDialogues()
    const singles = makeNpc(
      'LOCALID_DOME_ATTENDANT_SINGLES',
      'BattleFrontier_BattleDomeLobby_EventScript_SinglesAttendant',
    )
    const steps = buildBattleDomeInteractionSteps({ kind: 'npc', npc: singles }, dialogues, 'BRENDAN')
    expect(steps).not.toBeNull()

    const choice = steps!.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(choice?.options.map((o) => o.label)).toEqual(['CHALLENGE', 'INFO', 'CANCEL'])
    expect(choice?.options[1].reopenParentChoice).toBe(true)

    const levelChoice = choice!.options[0].steps.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(levelChoice?.options.map((o) => o.label)).toEqual(['LV. 50', 'OPEN LEVEL', 'CANCEL'])
    expect(
      levelChoice!.options[0].steps.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_DOME_CORRIDOR',
      ),
    ).toBe(true)
  })

  it('resolve os 4 sinais do Lobby (ShowSinglesResults, ShowDoublesResults, ShowPrevTourneyTree e RulesBoard)', () => {
    const dialogues = makeDomeDialogues()

    const treeSteps = buildBattleDomeInteractionSteps(
      {
        kind: 'sign',
        sign: {
          id: 'tree',
          x: 7,
          y: 10,
          scriptId: 'BattleFrontier_BattleDomeLobby_EventScript_ShowPrevTourneyTree',
        },
      },
      dialogues,
      'BRENDAN',
    )
    expect(treeSteps?.some((s) => s.type === 'showTourneyTree')).toBe(true)

    for (const scriptId of [
      'BattleFrontier_BattleDomeLobby_EventScript_ShowSinglesResults',
      'BattleFrontier_BattleDomeLobby_EventScript_ShowDoublesResults',
    ]) {
      const steps = buildBattleDomeInteractionSteps(
        { kind: 'sign', sign: { id: 'res', x: 4, y: 10, scriptId } },
        dialogues,
        'BRENDAN',
      )
      expect(steps?.some((s) => s.type === 'showResults')).toBe(true)
    }

    const rulesSteps = buildBattleDomeInteractionSteps(
      {
        kind: 'sign',
        sign: {
          id: 'rules',
          x: 15,
          y: 10,
          scriptId: 'BattleFrontier_BattleDomeLobby_EventScript_RulesBoard',
        },
      },
      dialogues,
      'BRENDAN',
    )
    const rulesChoice = rulesSteps?.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(rulesChoice?.options.length).toBeGreaterThanOrEqual(4)
  })

  it('executa cutscenes onEnter para Corridor, PreBattleRoom e BattleRoom com aplausos e retorno ao Lobby', () => {
    const dialogues = makeDomeDialogues()
    const session = makeDomeSession()

    const corridor = buildBattleDomeOnEnterSteps(
      'MAP_BATTLE_FRONTIER_BATTLE_DOME_CORRIDOR',
      dialogues,
      session,
      'BRENDAN',
    )
    expect(corridor.some((s) => s.type === 'moveNpc')).toBe(true)
    expect(corridor.some((s) => s.type === 'movePlayer')).toBe(true)
    expect(
      corridor.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_DOME_PRE_BATTLE_ROOM',
      ),
    ).toBe(true)

    const preBattle = buildBattleDomeOnEnterSteps(
      'MAP_BATTLE_FRONTIER_BATTLE_DOME_PRE_BATTLE_ROOM',
      dialogues,
      session,
      'BRENDAN',
    )
    const preChoice = preBattle.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(preChoice?.options.map((o) => o.label)).toEqual([
      'ENTER ARENA',
      'VIEW TOURNEY TREE',
      'RETURN TO LOBBY',
    ])
    expect(
      preChoice?.options[0].steps.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_DOME_BATTLE_ROOM',
      ),
    ).toBe(true)

    const battleRoom = buildBattleDomeOnEnterSteps(
      'MAP_BATTLE_FRONTIER_BATTLE_DOME_BATTLE_ROOM',
      dialogues,
      session,
      'BRENDAN',
    )
    expect(battleRoom.some((s) => s.type === 'sfx' && s.sound === 'applause')).toBe(true)
    const roomChoice = battleRoom.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(roomChoice?.options.map((o) => o.label)).toEqual(['RETURN TO LOBBY', 'LOOK AROUND'])
    expect(
      roomChoice?.options[0].steps.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_DOME_LOBBY',
      ),
    ).toBe(true)
  })
})
