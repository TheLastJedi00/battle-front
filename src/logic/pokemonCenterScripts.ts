import type { InteractionTarget, ScriptStep } from './npcScripts'
import type { DialogueDatabase } from './types'

function getPages(dialogues: DialogueDatabase, label: string, playerName: string): string[][] {
  const raw = dialogues.texts[label]
  if (!raw || raw.length === 0) return [['…']]
  return raw.map((lines) => lines.map((l) => l.replaceAll('{PLAYER}', playerName)))
}

export function buildPokemonCenterInteractionSteps(
  target: InteractionTarget,
  dialogues: DialogueDatabase,
  playerName: string,
): ScriptStep[] | null {
  if (target.kind !== 'npc') return null
  const { npc } = target
  const id = npc.scriptId

  if (id === 'BattleFrontier_PokemonCenter_1F_EventScript_Nurse') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'face', npcId: npc.id, dir: 'down' },
      {
        type: 'choice',
        promptPages: [
          ['Hello, and welcome to', 'the POKéMON CENTER.'],
          ['We restore your tired POKéMON', 'to full health.'],
          ['Would you like to rest your POKéMON?'],
        ],
        cancelIndex: 1,
        options: [
          {
            label: 'YES',
            steps: [
              {
                type: 'message',
                pages: [["Okay, I'll take your POKéMON", 'for a few seconds.']],
              },
              { type: 'face', npcId: npc.id, dir: 'left' },
              { type: 'setFlag', flag: 'FLAG_POKECENTER_HEALING', value: true },
              { type: 'sfx', sound: 'heal' },
              { type: 'delay', durationMs: 1400 },
              { type: 'setFlag', flag: 'FLAG_POKECENTER_HEALING', value: false },
              { type: 'face', npcId: npc.id, dir: 'down' },
              {
                type: 'message',
                pages: [
                  ['Thank you for waiting.'],
                  ["We've restored your POKéMON", 'to full health.'],
                  ['We hope to see you again!'],
                ],
              },
            ],
          },
          {
            label: 'NO',
            steps: [
              {
                type: 'message',
                pages: [['We hope to see you again!']],
              },
            ],
          },
        ],
      },
    ]
  }

  if (id === 'BattleFrontier_PokemonCenter_1F_EventScript_Skitty') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      { type: 'sfx', sound: 'skitty-cry' },
      {
        type: 'message',
        pages: getPages(dialogues, 'BattleFrontier_PokemonCenter_1F_Text_Skitty', playerName),
      },
    ]
  }

  const simple1fMap: Record<string, string> = {
    BattleFrontier_PokemonCenter_1F_EventScript_SchoolKid:
      'BattleFrontier_PokemonCenter_1F_Text_NeverSeenPokemon',
    BattleFrontier_PokemonCenter_1F_EventScript_Man:
      'BattleFrontier_PokemonCenter_1F_Text_NextStopBattleArena',
    BattleFrontier_PokemonCenter_1F_EventScript_Picnicker:
      'BattleFrontier_PokemonCenter_1F_Text_GoingThroughEveryChallenge',
  }
  if (simple1fMap[id]) {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      { type: 'message', pages: getPages(dialogues, simple1fMap[id], playerName) },
    ]
  }

  if (id === 'Common_EventScript_WirelessClubAttendant') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'face', npcId: npc.id, dir: 'down' },
      {
        type: 'message',
        pages: [
          ['Welcome to the POKéMON WIRELESS', 'CLUB DIRECT CORNER!'],
          ['You may interact directly with your', 'friends here using the Wireless Adapter.'],
          ['Please visit again when a link', 'partner is ready!'],
        ],
      },
    ]
  }

  if (id === 'Common_EventScript_UnionRoomAttendant') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'face', npcId: npc.id, dir: 'down' },
      {
        type: 'message',
        pages: [
          ['Welcome to the POKéMON WIRELESS', 'CLUB UNION ROOM!'],
          ['You may chat, trade, and battle with', 'other TRAINERS gathered in this room.'],
          ['The UNION ROOM is currently resting', 'in offline exploration mode.'],
        ],
      },
    ]
  }

  if (id === 'Common_EventScript_DirectCornerAttendant') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'face', npcId: npc.id, dir: 'down' },
      {
        type: 'message',
        pages: [
          ['Welcome to the POKéMON CABLE CLUB', 'TRADE CENTER & COLOSSEUM!'],
          ['You may link up with friends to', 'trade POKéMON or mix records here.'],
          ['We hope to see you again!'],
        ],
      },
    ]
  }

  if (id === 'CableClub_EventScript_MysteryGiftMan') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: [
          ['Thank you for using the MYSTERY', 'GIFT System!'],
          [`${playerName}, there are no new`, 'WONDER CARDS waiting at this time.'],
        ],
      },
    ]
  }

  return null
}
