import {
  getHintTextForRoomType,
  rollPikeThreePaths,
  type PikePathChoice,
  type PikeRoomEventType,
} from './battlePikeRooms'
import { formatDialoguePages, type InteractionTarget, type ScriptStep } from './npcScripts'
import type { DialogueDatabase } from './types'

export type PikeSessionView = {
  levelMode: 'lv50' | 'open'
  roomIndex: number
  totalRooms: number
  paths: Record<PikePathChoice, PikeRoomEventType>
  hintedPath: PikePathChoice
  activeRoomType: PikeRoomEventType
}

function getText(
  dialogues: DialogueDatabase,
  label: string,
  playerName: string,
  fallback: string[][],
): string[][] {
  const raw = dialogues.texts[label]
  return formatDialoguePages(raw && raw.length > 0 ? raw : fallback, playerName)
}

export function buildBattlePikeInteractionSteps(
  target: InteractionTarget,
  dialogues: DialogueDatabase,
  session: PikeSessionView,
  playerName: string,
): ScriptStep[] | null {
  if (target.kind === 'sign') {
    const scriptId = target.sign.scriptId
    if (scriptId === 'BattleFrontier_BattlePikeLobby_EventScript_ShowResults') {
      return [
        {
          type: 'showResults',
          card: {
            title: 'BATTLE PIKE — CHOICE RECORDS',
            modeLabel: 'BATTLE CHOICE LABYRINTH',
            lines: [
              'LV. 50 ROOMS CLEARED:   0 (STREAK: 0)',
              'OPEN LV ROOMS CLEARED:  0 (STREAK: 0)',
              'Trust your luck and listen carefully to the curtain hints.',
            ],
          },
        },
      ]
    }
    if (scriptId === 'BattleFrontier_BattlePikeLobby_EventScript_RulesBoard') {
      return [
        {
          type: 'message',
          pages: formatDialoguePages([['The BATTLE PIKE rules are listed.']], playerName),
        },
        {
          type: 'choice',
          promptPages: formatDialoguePages([['Which heading do you want to read?']], playerName),
          cancelIndex: 3,
          options: [
            {
              label: 'THREE PATHS',
              reopenParentChoice: true,
              steps: [
                {
                  type: 'message',
                  pages: formatDialoguePages(
                    [['Choose one of three curtains in each hall: Left, Center, or Right!']],
                    playerName,
                  ),
                },
              ],
            },
            {
              label: 'HINTS',
              reopenParentChoice: true,
              steps: [
                {
                  type: 'message',
                  pages: formatDialoguePages(
                    [['Speak to the attendant in the Three-Path Room for a hint about one curtain.']],
                    playerName,
                  ),
                },
              ],
            },
            {
              label: 'NO TURNING BACK',
              reopenParentChoice: true,
              steps: [
                {
                  type: 'message',
                  pages: formatDialoguePages(
                    [['Once you enter a curtain, you may only press forward until the final hall!']],
                    playerName,
                  ),
                },
              ],
            },
            { label: 'EXIT', steps: [] },
          ],
        },
      ]
    }
    return null
  }

  const { npc } = target
  const scriptId = npc.scriptId

  if (scriptId === 'BattleFrontier_BattlePikeLobby_EventScript_Attendant') {
    const farewell = getText(
      dialogues,
      'BattleFrontier_BattlePikeLobby_Text_LookForwardToSeeingYou',
      playerName,
      [['We look forward to seeing you again!']],
    )
    const startPike = (levelMode: 'lv50' | 'open'): ScriptStep[] => {
      const rolled = rollPikeThreePaths(1)
      return [
        {
          type: 'setPikeSession',
          patch: {
            levelMode,
            roomIndex: 1,
            totalRooms: 2,
            paths: rolled.paths,
            hintedPath: rolled.hintedPath,
            activeRoomType: rolled.paths.left,
          },
        },
        {
          type: 'message',
          pages: getText(
            dialogues,
            'BattleFrontier_BattlePikeLobby_Text_ShowYouToBattlePike',
            playerName,
            [['Right this way to the BATTLE PIKE!']],
          ),
        },
        { type: 'sfx', sound: 'sliding-door' },
        {
          type: 'warp',
          mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_CORRIDOR',
          x: 6,
          y: 7,
          facing: 'up',
        },
      ]
    }

    const levelChoice: ScriptStep = {
      type: 'choice',
      promptPages: getText(
        dialogues,
        'BattleFrontier_BattlePikeLobby_Text_WhichLevelMode',
        playerName,
        [['Which level mode do you wish to enter?']],
      ),
      cancelIndex: 2,
      options: [
        { label: 'LV. 50', steps: startPike('lv50') },
        { label: 'OPEN LEVEL', steps: startPike('open') },
        { label: 'CANCEL', steps: [{ type: 'message', pages: farewell }] },
      ],
    }

    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: getText(
          dialogues,
          'BattleFrontier_BattlePikeLobby_Text_WelcomeToBattlePike',
          playerName,
          [['Welcome to the BATTLE PIKE!']],
        ),
      },
      {
        type: 'choice',
        promptPages: getText(
          dialogues,
          'BattleFrontier_BattlePikeLobby_Text_TakeChallenge',
          playerName,
          [['Would you like to take the Battle Choice challenge?']],
        ),
        cancelIndex: 2,
        options: [
          { label: 'CHALLENGE', steps: [levelChoice] },
          {
            label: 'INFO',
            reopenParentChoice: true,
            steps: [
              {
                type: 'message',
                pages: getText(
                  dialogues,
                  'BattleFrontier_BattlePikeLobby_Text_ExplainBattlePike',
                  playerName,
                  [['Test your luck across halls of three curtains!']],
                ),
              },
            ],
          },
          { label: 'CANCEL', steps: [{ type: 'message', pages: farewell }] },
        ],
      },
    ]
  }

  if (scriptId === 'BattleFrontier_BattlePikeThreePathRoom_EventScript_HintGiver') {
    const hintedType = session.paths[session.hintedPath]
    const hintLine = getHintTextForRoomType(hintedType, session.hintedPath)
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: formatDialoguePages(
          [
            [`Room ${session.roomIndex} of ${session.totalRooms} — listen closely…`],
            [hintLine],
          ],
          playerName,
        ),
      },
    ]
  }

  if (scriptId === 'BattleFrontier_BattlePikeThreePathRoom_EventScript_Attendant') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'choice',
        promptPages: formatDialoguePages(
          [['Would you like to retire and return', 'to the BATTLE PIKE LOBBY?']],
          playerName,
        ),
        cancelIndex: 1,
        options: [
          {
            label: 'YES',
            steps: [
              { type: 'sfx', sound: 'exit' },
              {
                type: 'warp',
                mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_LOBBY',
                x: 5,
                y: 9,
                facing: 'down',
              },
            ],
          },
          { label: 'NO', steps: [] },
        ],
      },
    ]
  }

  if (
    scriptId === 'BattleFrontier_BattlePikeRoomNormal_EventScript_NPC' ||
    scriptId === 'BattleFrontier_BattlePikeRoomNormal_EventScript_StatusMon'
  ) {
    const msg =
      session.activeRoomType === 'PIKE_QUEEN_LUCY'
        ? [
            ['I am LUCY… I am the law here.', 'You have chosen a bold path through my PIKE.'],
            ['Step through the northern doorway', 'to continue your journey!'],
          ]
        : session.activeRoomType === 'HEAL_FULL'
          ? [
              ['Let me soothe your POKéMON back to full health!'],
              ['Proceed through the northern doorway when ready.'],
            ]
          : [
              ['A mysterious hush fills this Battle Pike chamber…'],
              ['Continue through the northern doorway ahead!'],
            ]
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      { type: 'sfx', sound: 'select' },
      { type: 'message', pages: formatDialoguePages(msg, playerName) },
    ]
  }

  return null
}

