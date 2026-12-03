import { describe, expect, it } from 'vitest'
import { createNpcRuntimeState } from './npcMovement'
import {
  buildInteractionSteps,
  findInteractionTarget,
  formatDialoguePages,
  oppositeDirection,
  type ScriptStep,
} from './npcScripts'
import type { DialogueDatabase, MapData, NpcPlacement } from './types'

function makeDialogues(): DialogueDatabase {
  return {
    texts: {
      BattleFrontier_OutsideWest_Text_BestOutOfAllMyFriends: [['I am the best!']],
      BattleFrontier_OutsideEast_Text_BelieveInYouBuddy: [['ZIGG!']],
      BattleFrontier_OutsideWest_Text_BattleDomeSign: [['This is the BATTLE DOME!']],
      BattleFrontier_OutsideWest_Text_SureWeCanChallengeWithNoMons: [['Hey, bro…']],
      BattleFrontier_OutsideWest_Text_BigGuySaidIllLendYouMons: [["I'll lend you POKéMON!"]],
      BattleFrontier_OutsideWest_Text_ScaredOfPikeBecauseSeviper: [['…Shudder…']],
      BattleFrontier_OutsideWest_Text_LetsPlayRockPaperScissors: [['Rock, paper, scissors!']],
      BattleFrontier_OutsideWest_Text_WonIllTakePikeChallenge: [['Yay! I won!']],
      BattleFrontier_OutsideWest_Text_LostIllPutOffPikeChallenge: [['Oh, no… I lost.']],
      BattleFrontier_OutsideWest_Text_GotSeasickOnWayHere: [['Urrrrp…']],
      BattleFrontier_OutsideWest_Text_WhosRaisingThoseRentalMons: [['Rental POKéMON?']],
      BattleFrontier_OutsideWest_Text_FansOverThereUsedToBeTrainers: [['Fans over there…']],
      BattleFrontier_OutsideEast_Text_ZigzagoonLooksVacant: [['ZIGZAGOON looks vacant…']],
      BattleFrontier_OutsideWest_Text_MayISeeYourTicket: [['May I see your TICKET?']],
      BattleFrontier_OutsideWest_Text_WhereWouldYouLikeToGo: [
        ['{PLAYER} flashed the TICKET.'],
        ['Where would you like to go?'],
      ],
      BattleFrontier_OutsideWest_Text_SlateportItIs: [['SLATEPORT CITY it is, then!']],
      BattleFrontier_OutsideWest_Text_LilycoveItIs: [['LILYCOVE CITY it is, then!']],
      BattleFrontier_OutsideWest_Text_ThenWhereWouldYouLikeToGo: [['Then, where would you like to go?']],
      BattleFrontier_OutsideWest_Text_SailWithUsAnotherTime: [['Please sail with us another time!']],
      BattleFrontier_OutsideWest_Text_PleaseBoardFerry: [['Please board the ferry!']],
      BattleFrontier_OutsideEast_Text_OddTreeHereSeemsToWiggle: [['An odd tree seems to wiggle.']],
      BattleFrontier_OutsideEast_Text_OnceAnOddTreePastHere: [['There once was an odd tree past here.']],
      gText_Sudowoodo_Attacked: [
        ["The weird tree doesn't like the", 'WAILMER PAIL!'],
        ['The weird tree attacked!'],
      ],
    },
    scripts: {
      BattleFrontier_OutsideWest_EventScript_Boy1: {
        facePlayer: true,
        textLabels: ['BattleFrontier_OutsideWest_Text_BestOutOfAllMyFriends'],
      },
      BattleFrontier_OutsideEast_EventScript_Cook: {
        facePlayer: false,
        textLabels: ['BattleFrontier_OutsideEast_Text_BelieveInYouBuddy'],
      },
      BattleFrontier_OutsideWest_EventScript_BattleDomeSign: {
        facePlayer: false,
        textLabels: ['BattleFrontier_OutsideWest_Text_BattleDomeSign'],
      },
    },
  }
}

