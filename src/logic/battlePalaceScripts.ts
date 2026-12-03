import { formatDialoguePages, type InteractionTarget, type ScriptStep } from './npcScripts'
import type { DialogueDatabase } from './types'

function getText(
  dialogues: DialogueDatabase,
  label: string,
  playerName: string,
  fallback: string[][],
): string[][] {
  const raw = dialogues.texts[label]
  return formatDialoguePages(raw && raw.length > 0 ? raw : fallback, playerName)
}

function buildAttendantSteps(
  npcId: string,
  mode: 'singles' | 'doubles',
  dialogues: DialogueDatabase,
  playerName: string,
): ScriptStep[] {
  const welcomeLabel =
    mode === 'doubles'
      ? 'BattleFrontier_BattlePalaceLobby_Text_WelcomeForDoubleBattle'
      : 'BattleFrontier_BattlePalaceLobby_Text_WelcomeForSingleBattle'
  const takeLabel =
    mode === 'doubles'
      ? 'BattleFrontier_BattlePalaceLobby_Text_TakeDoubleBattleChallenge'
      : 'BattleFrontier_BattlePalaceLobby_Text_TakeSingleBattleChallenge'
  const explainLabel =
    mode === 'doubles'
      ? 'BattleFrontier_BattlePalaceLobby_Text_ExplainDoubleBattleChallenge'
      : 'BattleFrontier_BattlePalaceLobby_Text_ExplainSingleBattleChallenge'
  const farewell = getText(
    dialogues,
    'BattleFrontier_BattlePalaceLobby_Text_LookForwardToNextVisit',
    playerName,
    [['We look forward to your next visit!']],
  )

  const enterCorridor: ScriptStep[] = [
    {
      type: 'message',
      pages: getText(
        dialogues,
        'BattleFrontier_BattlePalaceLobby_Text_StepThisWay',
        playerName,
        [['Right this way to the Battle Hall!']],
      ),
    },
    { type: 'sfx', sound: 'sliding-door' },
    {
      type: 'warp',
      mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PALACE_CORRIDOR',
      x: 8,
      y: 12,
      facing: 'up',
    },
  ]

  const levelChoice: ScriptStep = {
    type: 'choice',
    promptPages: getText(
      dialogues,
      'BattleFrontier_BattlePalaceLobby_Text_WhichLevelMode',
      playerName,
      [['Which level mode do you wish to enter?']],
    ),
    cancelIndex: 2,
    options: [
      { label: 'LV. 50', steps: enterCorridor },
      { label: 'OPEN LEVEL', steps: enterCorridor },
      { label: 'CANCEL', steps: [{ type: 'message', pages: farewell }] },
    ],
  }

  return [
    { type: 'lockNpcs', npcIds: [npcId] },
    { type: 'facePlayer', npcId },
    {
      type: 'message',
      pages: getText(dialogues, welcomeLabel, playerName, [['Welcome to the BATTLE PALACE!']]),
    },
    {
      type: 'choice',
      promptPages: getText(dialogues, takeLabel, playerName, [
        ['Will you take the Battle Hall challenge?'],
      ]),
      cancelIndex: 2,
      options: [
        { label: 'CHALLENGE', steps: [levelChoice] },
        {
          label: 'INFO',
          reopenParentChoice: true,
          steps: [
            {
              type: 'message',
              pages: getText(dialogues, explainLabel, playerName, [
                ['Here, POKéMON battle on their own according to their Nature!'],
              ]),
            },
          ],
        },
        { label: 'CANCEL', steps: [{ type: 'message', pages: farewell }] },
      ],
    },
  ]
}

