import { describe, expect, it } from 'vitest'
import {
  buildBattleArenaInteractionSteps,
  buildBattleArenaOnEnterSteps,
} from './battleArenaScripts'
import { createNpcRuntimeState } from './npcMovement'
import type { ScriptStep } from './npcScripts'
import type { DialogueDatabase } from './types'

function makeArenaDialogues(): DialogueDatabase {
  return {
    texts: {
      BattleFrontier_BattleArenaLobby_Text_WelcomeToBattleArena: [['Welcome to the BATTLE ARENA!']],
      BattleFrontier_BattleArenaLobby_Text_WishToTakeChallenge: [['Take the Set KO Tourney?']],
      BattleFrontier_BattleArenaLobby_Text_ExplainBattleArena: [
        ['Three turns per match judged by Mind, Skill, and Body!'],
      ],
      BattleFrontier_BattleArenaLobby_Text_WhichLevelMode: [['Which level mode?']],
      BattleFrontier_BattleArenaLobby_Text_GuideYouToBattleArena: [['Right this way to the dojo!']],
      BattleFrontier_BattleArenaLobby_Text_AwaitAnotherChallenge: [['We await another challenge!']],
    },
    scripts: {},
  }
}

function makeNpc(id: string, scriptId: string) {
  return createNpcRuntimeState(
    { id, x: 7, y: 7, elevation: 3, spriteKey: 'black_belt', facing: 'down', scriptId },
    () => 0,
  )
}

describe('battleArenaScripts', () => {
  it('resolve Attendant, ShowResults e RulesBoard (Mind/Skill/Body) no Lobby', () => {
    const dialogues = makeArenaDialogues()
    const att = makeNpc(
      'LOCALID_ARENA_ATTENDANT',
      'BattleFrontier_BattleArenaLobby_EventScript_Attendant',
    )
    const steps = buildBattleArenaInteractionSteps({ kind: 'npc', npc: att }, dialogues, 'BRENDAN')!
    const choice = steps.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(choice?.options.map((o) => o.label)).toEqual(['CHALLENGE', 'INFO', 'CANCEL'])
    const lvChoice = choice!.options[0].steps.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(
      lvChoice!.options[0].steps.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_ARENA_CORRIDOR',
      ),
    ).toBe(true)

    const rules = buildBattleArenaInteractionSteps(
      {
        kind: 'sign',
        sign: {
          id: 'rules',
          x: 1,
          y: 7,
          scriptId: 'BattleFrontier_BattleArenaLobby_EventScript_RulesBoard',
        },
      },
      dialogues,
      'BRENDAN',
    )
    const rChoice = rules?.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(rChoice?.options.map((o) => o.label)).toContain('MIND / SKILL / BODY')
  })

  it('Corridor e BattleRoom executam entrada bilateral com Greta e retorno ao Lobby', () => {
    const dialogues = makeArenaDialogues()
    const corridor = buildBattleArenaOnEnterSteps(
      'MAP_BATTLE_FRONTIER_BATTLE_ARENA_CORRIDOR',
      dialogues,
      'BRENDAN',
    )
    expect(
      corridor.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_ARENA_BATTLE_ROOM',
      ),
    ).toBe(true)

    const room = buildBattleArenaOnEnterSteps(
      'MAP_BATTLE_FRONTIER_BATTLE_ARENA_BATTLE_ROOM',
      dialogues,
      'BRENDAN',
    )
    expect(room.some((s) => s.type === 'sfx' && s.sound === 'ding-dong')).toBe(true)
    const choice = room.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(choice?.options.map((o) => o.label)).toEqual(['RETURN TO LOBBY', 'LOOK AROUND'])
    expect(
      choice?.options[0].steps.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_ARENA_LOBBY',
      ),
    ).toBe(true)
  })
})