function makeNpc(overrides: Partial<NpcPlacement>) {
  return createNpcRuntimeState(
    {
      id: 'npc-1',
      x: 5,
      y: 5,
      elevation: 3,
      spriteKey: 'boy_2',
      facing: 'down',
      scriptId: 'BattleFrontier_OutsideWest_EventScript_Boy1',
      ...overrides,
    },
    () => 0,
  )
}

function makeMap(): MapData {
  return {
    width: 20,
    height: 20,
    ground: Array(400).fill(1),
    blocked: Array(400).fill(false),
    objects: [],
    signs: [
      {
        id: 'west-sign-0',
        x: 8,
        y: 5,
        scriptId: 'BattleFrontier_OutsideWest_EventScript_BattleDomeSign',
      },
    ],
    dialogues: makeDialogues(),
    spawn: { x: 0, y: 0 },
  }
}

describe('npcScripts', () => {
  it('oppositeDirection e formatDialoguePages substituem {PLAYER} corretamente', () => {
    expect(oppositeDirection('up')).toBe('down')
    expect(oppositeDirection('left')).toBe('right')
    expect(formatDialoguePages([['{PLAYER} flashed the TICKET.']], 'MAY')).toEqual([
      ['MAY flashed the TICKET.'],
    ])
  })

  it('findInteractionTarget encontra NPC interagível, placa bg_event e ignora 0x0 / ocultos', () => {
    const map = makeMap()
    const boy = makeNpc({ id: 'boy', x: 5, y: 5 })
    const ship = makeNpc({ id: 'LOCALID_FRONTIER_SS_TIDAL', x: 6, y: 5, scriptId: '0x0' })
    const hidden = makeNpc({ id: 'hidden-npc', x: 7, y: 5 })
    hidden.hidden = true

    const npcs = [boy, ship, hidden]

    // Facing boy at (5,5) from (5,6) looking up
    expect(findInteractionTarget(map, { x: 5, y: 6 }, 'up', npcs)).toEqual({
      kind: 'npc',
      npc: boy,
    })

    // Facing SS Tidal (0x0) -> null
    expect(findInteractionTarget(map, { x: 6, y: 6 }, 'up', npcs)).toBeNull()

    // Facing hidden NPC -> null
    expect(findInteractionTarget(map, { x: 7, y: 6 }, 'up', npcs)).toBeNull()

    // Facing sign at (8,5) from (8,6) looking up
    expect(findInteractionTarget(map, { x: 8, y: 6 }, 'up', npcs)).toEqual({
      kind: 'sign',
      sign: map.signs![0],
    })

    // MB_COUNTER (0x80) at (5,6) lets player at (5,7) facing up talk to NPC behind counter at (5,5)
    map.behaviors = Array(400).fill(0)
    map.behaviors[6 * map.width + 5] = 0x80
    expect(findInteractionTarget(map, { x: 5, y: 7 }, 'up', npcs)).toEqual({
      kind: 'npc',
      npc: boy,
    })
    // Empty tile behind MB_COUNTER returns null
    map.behaviors[6 * map.width + 10] = 0x80
    expect(findInteractionTarget(map, { x: 10, y: 7 }, 'up', npcs)).toBeNull()
  })

  it('gera passos fiéis para NPC padrão (MSGBOX_NPC), casal sem faceplayer (MSGBOX_DEFAULT) e placa (MSGBOX_SIGN)', () => {
    const dialogues = makeDialogues()
    const boy = makeNpc({ id: 'boy', scriptId: 'BattleFrontier_OutsideWest_EventScript_Boy1' })
    const boySteps = buildInteractionSteps({ kind: 'npc', npc: boy }, dialogues, {}, 'BRENDAN')
    expect(boySteps.map((s) => s.type)).toEqual(['lockNpcs', 'facePlayer', 'message'])

    const cook = makeNpc({ id: 'cook', scriptId: 'BattleFrontier_OutsideEast_EventScript_Cook' })
    const cookSteps = buildInteractionSteps({ kind: 'npc', npc: cook }, dialogues, {}, 'BRENDAN')
    expect(cookSteps.map((s) => s.type)).toEqual(['lockNpcs', 'message'])

    const signSteps = buildInteractionSteps(
      { kind: 'sign', sign: makeMap().signs![0] },
      dialogues,
      {},
      'BRENDAN',
    )
    expect(signSteps).toEqual([{ type: 'message', pages: [['This is the BATTLE DOME!']] }])
  })

  it('gera coreografia em dupla para Maniac 1 & Maniac 2', () => {
    const dialogues = makeDialogues()
    const m1 = makeNpc({
      id: 'LOCALID_FRONTIER_MANIAC_1',
      scriptId: 'BattleFrontier_OutsideWest_EventScript_Maniac1',
    })
    const steps = buildInteractionSteps({ kind: 'npc', npc: m1 }, dialogues, {}, 'BRENDAN')

    expect(steps[0]).toEqual({
      type: 'lockNpcs',
      npcIds: ['LOCALID_FRONTIER_MANIAC_1', 'LOCALID_FRONTIER_MANIAC_2'],
    })
    expect(steps.some((s) => s.type === 'face' && s.npcId === 'LOCALID_FRONTIER_MANIAC_1' && s.dir === 'right')).toBe(
      true,
    )
    expect(steps.some((s) => s.type === 'face' && s.npcId === 'LOCALID_FRONTIER_MANIAC_2' && s.dir === 'left')).toBe(
      true,
    )
    const messages = steps.filter((s): s is Extract<ScriptStep, { type: 'message' }> => s.type === 'message')
    expect(messages).toHaveLength(2)
    expect(messages[0].pages[0][0]).toContain('Hey, bro')
    expect(messages[1].pages[0][0]).toContain('lend you')
  })

  it('gera scripts especiais de Girl (shudder), Woman 2 (50/50), Fisherman 2, Camper, Man 4 e Zigzagoon', () => {
    const dialogues = makeDialogues()

    // Girl shudder
    const girl = makeNpc({
      id: 'LOCALID_FRONTIER_GIRL',
      scriptId: 'BattleFrontier_OutsideWest_EventScript_Girl',
    })
    const girlSteps = buildInteractionSteps({ kind: 'npc', npc: girl }, dialogues, {}, 'BRENDAN')
    expect(girlSteps.some((s) => s.type === 'animate' && s.anim.kind === 'walk-in-place-fast')).toBe(true)

    // Woman 2 rock-paper-scissors (win vs lose)
    const woman2 = makeNpc({ id: 'w2', scriptId: 'BattleFrontier_OutsideWest_EventScript_Woman2' })
    const winSteps = buildInteractionSteps({ kind: 'npc', npc: woman2 }, dialogues, {}, 'BRENDAN', () => 0.9)
    const loseSteps = buildInteractionSteps({ kind: 'npc', npc: woman2 }, dialogues, {}, 'BRENDAN', () => 0.1)
    const winTexts = winSteps
      .filter((s): s is Extract<ScriptStep, { type: 'message' }> => s.type === 'message')
      .map((m) => m.pages.flat().join(' '))
    const loseTexts = loseSteps
      .filter((s): s is Extract<ScriptStep, { type: 'message' }> => s.type === 'message')
      .map((m) => m.pages.flat().join(' '))
    expect(winTexts.join(' ')).toContain('Yay! I won!')
    expect(loseTexts.join(' ')).toContain('Oh, no')

    // Fisherman 2 faces away
    const fish2 = makeNpc({
      id: 'LOCALID_FRONTIER_FISHERMAN_2',
      scriptId: 'BattleFrontier_OutsideWest_EventScript_Fisherman2',
    })
    const fishSteps = buildInteractionSteps({ kind: 'npc', npc: fish2 }, dialogues, {}, 'BRENDAN')
    expect(fishSteps.some((s) => s.type === 'faceAwayPlayer')).toBe(true)

    // Camper faces up toward Battle Factory
    const camper = makeNpc({
      id: 'LOCALID_FRONTIER_CAMPER',
      scriptId: 'BattleFrontier_OutsideWest_EventScript_Camper',
    })
    const camperSteps = buildInteractionSteps({ kind: 'npc', npc: camper }, dialogues, {}, 'BRENDAN')
    expect(camperSteps.some((s) => s.type === 'face' && s.dir === 'up')).toBe(true)

    // Man 4 returns to original direction
    const man4 = makeNpc({
      id: 'LOCALID_FRONTIER_MAN_4',
      scriptId: 'BattleFrontier_OutsideWest_EventScript_Man4',
    })
    const man4Steps = buildInteractionSteps({ kind: 'npc', npc: man4 }, dialogues, {}, 'BRENDAN')
    expect(man4Steps[man4Steps.length - 1]).toEqual({
      type: 'faceOriginal',
      npcId: 'LOCALID_FRONTIER_MAN_4',
    })

    // Zigzagoon plays cry sfx
    const zig = makeNpc({ id: 'zig', scriptId: 'BattleFrontier_OutsideEast_EventScript_Zigzagoon' })
    const zigSteps = buildInteractionSteps({ kind: 'npc', npc: zig }, dialogues, {}, 'BRENDAN')
    expect(zigSteps.some((s) => s.type === 'sfx' && s.sound === 'zigzagoon-cry')).toBe(true)
  })

  it('gera menu da Ferry Attendant e evento completo do Sudowoodo + Old Woman reativa à flag', () => {
    const dialogues = makeDialogues()

    // Ferry Attendant
    const ferry = makeNpc({
      id: 'LOCALID_FRONTIER_FERRY_ATTENDANT',
      scriptId: 'BattleFrontier_OutsideWest_EventScript_FerryAttendant',
    })
    const ferrySteps = buildInteractionSteps({ kind: 'npc', npc: ferry }, dialogues, {}, 'BRENDAN')
    const ferryChoice = ferrySteps.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(ferryChoice).toBeDefined()
    expect(ferryChoice!.options.map((o) => o.label)).toEqual([
      'SLATEPORT CITY',
      'LILYCOVE CITY',
      'CANCEL',
    ])

    // Sudowoodo shake + Wailmer Pail choice -> Yes sets flag and hides Sudowoodo
    const sudo = makeNpc({
      id: 'LOCALID_FRONTIER_SUDOWOODO',
      scriptId: 'BattleFrontier_OutsideEast_EventScript_Sudowoodo',
    })
    const sudoSteps = buildInteractionSteps({ kind: 'npc', npc: sudo }, dialogues, {}, 'BRENDAN')
    expect(sudoSteps.some((s) => s.type === 'sfx' && s.sound === 'sudowoodo-shake')).toBe(true)
    expect(sudoSteps.some((s) => s.type === 'animate' && s.anim.kind === 'sudowoodo-shake')).toBe(true)
    const pailChoice = sudoSteps.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(pailChoice?.options.map((o) => o.label)).toEqual(['Yes', 'No'])
    const yesSteps = pailChoice!.options[0].steps
    expect(yesSteps.some((s) => s.type === 'animate' && s.anim.kind === 'water-splash')).toBe(true)
    expect(yesSteps.some((s) => s.type === 'sfx' && s.sound === 'sudowoodo-cry')).toBe(true)
    expect(
      yesSteps.some((s) => s.type === 'setFlag' && s.flag === 'FLAG_DEFEATED_SUDOWOODO' && s.value),
    ).toBe(true)
    expect(
      yesSteps.some((s) => s.type === 'hideNpc' && s.npcId === 'LOCALID_FRONTIER_SUDOWOODO'),
    ).toBe(true)

    // Old Woman before and after FLAG_DEFEATED_SUDOWOODO
    const oldWoman = makeNpc({
      id: 'old-woman',
      scriptId: 'BattleFrontier_OutsideEast_EventScript_OldWoman',
    })
    const beforeMsg = buildInteractionSteps({ kind: 'npc', npc: oldWoman }, dialogues, {}, 'BRENDAN').find(
      (s): s is Extract<ScriptStep, { type: 'message' }> => s.type === 'message',
    )
    const afterMsg = buildInteractionSteps(
      { kind: 'npc', npc: oldWoman },
      dialogues,
      { FLAG_DEFEATED_SUDOWOODO: true },
      'BRENDAN',
    ).find((s): s is Extract<ScriptStep, { type: 'message' }> => s.type === 'message')
    expect(beforeMsg?.pages.flat().join(' ')).toContain('seems to wiggle')
    expect(afterMsg?.pages.flat().join(' ')).toContain('once was an odd tree')
  })
})
