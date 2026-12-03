import {
  formatDialoguePages,
  type InteractionTarget,
  type ScriptStep,
  type TourneyTreeData,
} from './npcScripts'
import type { DialogueDatabase } from './types'

export type DomeSessionView = {
  mode: 'singles' | 'doubles'
  levelMode: 'lv50' | 'open'
  round: number
}

const DOME_ROSTER: {
  name: string
  trainerClass: string
  style: string
  pokemon: [string, string]
}[] = [
  { name: 'ALEXA', trainerClass: 'COOLTRAINER', style: 'Balanced offense', pokemon: ['SALAMENCE', 'STARMIE'] },
  { name: 'GARETH', trainerClass: 'BLACK BELT', style: 'High-impact physical', pokemon: ['HERACROSS', 'MACHAMP'] },
  { name: 'NADIA', trainerClass: 'PSYCHIC', style: 'Calm mind setups', pokemon: ['GARDEVOIR', 'ALAKAZAM'] },
  { name: 'VICTOR', trainerClass: 'GENTLEMAN', style: 'Sturdy defense', pokemon: ['SNORLAX', 'MILOTIC'] },
  { name: 'CLAIRE', trainerClass: 'LASS', style: 'Fast status pressure', pokemon: ['CROBAT', 'JOLTEON'] },
  { name: 'ROCCO', trainerClass: 'HIKER', style: 'Sandstorm attrition', pokemon: ['TYRANITAR', 'AGGRON'] },
  { name: 'SYLVIA', trainerClass: 'BEAUTY', style: 'Rain dance sweep', pokemon: ['KINGDRA', 'LUDICOLO'] },
  { name: 'DANTE', trainerClass: 'EXPERT', style: 'Tactical switching', pokemon: ['METAGROSS', 'SWAMPERT'] },
  { name: 'MONA', trainerClass: 'HEX MANIAC', style: 'Will-O-Wisp stall', pokemon: ['GENGAR', 'DUSCLOPS'] },
  { name: 'LUKAS', trainerClass: 'TRIATHLETE', style: 'Speed control', pokemon: ['SCEPTILE', 'MANECTRIC'] },
  { name: 'FIONA', trainerClass: 'AROMA LADY', style: 'Sunny Day offense', pokemon: ['EXPLOUD', 'HOUNDOOM'] },
  { name: 'BRUNO', trainerClass: 'DRAGON TAMER', style: 'Dragon dance sweep', pokemon: ['FLYGON', 'ALTARIA'] },
  { name: 'SELENE', trainerClass: 'POKéFAN', style: 'Support & healing', pokemon: ['BLISSEY', 'UMBREON'] },
  { name: 'MARCUS', trainerClass: 'COLLECTOR', style: 'Unpredictable coverage', pokemon: ['SLAKING', 'ARCANINE'] },
  { name: 'TUCKER', trainerClass: 'DOME ACE', style: 'Dazzling stadium mastery', pokemon: ['SWAMPERT', 'SALAMENCE'] },
]

export function generateDomeBracket(
  playerName: string,
  mode: 'singles' | 'doubles',
  levelMode: 'lv50' | 'open',
): TourneyTreeData {
  const modeLabel = mode === 'doubles' ? 'DOUBLES' : 'SINGLES'
  const levelLabel = levelMode === 'open' ? 'OPEN LEVEL' : 'LV. 50'
  return {
    title: `BATTLE DOME — ${modeLabel} TOURNEY (${levelLabel})`,
    entrants: [
      {
        seed: 1,
        name: playerName,
        trainerClass: 'CHALLENGER',
        style: 'Rising Frontier Star',
        pokemon: ['METAGROSS', 'LATIOS'],
      },
      ...DOME_ROSTER.map((r, i) => ({
        seed: i + 2,
        name: r.name,
        trainerClass: r.trainerClass,
        style: r.style,
        pokemon: r.pokemon,
      })),
    ],
  }
}