export function buildBattlePikeCoordEventSteps(
  scriptId: string,
  _dialogues: DialogueDatabase | undefined,
  session: PikeSessionView,
  playerName: string,
): ScriptStep[] {
  if (scriptId.endsWith('_NoTurningBack')) {
    return [
      {
        type: 'message',
        pages: formatDialoguePages([['There is no turning back!', 'Press onward!']], playerName),
      },
      { type: 'movePlayer', path: ['up'], stepMs: 130 },
    ]
  }

  if (
    scriptId === 'BattleFrontier_BattlePikeThreePathRoom_EventScript_LeftRoomWarp' ||
    scriptId === 'BattleFrontier_BattlePikeThreePathRoom_EventScript_CenterRoomWarp' ||
    scriptId === 'BattleFrontier_BattlePikeThreePathRoom_EventScript_RightRoomWarp'
  ) {
    const picked: PikePathChoice = scriptId.includes('Left')
      ? 'left'
      : scriptId.includes('Center')
        ? 'center'
        : 'right'
    const eventType = session.paths[picked]
    const destMap =
      eventType === 'WILD_MONS'
        ? 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_ROOM_WILD_MONS'
        : 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_ROOM_NORMAL'
    const destY = eventType === 'WILD_MONS' ? 18 : 6

    return [
      { type: 'setPikeSession', patch: { activeRoomType: eventType } },
      { type: 'sfx', sound: 'sliding-door' },
      { type: 'warp', mapId: destMap, x: 4, y: destY, facing: 'up' },
    ]
  }

  if (
    scriptId === 'BattleFrontier_BattlePikeRoomNormal_EventScript_Exit' ||
    scriptId === 'BattleFrontier_BattlePikeRoomWildMons_EventScript_Exit'
  ) {
    if (session.roomIndex >= session.totalRooms) {
      return [
        { type: 'sfx', sound: 'sliding-door' },
        {
          type: 'warp',
          mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_ROOM_FINAL',
          x: 2,
          y: 6,
          facing: 'up',
        },
      ]
    }
    const nextIdx = session.roomIndex + 1
    const rolled = rollPikeThreePaths(nextIdx)
    return [
      {
        type: 'setPikeSession',
        patch: {
          roomIndex: nextIdx,
          paths: rolled.paths,
          hintedPath: rolled.hintedPath,
        },
      },
      { type: 'sfx', sound: 'sliding-door' },
      {
        type: 'warp',
        mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_THREE_PATH_ROOM',
        x: 6,
        y: 8,
        facing: 'up',
      },
    ]
  }

  return []
}

