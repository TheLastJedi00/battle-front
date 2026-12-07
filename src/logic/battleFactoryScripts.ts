import { buildOpponentStyleHint, drawRentalDraft } from './battleFactorySets'
import { formatDialoguePages, type InteractionTarget, type ScriptStep } from './npcScripts'
import type { DialogueDatabase } from './types'

export type FactorySessionView = {
  mode: 'singles' | 'doubles'
  levelMode: 'lv50' | 'open'
  selectedIds: string[]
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

function buildAttendantSteps(
  npcId: string,
  mode: 'singles' | 'doubles',
  dialogues: DialogueDatabase,
  playerName: string,
): ScriptStep[] {
  const welcomeLabel =
    mode === 'doubles'
      ? 'BattleFrontier_BattleFactoryLobby_Text_WelcomeForDoubleBattle'
      : 'BattleFrontier_BattleFactoryLobby_Text_WelcomeForSingleBattle'
  const takeLabel =
    mode === 'doubles'
      ? 'BattleFrontier_BattleFactoryLobby_Text_TakeDoublesChallenge'
      : 'BattleFrontier_BattleFactoryLobby_Text_TakeSinglesChallenge'
  const explainLabel =
    mode === 'doubles'
      ? 'BattleFrontier_BattleFactoryLobby_Text_ExplainDoublesChallenge'
      : 'BattleFrontier_BattleFactoryLobby_Text_ExplainSinglesChallenge'
  const farewell = getText(
    dialogues,
    'BattleFrontier_BattleFactoryLobby_Text_LookForwardToNextVisit',
    playerName,
    [['We look forward to your next visit!']],
  )

  const startFactory = (levelMode: 'lv50' | 'open'): ScriptStep[] => [
    { type: 'setFactorySession', patch: { mode, levelMode, selectedIds: [] } },
    {
      type: 'message',
      pages: getText(
        dialogues,
        'BattleFrontier_BattleFactoryLobby_Text_StepThisWay',
        playerName,
        [['Right this way to the Rental Lab!']],
      ),
    },
    { type: 'sfx', sound: 'sliding-door' },
    {
      type: 'warp',
      mapId: 'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_PRE_BATTLE_ROOM',
      x: 8,
      y: 12,
      facing: 'up',
    },
  ]

  const levelChoice: ScriptStep = {
    type: 'choice',
    promptPages: getText(
      dialogues,
      'BattleFrontier_BattleFactoryLobby_Text_WhichLevelMode',
      playerName,
      [['Which level mode do you wish to enter?']],
    ),
    cancelIndex: 2,
    options: [
      { label: 'LV. 50', steps: startFactory('lv50') },
      { label: 'OPEN LEVEL', steps: startFactory('open') },
      { label: 'CANCEL', steps: [{ type: 'message', pages: farewell }] },
    ],
  }

  return [
    { type: 'lockNpcs', npcIds: [npcId] },
    { type: 'facePlayer', npcId },
    {
      type: 'message',
      pages: getText(dialogues, welcomeLabel, playerName, [['Welcome to the BATTLE FACTORY!']]),
    },
    {
      type: 'choice',
      promptPages: getText(dialogues, takeLabel, playerName, [
        ['Will you take the Battle Swap challenge?'],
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
                ['Rent three POKéMON from six candidates and swap after each win!'],
              ]),
            },
          ],
        },
        { label: 'CANCEL', steps: [{ type: 'message', pages: farewell }] },
      ],
    },
  ]
}