function getText(
  dialogues: DialogueDatabase,
  label: string,
  playerName: string,
  fallback: string[][],
  vars?: Record<string, string>,
): string[][] {
  const raw = dialogues.texts[label]
  const formatted = formatDialoguePages(raw && raw.length > 0 ? raw : fallback, playerName)
  if (!vars) return formatted
  return formatted.map((lines) =>
    lines.map((line) => {
      let out = line
      for (const [k, v] of Object.entries(vars)) out = out.split(k).join(v)
      return out
    }),
  )
}

function buildDomeAttendantSteps(
  npcId: string,
  mode: 'singles' | 'doubles',
  dialogues: DialogueDatabase,
  playerName: string,
): ScriptStep[] {
  const welcomeLabel =
    mode === 'doubles'
      ? 'BattleFrontier_BattleDomeLobby_Text_WelcomeDoubleBattle'
      : 'BattleFrontier_BattleDomeLobby_Text_WelcomeSingleBattle'
  const takeLabel =
    mode === 'doubles'
      ? 'BattleFrontier_BattleDomeLobby_Text_TakeDoublesChallenge'
      : 'BattleFrontier_BattleDomeLobby_Text_TakeSinglesChallenge'
  const explainLabel =
    mode === 'doubles'
      ? 'BattleFrontier_BattleDomeLobby_Text_ExplainDoublesChallenge'
      : 'BattleFrontier_BattleDomeLobby_Text_ExplainSinglesChallenge'
  const farewellPages = getText(
    dialogues,
    'BattleFrontier_BattleDomeLobby_Text_HopeToSeeYouAgain',
    playerName,
    [['We hope to see you again!']],
  )

  const startTourney = (levelMode: 'lv50' | 'open'): ScriptStep[] => [
    { type: 'setDomeSession', patch: { mode, levelMode, round: 1 } },
    {
      type: 'message',
      pages: getText(
        dialogues,
        'BattleFrontier_BattleDomeLobby_Text_ShowYouToBattleDome',
        playerName,
        [['Right this way to the BATTLE DOME!']],
      ),
    },
    { type: 'sfx', sound: 'sliding-door' },
    {
      type: 'warp',
      mapId: 'MAP_BATTLE_FRONTIER_BATTLE_DOME_CORRIDOR',
      x: 23,
      y: 6,
      facing: 'up',
    },
  ]

  const levelChoice: ScriptStep = {
    type: 'choice',
    promptPages: getText(
      dialogues,
      'BattleFrontier_BattleDomeLobby_Text_WhichLevelMode',
      playerName,
      [['Which level mode do you wish to enter?']],
    ),
    cancelIndex: 2,
    options: [
      { label: 'LV. 50', steps: startTourney('lv50') },
      { label: 'OPEN LEVEL', steps: startTourney('open') },
      { label: 'CANCEL', steps: [{ type: 'message', pages: farewellPages }] },
    ],
  }

  return [
    { type: 'lockNpcs', npcIds: [npcId] },
    { type: 'facePlayer', npcId },
    {
      type: 'message',
      pages: getText(dialogues, welcomeLabel, playerName, [['Welcome to the BATTLE DOME!']]),
    },
    {
      type: 'choice',
      promptPages: getText(dialogues, takeLabel, playerName, [
        ['Would you like to enter a Battle Tourney?'],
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
                ['Sixteen TRAINERS compete in a four-round knockout Battle Tourney!'],
              ]),
            },
          ],
        },
        { label: 'CANCEL', steps: [{ type: 'message', pages: farewellPages }] },
      ],
    },
  ]
}