export function buildBattlePikeOnEnterSteps(
  mapId: string,
  dialogues: DialogueDatabase | undefined,
  _session: PikeSessionView,
  playerName: string,
): ScriptStep[] {
  const db: DialogueDatabase = dialogues ?? { texts: {}, scripts: {} }

  if (mapId === 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_CORRIDOR') {
    return [
      { type: 'lockNpcs', npcIds: ['LOCALID_PIKE_CORRIDOR_ATTENDANT'] },
      {
        type: 'moveNpc',
        npcId: 'LOCALID_PIKE_CORRIDOR_ATTENDANT',
        path: ['up', 'up'],
        stepMs: 130,
      },
      { type: 'movePlayer', path: ['up', 'up'], stepMs: 130 },
      { type: 'sfx', sound: 'sliding-door' },
      {
        type: 'warp',
        mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_THREE_PATH_ROOM',
        x: 6,
        y: 8,
        facing: 'up',
      },
    ]
  }

  if (mapId === 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_ROOM_FINAL') {
    return [
      { type: 'lockNpcs', npcIds: ['LOCALID_PIKE_FINAL_ROOM_ATTENDANT'] },
      { type: 'movePlayer', path: ['up'], stepMs: 130 },
      { type: 'sfx', sound: 'ding-dong' },
      {
        type: 'message',
        pages: getText(
          db,
          'BattleFrontier_BattlePikeRoomFinal_Text_Congrats',
          playerName,
          [['Congratulations! You have cleared the BATTLE PIKE!']],
        ),
      },
      { type: 'sfx', sound: 'sliding-door' },
      {
        type: 'warp',
        mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_LOBBY',
        x: 5,
        y: 9,
        facing: 'down',
      },
    ]
  }

  return []
}