export function buildBattleFactoryInteractionSteps(
  target: InteractionTarget,
  dialogues: DialogueDatabase,
  playerName: string,
): ScriptStep[] | null {
  if (target.kind === 'sign') {
    const scriptId = target.sign.scriptId
    if (scriptId === 'BattleFrontier_BattleFactoryLobby_EventScript_ShowSinglesResults') {
      return [
        {
          type: 'showResults',
          card: {
            title: 'BATTLE FACTORY — SINGLES',
            modeLabel: 'BATTLE SWAP SINGLE',
            lines: [
              'LV. 50 WINS / SWAPS:   0 WINS (0 SWAPS)',
              'OPEN LV WINS / SWAPS:  0 WINS (0 SWAPS)',
              'Master rental teams and strategic post-match swaps.',
            ],
          },
        },
      ]
    }
    if (scriptId === 'BattleFrontier_BattleFactoryLobby_EventScript_ShowDoublesResults') {
      return [
        {
          type: 'showResults',
          card: {
            title: 'BATTLE FACTORY — DOUBLES',
            modeLabel: 'BATTLE SWAP DOUBLE',
            lines: [
              'LV. 50 WINS / SWAPS:   0 WINS (0 SWAPS)',
              'OPEN LV WINS / SWAPS:  0 WINS (0 SWAPS)',
              'Coordinate rental synergies in Double Battles.',
            ],
          },
        },
      ]
    }
    if (scriptId === 'BattleFrontier_BattleFactoryLobby_EventScript_RulesBoard') {
      return [
        {
          type: 'message',
          pages: formatDialoguePages([['The BATTLE FACTORY rules are listed.']], playerName),
        },
        {
          type: 'choice',
          promptPages: formatDialoguePages([['Which heading do you want to read?']], playerName),
          cancelIndex: 2,
          options: [
            {
              label: 'RENTAL POKéMON',
              reopenParentChoice: true,
              steps: [
                {
                  type: 'message',
                  pages: formatDialoguePages(
                    [['Choose 3 out of 6 rental POKéMON based on the researcher’s scouting report.']],
                    playerName,
                  ),
                },
              ],
            },
            {
              label: 'SWAPPING',
              reopenParentChoice: true,
              steps: [
                {
                  type: 'message',
                  pages: formatDialoguePages(
                    [['After each victory you may trade one of your rentals for an opponent’s POKéMON.']],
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
  if (npc.scriptId === 'BattleFrontier_BattleFactoryLobby_EventScript_SinglesAttendant') {
    return buildAttendantSteps(npc.id, 'singles', dialogues, playerName)
  }
  if (npc.scriptId === 'BattleFrontier_BattleFactoryLobby_EventScript_DoublesAttendant') {
    return buildAttendantSteps(npc.id, 'doubles', dialogues, playerName)
  }
  if (npc.id.startsWith('LOCALID_FACTORY_BATTLE_')) {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'choice',
        promptPages: formatDialoguePages(
          [['Test data recorded! Return to the BATTLE FACTORY LOBBY?']],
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
                mapId: 'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_LOBBY',
                x: 9,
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

export function buildBattleFactoryOnEnterSteps(
  mapId: string,
  _dialogues: DialogueDatabase | undefined,
  session: FactorySessionView,
  playerName: string,
): ScriptStep[] {
  if (mapId === 'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_PRE_BATTLE_ROOM') {
    const draft = drawRentalDraft(session.levelMode, 1)
    const hint = buildOpponentStyleHint(draft)
    return [
      { type: 'lockNpcs', npcIds: ['LOCALID_FACTORY_PRE_BATTLE_ATTENDANT'] },
      { type: 'movePlayer', path: ['up', 'up'], stepMs: 130 },
      {
        type: 'message',
        pages: formatDialoguePages(
          [
            ['Welcome to the Rental Terminal!', 'I have analyzed your upcoming opponent.'],
            [hint],
            ['Please select 3 Rental POKéMON from the terminal!'],
          ],
          playerName,
        ),
      },
      {
        type: 'showRentalTerminal',
        data: {
          title: `BATTLE FACTORY RENTAL TERMINAL (${session.levelMode === 'open' ? 'OPEN LEVEL' : 'LV. 50'})`,
          hint,
          candidates: draft,
        },
      },
      { type: 'sfx', sound: 'sliding-door' },
      {
        type: 'warp',
        mapId: 'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_BATTLE_ROOM',
        x: 5,
        y: 8,
        facing: 'up',
      },
    ]
  }

  if (mapId === 'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_BATTLE_ROOM') {
    const teamText =
      session.selectedIds.length > 0
        ? session.selectedIds.map((s) => s.toUpperCase()).join(' / ')
        : 'RENTAL SQUAD'
    return [
      { type: 'setNpcVisible', npcId: 'LOCALID_FACTORY_BATTLE_PLAYER', visible: false },
      { type: 'setPlayerVisible', visible: true },
      { type: 'movePlayer', path: ['up'], stepMs: 140 },
      {
        type: 'message',
        pages: formatDialoguePages(
          [
            ['FACTORY HEAD NOLAND steps onto the test floor!'],
            [`{PLAYER}'s Rental Squad: ${teamText}.`],
          ],
          playerName,
        ),
      },
      {
        type: 'choice',
        promptPages: formatDialoguePages(
          [['All six lab observers stand ready!', 'Return to the LOBBY or look around?']],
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
                mapId: 'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_LOBBY',
                x: 9,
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
                  [['Inspect the lab arena! Talk to any scientist to return to the LOBBY.']],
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