export function buildBattleDomeInteractionSteps(
  target: InteractionTarget,
  dialogues: DialogueDatabase,
  playerName: string,
): ScriptStep[] | null {
  if (target.kind === 'sign') {
    const scriptId = target.sign.scriptId
    if (scriptId === 'BattleFrontier_BattleDomeLobby_EventScript_ShowPrevTourneyTree') {
      return [
        {
          type: 'showTourneyTree',
          data: generateDomeBracket(playerName, 'singles', 'lv50'),
        },
      ]
    }
    if (scriptId === 'BattleFrontier_BattleDomeLobby_EventScript_ShowSinglesResults') {
      return [
        {
          type: 'showResults',
          card: {
            title: 'BATTLE DOME — SINGLES',
            modeLabel: 'SINGLE BATTLE TOURNEY',
            lines: [
              'LV. 50 CHAMPIONSHIPS:   0 (STREAK: 0)',
              'OPEN LV CHAMPIONSHIPS:  0 (STREAK: 0)',
              'Win 4 straight knockout matches to claim the trophy.',
            ],
          },
        },
      ]
    }
    if (scriptId === 'BattleFrontier_BattleDomeLobby_EventScript_ShowDoublesResults') {
      return [
        {
          type: 'showResults',
          card: {
            title: 'BATTLE DOME — DOUBLES',
            modeLabel: 'DOUBLE BATTLE TOURNEY',
            lines: [
              'LV. 50 CHAMPIONSHIPS:   0 (STREAK: 0)',
              'OPEN LV CHAMPIONSHIPS:  0 (STREAK: 0)',
              'Team up two POKéMON in each knockout round.',
            ],
          },
        },
      ]
    }
    if (scriptId === 'BattleFrontier_BattleDomeLobby_EventScript_RulesBoard') {
      return [
        {
          type: 'message',
          pages: getText(
            dialogues,
            'BattleFrontier_BattleDomeLobby_Text_RulesAreListed',
            playerName,
            [['The BATTLE DOME rules are listed.']],
          ),
        },
        {
          type: 'choice',
          promptPages: getText(
            dialogues,
            'BattleFrontier_BattleDomeLobby_Text_ReadWhichHeading',
            playerName,
            [['Which heading do you want to read?']],
          ),
          cancelIndex: 3,
          options: [
            {
              label: 'MATCHUP',
              reopenParentChoice: true,
              steps: [
                {
                  type: 'message',
                  pages: getText(
                    dialogues,
                    'BattleFrontier_BattleDomeLobby_Text_ExplainMatchupRules',
                    playerName,
                    [['Sixteen TRAINERS are paired in a tournament bracket.']],
                  ),
                },
              ],
            },
            {
              label: 'TOURNEY TREE',
              reopenParentChoice: true,
              steps: [
                {
                  type: 'message',
                  pages: getText(
                    dialogues,
                    'BattleFrontier_BattleDomeLobby_Text_ExplainTourneyTree',
                    playerName,
                    [['Inspect opponents and their battle styles on the Tourney Tree.']],
                  ),
                },
              ],
            },
            {
              label: 'DOUBLE KO',
              reopenParentChoice: true,
              steps: [
                {
                  type: 'message',
                  pages: getText(
                    dialogues,
                    'BattleFrontier_BattleDomeLobby_Text_ExplainDoubleKORules',
                    playerName,
                    [['If both sides faint together, the judges decide the winner.']],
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
  if (npc.scriptId === 'BattleFrontier_BattleDomeLobby_EventScript_SinglesAttendant') {
    return buildDomeAttendantSteps(npc.id, 'singles', dialogues, playerName)
  }
  if (npc.scriptId === 'BattleFrontier_BattleDomeLobby_EventScript_DoublesAttendant') {
    return buildDomeAttendantSteps(npc.id, 'doubles', dialogues, playerName)
  }

  if (npc.id.startsWith('LOCALID_DOME_')) {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'choice',
        promptPages: formatDialoguePages(
          [['The stadium crowd is electric!', 'Would you like to return to the LOBBY?']],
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
                mapId: 'MAP_BATTLE_FRONTIER_BATTLE_DOME_LOBBY',
                x: 11,
                y: 13,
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

export function buildBattleDomeOnEnterSteps(
  mapId: string,
  dialogues: DialogueDatabase | undefined,
  session: DomeSessionView,
  playerName: string,
): ScriptStep[] {
  const db: DialogueDatabase = dialogues ?? { texts: {}, scripts: {} }

  if (mapId === 'MAP_BATTLE_FRONTIER_BATTLE_DOME_CORRIDOR') {
    return [
      { type: 'lockNpcs', npcIds: ['LOCALID_DOME_CORRIDOR_ATTENDANT'] },
      {
        type: 'moveNpc',
        npcId: 'LOCALID_DOME_CORRIDOR_ATTENDANT',
        path: ['left', 'left', 'left', 'up'],
        stepMs: 120,
      },
      { type: 'movePlayer', path: ['up', 'left', 'left', 'left'], stepMs: 120 },
      { type: 'sfx', sound: 'sliding-door' },
      {
        type: 'warp',
        mapId: 'MAP_BATTLE_FRONTIER_BATTLE_DOME_PRE_BATTLE_ROOM',
        x: 5,
        y: 6,
        facing: 'up',
      },
    ]
  }

  if (mapId === 'MAP_BATTLE_FRONTIER_BATTLE_DOME_PRE_BATTLE_ROOM') {
    const bracket = generateDomeBracket(playerName, session.mode, session.levelMode)
    const opp = bracket.entrants[1]
    return [
      { type: 'lockNpcs', npcIds: ['LOCALID_DOME_PRE_BATTLE_ATTENDANT'] },
      { type: 'movePlayer', path: ['up', 'up'], stepMs: 130 },
      {
        type: 'message',
        pages: [
          ...getText(
            db,
            'BattleFrontier_BattleDomePreBattleRoom_Text_ReadyForRound1',
            playerName,
            [['Your Round 1 match is ready!']],
          ),
          ...formatDialoguePages(
            [[`Next opponent: ${opp.trainerClass} ${opp.name}`, `Style: ${opp.style}.`]],
            playerName,
          ),
        ],
      },
      {
        type: 'choice',
        promptPages: formatDialoguePages([['What would you like to do?']], playerName),
        cancelIndex: 2,
        options: [
          {
            label: 'ENTER ARENA',
            steps: [
              {
                type: 'message',
                pages: getText(
                  db,
                  'BattleFrontier_BattleDomePreBattleRoom_Text_RightThisWay',
                  playerName,
                  [['Right this way to the stadium!']],
                ),
              },
              { type: 'sfx', sound: 'sliding-door' },
              {
                type: 'warp',
                mapId: 'MAP_BATTLE_FRONTIER_BATTLE_DOME_BATTLE_ROOM',
                x: 8,
                y: 7,
                facing: 'up',
              },
            ],
          },
          {
            label: 'VIEW TOURNEY TREE',
            reopenParentChoice: true,
            steps: [{ type: 'showTourneyTree', data: bracket }],
          },
          {
            label: 'RETURN TO LOBBY',
            steps: [
              { type: 'sfx', sound: 'exit' },
              {
                type: 'warp',
                mapId: 'MAP_BATTLE_FRONTIER_BATTLE_DOME_LOBBY',
                x: 11,
                y: 13,
                facing: 'down',
              },
            ],
          },
        ],
      },
    ]
  }

  if (mapId === 'MAP_BATTLE_FRONTIER_BATTLE_DOME_BATTLE_ROOM') {
    return [
      { type: 'setNpcVisible', npcId: 'LOCALID_DOME_PLAYER', visible: false },
      { type: 'setPlayerVisible', visible: true },
      { type: 'sfx', sound: 'applause' },
      { type: 'movePlayer', path: ['up'], stepMs: 140 },
      {
        type: 'message',
        pages: [
          ...getText(
            db,
            'BattleFrontier_BattleDomeBattleRoom_Text_PlayerHasEnteredDome',
            playerName,
            [['{PLAYER} has entered the BATTLE DOME!']],
          ),
          ...getText(
            db,
            'BattleFrontier_BattleDomeBattleRoom_Text_PlayerVersusTrainer',
            playerName,
            [['It is {PLAYER} versus DOME ACE TUCKER!']],
            { '{STR_VAR_1}': 'DOME ACE TUCKER' },
          ),
        ],
      },
      {
        type: 'choice',
        promptPages: formatDialoguePages(
          [['The Battle Dome cheers echo across the arena!', 'Return to the LOBBY or look around?']],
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
                mapId: 'MAP_BATTLE_FRONTIER_BATTLE_DOME_LOBBY',
                x: 11,
                y: 13,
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
                  [['Enjoy the stadium view! Talk to any official to return to the LOBBY.']],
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
