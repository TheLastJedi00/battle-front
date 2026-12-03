import { describe, expect, it } from 'vitest'
import { cardinalDirectionToExit, generatePyramidFloorLayout } from './battlePyramidFloor'
import {
  buildBattlePyramidCoordEventSteps,
  buildBattlePyramidInteractionSteps,
} from './battlePyramidScripts'
import { createNpcRuntimeState } from './npcMovement'
import type { ScriptStep } from './npcScripts'
import type { DialogueDatabase } from './types'

function makePyramidDialogues(): DialogueDatabase {
  return {
    texts: {
      BattleFrontier_BattlePyramidLobby_Text_WelcomeToBattlePyramid: [
        ['Welcome to the BATTLE PYRAMID!'],
      ],
      BattleFrontier_BattlePyramidLobby_Text_EmbarkOnChallenge: [
        ['Will you embark on a Pyramid quest?'],
      ],
      BattleFrontier_BattlePyramidLobby_Text_ExplainBattlePyramid: [
        ['Climb seven dark floors to reach the summit!'],
      ],
      BattleFrontier_BattlePyramidLobby_Text_WhichLevelMode: [['Which level mode?']],
      BattleFrontier_BattlePyramidLobby_Text_ShowYouIntoPyramid: [
        ['I will now guide you into the BATTLE PYRAMID!'],
      ],
      BattleFrontier_BattlePyramidLobby_Text_AwaitFutureChallenge: [
        ['We await your future challenge!'],
      ],
      BattleFrontier_BattlePyramidTop_Text_ExplorationsAreGrandestAdventure: [
        ['Young explorer! Explorations are the grandest adventure!'],
      ],
      BattleFrontier_BattlePyramidTop_Text_ImPyramidKingBrandon: [
        ["I am the PYRAMID KING, BRANDON!"],
      ],
    },
    scripts: {
      BattleFrontier_BattlePyramidLobby_EventScript_Woman: {
        facePlayer: true,
        textLabels: ['BattleFrontier_BattlePyramidLobby_Text_WelcomeToBattlePyramid'],
      },
      BattleFrontier_BattlePyramidLobby_EventScript_FatMan: {
        facePlayer: true,
        textLabels: ['BattleFrontier_BattlePyramidLobby_Text_WelcomeToBattlePyramid'],
      },
    },
  }
}

function makeNpc(id: string, scriptId: string, x = 7, y = 12) {
  return createNpcRuntimeState(
    { id, x, y, elevation: 3, spriteKey: 'hiker', facing: 'down', scriptId },
    () => 0,
  )
}

describe('battlePyramidFloor & battlePyramidScripts', () => {
  it('gera layout de andar determinístico e calcula direção cardeal até a saída', () => {
    const floor = generatePyramidFloorLayout(1)
    expect(floor.floorNumber).toBe(1)
    expect(floor.exitTile).toEqual({ x: 6, y: 1 })
    expect(floor.items.length).toBeGreaterThanOrEqual(2)
    expect(cardinalDirectionToExit({ x: 2, y: 4 }, { x: 6, y: 1 })).toBe('northeast')
    expect(cardinalDirectionToExit({ x: 6, y: 5 }, { x: 6, y: 1 })).toBe('north')
  })

  it('Lobby Attendant, HintGiver, RulesBoard e ShowResults resolvem passos válidos', () => {
    const dialogues = makePyramidDialogues()

    const att = makeNpc(
      'LOCALID_PYRAMID_LOBBY_ATTENDANT',
      'BattleFrontier_BattlePyramidLobby_EventScript_Attendant',
    )
    const steps = buildBattlePyramidInteractionSteps({ kind: 'npc', npc: att }, dialogues, 'BRENDAN')!
    const choice = steps.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(choice?.options.map((o) => o.label)).toEqual(['CHALLENGE', 'INFO', 'CANCEL'])
    const levelChoice = choice!.options[0].steps.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(
      levelChoice!.options[0].steps.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_FLOOR',
      ),
    ).toBe(true)

    const hint = makeNpc(
      'LOCALID_PYRAMID_LOBBY_HINT_GIVER',
      'BattleFrontier_BattlePyramidLobby_EventScript_HintGiver',
      14,
      13,
    )
    const hintSteps = buildBattlePyramidInteractionSteps(
      { kind: 'npc', npc: hint },
      dialogues,
      'BRENDAN',
    )
    expect(hintSteps && hintSteps.length > 0).toBe(true)

    const res = buildBattlePyramidInteractionSteps(
      {
        kind: 'sign',
        sign: {
          id: 'res',
          x: 5,
          y: 12,
          scriptId: 'BattleFrontier_BattlePyramidLobby_EventScript_ShowResults',
        },
      },
      dialogues,
      'BRENDAN',
    )
    expect(res?.some((s) => s.type === 'showResults')).toBe(true)
  })

  it('Floor Guide aumenta lightRadius, Item Ball esconde NPC e Top coord_event dispara Brandon', () => {
    const dialogues = makePyramidDialogues()

    const guide = makeNpc(
      'LOCALID_PYRAMID_FLOOR_GUIDE_1',
      'BattleFrontier_BattlePyramidFloor_EventScript_Guide1',
      2,
      4,
    )
    const guideSteps = buildBattlePyramidInteractionSteps(
      { kind: 'npc', npc: guide },
      dialogues,
      'BRENDAN',
    )!
    expect(guideSteps.some((s) => s.type === 'setPyramidSession')).toBe(true)

    const item = makeNpc(
      'LOCALID_PYRAMID_FLOOR_ITEM_1',
      'BattleFrontier_BattlePyramidFloor_EventScript_Item1',
      2,
      2,
    )
    const itemSteps = buildBattlePyramidInteractionSteps(
      { kind: 'npc', npc: item },
      dialogues,
      'BRENDAN',
    )!
    expect(itemSteps.some((s) => s.type === 'hideNpc' && s.npcId === item.id)).toBe(true)

    const brandonSteps = buildBattlePyramidCoordEventSteps(
      'BattleFrontier_BattlePyramidTop_EventScript_BattleBrandon',
      dialogues,
      'BRENDAN',
    )
    const brandonChoice = brandonSteps.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(brandonChoice?.options.map((o) => o.label)).toEqual(['RETURN TO LOBBY', 'LOOK AROUND'])
    expect(
      brandonChoice?.options[0].steps.some(
        (s) => s.type === 'warp' && s.mapId === 'MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_LOBBY',
      ),
    ).toBe(true)
  })
})
