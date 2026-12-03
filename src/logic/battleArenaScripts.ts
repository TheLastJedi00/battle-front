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

export function buildBattleArenaInteractionSteps(
  target: InteractionTarget,
  dialogues: DialogueDatabase,
  playerName: string,
): ScriptStep[] | null {
  if (target.kind === 'sign') {
    const scriptId = target.sign.scriptId
    if (scriptId === 'BattleFrontier_BattleArenaLobby_EventScript_ShowResults') {
      return [
        {
          type: 'showResults',
          card: {
            title: 'BATTLE ARENA — SET KO TOURNEY',
            modeLabel: '3-TURN MIND / SKILL / BODY',
            lines: [
              'LV. 50 RECORD:   0 WINS (STREAK: 0)',
              'OPEN LV RECORD:  0 WINS (STREAK: 0)',
              'Win within 3 turns or claim the judge’s Mind / Skill / Body decision.',
            ],
          },
        },
      ]
    }
    if (scriptId === 'BattleFrontier_BattleArenaLobby_EventScript_RulesBoard') {
      return [
        {
          type: 'message',
          pages: formatDialoguePages([['The BATTLE ARENA rules are listed.']], playerName),
        },
        {
          type: 'choice',
          promptPages: formatDialoguePages([['Which heading do you want to read?']], playerName),
          cancelIndex: 2,
          options: [
            {
              label: 'MIND / SKILL / BODY',
              reopenParentChoice: true,
              steps: [
                {
                  type: 'message',
                  pages: formatDialoguePages(
                    [
                      ['MIND judges fighting spirit (offensive intent).'],
                      ['SKILL judges move accuracy and type matchups.'],
                      ['BODY judges remaining HP percentage after 3 turns!'],
                    ],
                    playerName,
                  ),
                },
              ],
            },
            {
              label: 'SET KO ORDER',
              reopenParentChoice: true,
              steps: [
                {
                  type: 'message',
                  pages: formatDialoguePages(
                    [['POKéMON fight in fixed order without switching—each clash lasts 3 turns!']],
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
  if (npc.scriptId === 'BattleFrontier_BattleArenaLobby_EventScript_Attendant') {
    const farewell = getText(
      dialogues,
      'BattleFrontier_BattleArenaLobby_Text_AwaitAnotherChallenge',
      playerName,
      [['We await your next challenge!']],
    )
    const enterCorridor: ScriptStep[] = [
      {
        type: 'message',
        pages: getText(
          dialogues,
          'BattleFrontier_BattleArenaLobby_Text_GuideYouToBattleArena',
          playerName,
          [['Right this way to the BATTLE ARENA!']],
        ),
      },
      { type: 'sfx', sound: 'sliding-door' },
      {
        type: 'warp',
        mapId: 'MAP_BATTLE_FRONTIER_BATTLE_ARENA_CORRIDOR',
        x: 9,
        y: 13,
        facing: 'up',
      },
    ]

    const levelChoice: ScriptStep = {
      type: 'choice',
      promptPages: getText(
        dialogues,
        'BattleFrontier_BattleArenaLobby_Text_WhichLevelMode',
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
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: getText(
          dialogues,
          'BattleFrontier_BattleArenaLobby_Text_WelcomeToBattleArena',
          playerName,
          [['Welcome to the BATTLE ARENA!']],
        ),
      },
      {
        type: 'choice',
        promptPages: getText(
          dialogues,
          'BattleFrontier_BattleArenaLobby_Text_WishToTakeChallenge',
          playerName,
          [['Do you wish to take the Set KO Tourney challenge?']],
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
                  'BattleFrontier_BattleArenaLobby_Text_ExplainBattleArena',
                  playerName,
                  [['Matches are decided in 3 turns by Mind, Skill, and Body!']],
                ),
              },
            ],
          },
          { label: 'CANCEL', steps: [{ type: 'message', pages: farewell }] },
        ],
      },
    ]
  }

  if (npc.id.startsWith('LOCALID_ARENA_')) {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'choice',
        promptPages: formatDialoguePages(
          [['OSU! Ready to return to the BATTLE ARENA LOBBY?']],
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
                mapId: 'MAP_BATTLE_FRONTIER_BATTLE_ARENA_LOBBY',
                x: 7,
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

export function buildBattleArenaOnEnterSteps(
  mapId: string,
  _dialogues: DialogueDatabase | undefined,
  playerName: string,
): ScriptStep[] {
  if (mapId === 'MAP_BATTLE_FRONTIER_BATTLE_ARENA_CORRIDOR') {
    return [
      { type: 'lockNpcs', npcIds: ['LOCALID_ARENA_CORRIDOR_ATTENDANT'] },
      {
        type: 'moveNpc',
        npcId: 'LOCALID_ARENA_CORRIDOR_ATTENDANT',
        path: ['up', 'up', 'up'],
        stepMs: 125,
      },
      { type: 'movePlayer', path: ['up', 'up', 'up'], stepMs: 125 },
      { type: 'sfx', sound: 'sliding-door' },
      {
        type: 'warp',
        mapId: 'MAP_BATTLE_FRONTIER_BATTLE_ARENA_BATTLE_ROOM',
        x: 5,
        y: 6,
        facing: 'right',
      },
    ]
  }

  if (mapId === 'MAP_BATTLE_FRONTIER_BATTLE_ARENA_BATTLE_ROOM') {
    return [
      { type: 'setNpcVisible', npcId: 'LOCALID_ARENA_BATTLE_PLAYER', visible: false },
      { type: 'setPlayerVisible', visible: true },
      { type: 'movePlayer', path: ['right'], stepMs: 130 },
      {
        type: 'moveNpc',
        npcId: 'LOCALID_ARENA_BATTLE_OPPONENT',
        path: ['left', 'left', 'left'],
        stepMs: 120,
      },
      { type: 'sfx', sound: 'ding-dong' },
      {
        type: 'message',
        pages: formatDialoguePages(
          [
            ['REFEREE: Challengers face each other on the dojo mat!'],
            ['ARENA TYCOON GRETA: Hey! Show me your fighting spirit—MIND, SKILL, and BODY!'],
          ],
          playerName,
        ),
      },
      {
        type: 'choice',
        promptPages: formatDialoguePages(
          [['The dojo gong rings across the hall!', 'Return to the LOBBY or look around?']],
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
                mapId: 'MAP_BATTLE_FRONTIER_BATTLE_ARENA_LOBBY',
                x: 7,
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
                  [['Inspect the dojo! Talk to any Black Belt to return to the LOBBY.']],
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
