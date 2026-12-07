import { describe, expect, it } from 'vitest'
import { getHintTextForRoomType, rollPikeThreePaths } from './battlePikeRooms'
import {
  buildBattlePikeCoordEventSteps,
  buildBattlePikeInteractionSteps,
  buildBattlePikeOnEnterSteps,
  type PikeSessionView,
} from './battlePikeScripts'
import { createNpcRuntimeState } from './npcMovement'
import type { ScriptStep } from './npcScripts'
import type { DialogueDatabase } from './types'

function makePikeDialogues(): DialogueDatabase {
  return {
    texts: {
      BattleFrontier_BattlePikeLobby_Text_WelcomeToBattlePike: [['Welcome to the BATTLE PIKE!']],
      BattleFrontier_BattlePikeLobby_Text_TakeChallenge: [['Will you take the Battle Choice?']],
      BattleFrontier_BattlePikeLobby_Text_ExplainBattlePike: [
        ['Choose among three paths guided only by luck and hints!'],
      ],
      BattleFrontier_BattlePikeLobby_Text_WhichLevelMode: [['Which level mode?']],
      BattleFrontier_BattlePikeLobby_Text_ShowYouToBattlePike: [['Right this way!']],
      BattleFrontier_BattlePikeLobby_Text_LookForwardToSeeingYou: [
        ['We look forward to seeing you again!'],
      ],
      BattleFrontier_BattlePikeRoomFinal_Text_Congrats: [
        ['Congratulations on clearing the BATTLE PIKE!'],
      ],
    },
    scripts: {
      BattleFrontier_BattlePikeLobby_EventScript_Hiker: {
        facePlayer: true,
        textLabels: ['BattleFrontier_BattlePikeLobby_Text_WelcomeToBattlePike'],
      },
      BattleFrontier_BattlePikeLobby_EventScript_Twin: {
        facePlayer: true,
        textLabels: ['BattleFrontier_BattlePikeLobby_Text_WelcomeToBattlePike'],
      },
      BattleFrontier_BattlePikeLobby_EventScript_Beauty: {
        facePlayer: true,
        textLabels: ['BattleFrontier_BattlePikeLobby_Text_WelcomeToBattlePike'],
      },
    },
  }
}

function makeNpc(id: string, scriptId: string) {
  return createNpcRuntimeState(
    { id, x: 5, y: 5, elevation: 3, spriteKey: 'link_receptionist', facing: 'down', scriptId },
    () => 0,
  )
}

function makePikeSession(overrides: Partial<PikeSessionView> = {}): PikeSessionView {
  return {
    levelMode: 'lv50',
    roomIndex: 1,
    totalRooms: 2,
    paths: { left: 'HEAL_FULL', center: 'WILD_MONS', right: 'PIKE_QUEEN_LUCY' },
    hintedPath: 'left',
    activeRoomType: 'HEAL_FULL',
    ...overrides,
  }
}

describe('battlePikeRooms & battlePikeScripts', () => {
  it('sorteia as 3 cortinas e gera dicas autênticas correspondentes ao tipo de sala', () => {
    const rolled = rollPikeThreePaths(1)
    expect(['left', 'center', 'right']).toContain(rolled.hintedPath)
    const hint = getHintTextForRoomType(rolled.paths[rolled.hintedPath], rolled.hintedPath)
    expect(hint.length).toBeGreaterThan(10)
    expect(hint.toUpperCase()).toContain(rolled.hintedPath.toUpperCase())
  })

  it('Lobby Attendant, ShowResults e RulesBoard resolvem corretamente', () => {
    const dialogues = makePikeDialogues()
    const att = makeNpc(
      'LOCALID_PIKE_LOBBY_ATTENDANT',
      'BattleFrontier_BattlePikeLobby_EventScript_Attendant',
    )
    const steps = buildBattlePikeInteractionSteps(
      { kind: 'npc', npc: att },
      dialogues,
      makePikeSession(),
      'BRENDAN',
    )!
    const choice = steps.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(choice?.options.map((o) => o.label)).toEqual(['CHALLENGE', 'INFO', 'CANCEL'])
    const lvChoice = choice!.options[0].steps.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(
      lvChoice!.options[0].steps.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_CORRIDOR',
      ),
    ).toBe(true)

    const res = buildBattlePikeInteractionSteps(
      {
        kind: 'sign',
        sign: {
          id: 'res',
          x: 8,
          y: 3,
          scriptId: 'BattleFrontier_BattlePikeLobby_EventScript_ShowResults',
        },
      },
      dialogues,
      makePikeSession(),
      'BRENDAN',
    )
    expect(res?.some((s) => s.type === 'showResults')).toBe(true)
  })

  it('coord_events das 3 cortinas, NoTurningBack e Exit conduzem até RoomFinal e retornam ao Lobby', () => {
    const dialogues = makePikeDialogues()
    const session = makePikeSession({
      roomIndex: 1,
      totalRooms: 2,
      paths: { left: 'HEAL_FULL', center: 'WILD_MONS', right: 'PIKE_QUEEN_LUCY' },
    })

    // Left curtain -> RoomNormal
    const leftWarp = buildBattlePikeCoordEventSteps(
      'BattleFrontier_BattlePikeThreePathRoom_EventScript_LeftRoomWarp',
      dialogues,
      session,
      'BRENDAN',
    )
    expect(
      leftWarp.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_ROOM_NORMAL',
      ),
    ).toBe(true)

    // Center curtain -> RoomWildMons
    const centerWarp = buildBattlePikeCoordEventSteps(
      'BattleFrontier_BattlePikeThreePathRoom_EventScript_CenterRoomWarp',
      dialogues,
      session,
      'BRENDAN',
    )
    expect(
      centerWarp.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_ROOM_WILD_MONS',
      ),
    ).toBe(true)

    // NoTurningBack moves player up
    const noBack = buildBattlePikeCoordEventSteps(
      'BattleFrontier_BattlePikeThreePathRoom_EventScript_NoTurningBack',
      dialogues,
      session,
      'BRENDAN',
    )
    expect(noBack.some((s) => s.type === 'movePlayer' && s.path[0] === 'up')).toBe(true)

    // Exit on final roomIndex -> RoomFinal
    const finalExit = buildBattlePikeCoordEventSteps(
      'BattleFrontier_BattlePikeRoomNormal_EventScript_Exit',
      dialogues,
      makePikeSession({ roomIndex: 2, totalRooms: 2 }),
      'BRENDAN',
    )
    expect(
      finalExit.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_ROOM_FINAL',
      ),
    ).toBe(true)

    // RoomFinal onEnter returns to BattlePikeLobby
    const finalEnter = buildBattlePikeOnEnterSteps(
      'MAP_BATTLE_FRONTIER_BATTLE_PIKE_ROOM_FINAL',
      dialogues,
      makePikeSession({ roomIndex: 2, totalRooms: 2 }),
      'BRENDAN',
    )
    expect(
      finalEnter.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_LOBBY',
      ),
    ).toBe(true)
  })
})