export function buildBattlePalaceInteractionSteps(
  target: InteractionTarget,
  dialogues: DialogueDatabase,
  playerName: string,
): ScriptStep[] | null {
  if (target.kind === 'sign') {
    const scriptId = target.sign.scriptId
    if (scriptId === 'BattleFrontier_BattlePalaceLobby_EventScript_ShowSinglesResults') {
      return [
        {
          type: 'showResults',
          card: {
            title: 'BATTLE PALACE — SINGLES',
            modeLabel: 'SINGLE BATTLE HALL',
            lines: [
              'LV. 50 RECORD:   0 WINS (STREAK: 0)',
              'OPEN LV RECORD:  0 WINS (STREAK: 0)',
              'Trust the bond and Nature of your POKéMON.',
            ],
          },
        },
      ]
    }
    if (scriptId === 'BattleFrontier_BattlePalaceLobby_EventScript_ShowDoublesResults') {
      return [
        {
          type: 'showResults',
          card: {
            title: 'BATTLE PALACE — DOUBLES',
            modeLabel: 'DOUBLE BATTLE HALL',
            lines: [
              'LV. 50 RECORD:   0 WINS (STREAK: 0)',
              'OPEN LV RECORD:  0 WINS (STREAK: 0)',
              'Two POKéMON act autonomously in harmony.',
            ],
          },
        },
      ]
    }
    if (scriptId === 'BattleFrontier_BattlePalaceLobby_EventScript_RulesBoard') {
      return [
        {
          type: 'message',
          pages: formatDialoguePages([['The BATTLE PALACE rules are listed.']], playerName),
        },
        {
          type: 'choice',
          promptPages: formatDialoguePages([['Which heading do you want to read?']], playerName),
          cancelIndex: 2,
          options: [
            {
              label: 'NATURES',
              reopenParentChoice: true,
              steps: [
                {
                  type: 'message',
                  pages: formatDialoguePages(
                    [
                      [
                        'Each Nature favors Attack, Defense, or Support moves—',
                        'and shifts instinct when HP drops below half!',
                      ],
                    ],
                    playerName,
                  ),
                },
              ],
            },
            {
              label: 'AUTONOMY',
              reopenParentChoice: true,
              steps: [
                {
                  type: 'message',
                  pages: formatDialoguePages(
                    [['TRAINERS may switch POKéMON, but moves are chosen by the POKéMON themselves.']],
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
  if (npc.scriptId === 'BattleFrontier_BattlePalaceLobby_EventScript_SinglesAttendant') {
    return buildAttendantSteps(npc.id, 'singles', dialogues, playerName)
  }
  if (npc.scriptId === 'BattleFrontier_BattlePalaceLobby_EventScript_DoublesAttendant') {
    return buildAttendantSteps(npc.id, 'doubles', dialogues, playerName)
  }
  if (npc.id.startsWith('LOCALID_PALACE_')) {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'choice',
        promptPages: formatDialoguePages(
          [['The serenity of the Palace fills the air.', 'Return to the BATTLE PALACE LOBBY?']],
          playerName,
        ),
        cancelIndex: 1,
        options: [
          {
            label: 'RETURN TO LOBBY',
            steps: [
              { type: 'sfx', sound: 'sliding-door' },
              {
                type: 'warp',
                mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PALACE_LOBBY',
                x: 12,
                y: 9,
                facing: 'down',
              },
            ],
          },
          { label: 'STAY HERE', steps: [] },
        ],
      },
    ]
  }
  return null
}

export function buildBattlePalaceOnEnterSteps(
  mapId: string,
  _dialogues: DialogueDatabase | undefined,
  playerName: string,
): ScriptStep[] {
  if (mapId === 'MAP_BATTLE_FRONTIER_BATTLE_PALACE_CORRIDOR') {
    return [
      { type: 'lockNpcs', npcIds: ['LOCALID_PALACE_CORRIDOR_ATTENDANT'] },
      {
        type: 'moveNpc',
        npcId: 'LOCALID_PALACE_CORRIDOR_ATTENDANT',
        path: ['up', 'up', 'up'],
        stepMs: 130,
      },
      { type: 'movePlayer', path: ['up', 'up', 'up'], stepMs: 130 },
      { type: 'sfx', sound: 'sliding-door' },
      {
        type: 'warp',
        mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PALACE_BATTLE_ROOM',
        x: 7,
        y: 7,
        facing: 'up',
      },
    ]
  }

  if (mapId === 'MAP_BATTLE_FRONTIER_BATTLE_PALACE_BATTLE_ROOM') {
    return [
      { type: 'setNpcVisible', npcId: 'LOCALID_PALACE_BATTLE_PLAYER', visible: false },
      { type: 'setPlayerVisible', visible: true },
      { type: 'movePlayer', path: ['up'], stepMs: 140 },
      {
        type: 'message',
        pages: formatDialoguePages(
          [
            ['PALACE MAVEN SPENSER awaits across the zen garden!', 'Bwahahaha! Let your POKéMON speak with their hearts!'],
          ],
          playerName,
        ),
      },
      {
        type: 'choice',
        promptPages: formatDialoguePages(
          [['Return to the BATTLE PALACE LOBBY or look around?']],
          playerName,
        ),
        cancelIndex: 1,
        options: [
          {
            label: 'RETURN TO LOBBY',
            steps: [
              { type: 'sfx', sound: 'sliding-door' },
              {
                type: 'warp',
                mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PALACE_LOBBY',
                x: 12,
                y: 9,
                facing: 'down',
              },
            ],
          },
          {
            label: 'LOOK AROUND',
            steps: [
              {
                type: 'message',
                pages: formatDialoguePages(
                  [['Enjoy the Palace Hall! Talk to any attendant to return to the LOBBY.']],
                  playerName,
                ),
              },
            ],
          },
        ],
      },
    ]
  }

  return []
}
