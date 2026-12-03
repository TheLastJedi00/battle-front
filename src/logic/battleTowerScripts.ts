import {
  formatDialoguePages,
  type InteractionTarget,
  type ScriptStep,
  type TowerSessionPatch,
} from './npcScripts'
import type { DialogueDatabase } from './types'

function getText(
  dialogues: DialogueDatabase,
  label: string,
  playerName: string,
  fallback: string[][],
): string[][] {
  const raw = dialogues.texts[label]
  if (!raw || raw.length === 0) return formatDialoguePages(fallback, playerName)
  return formatDialoguePages(raw, playerName)
}

type CounterConfig = {
  mode: NonNullable<TowerSessionPatch['mode']>
  welcomeLabel: string
  takeLabel: string
  explainLabel: string
}

const COUNTER_CONFIGS: Record<string, CounterConfig> = {
  BattleFrontier_BattleTowerLobby_EventScript_SinglesAttendant: {
    mode: 'singles',
    welcomeLabel: 'BattleFrontier_BattleTowerLobby_Text_WelcomSingleBattle',
    takeLabel: 'BattleFrontier_BattleTowerLobby_Text_TakeSinglesChallenge',
    explainLabel: 'BattleFrontier_BattleTowerLobby_Text_ExplainSinglesChallenge',
  },
  BattleFrontier_BattleTowerLobby_EventScript_DoublesAttendant: {
    mode: 'doubles',
    welcomeLabel: 'BattleFrontier_BattleTowerLobby_Text_WelcomeDoubleBattle',
    takeLabel: 'BattleFrontier_BattleTowerLobby_Text_TakeDoublesChallenge',
    explainLabel: 'BattleFrontier_BattleTowerLobby_Text_ExplainDoublesChallenge',
  },
  BattleFrontier_BattleTowerLobby_EventScript_MultisAttendant: {
    mode: 'multis',
    welcomeLabel: 'BattleFrontier_BattleTowerLobby_Text_WelcomeMultiBattle',
    takeLabel: 'BattleFrontier_BattleTowerLobby_Text_TakeMultisChallenge',
    explainLabel: 'BattleFrontier_BattleTowerLobby_Text_ExplainMultisChallenge',
  },
  BattleFrontier_BattleTowerLobby_EventScript_LinkMultisAttendant: {
    mode: 'link-multis',
    welcomeLabel: 'BattleFrontier_BattleTowerLobby_Text_WelcomeLinkMultiBattle',
    takeLabel: 'BattleFrontier_BattleTowerLobby_Text_TakeLinkMultisChallenge',
    explainLabel: 'BattleFrontier_BattleTowerLobby_Text_ExplainLinkMultisChallenge',
  },
}

const RESULTS_CONFIGS: Record<string, { title: string; modeLabel: string; note: string }> = {
  BattleFrontier_BattleTowerLobby_EventScript_ShowSinglesResults: {
    title: 'BATTLE TOWER — SINGLES',
    modeLabel: 'SINGLE BATTLE ROOMS',
    note: 'Consecutive wins in Single Battles (Lv. 50 & Open Level).',
  },
  BattleFrontier_BattleTowerLobby_EventScript_ShowDoublesResults: {
    title: 'BATTLE TOWER — DOUBLES',
    modeLabel: 'DOUBLE BATTLE ROOMS',
    note: 'Consecutive wins in Double Battles (Lv. 50 & Open Level).',
  },
  BattleFrontier_BattleTowerLobby_EventScript_ShowMultisResults: {
    title: 'BATTLE TOWER — MULTIS',
    modeLabel: 'MULTI BATTLE ROOMS (SALON)',
    note: 'Consecutive wins teamed up with a Battle Salon partner.',
  },
  BattleFrontier_BattleTowerLobby_EventScript_ShowLinkMultisResults: {
    title: 'BATTLE TOWER — LINK MULTIS',
    modeLabel: 'LINK MULTI BATTLE ROOMS',
    note: 'Consecutive wins teamed up with a Link Cable friend.',
  },
}

function buildAttendantSteps(
  npcId: string,
  cfg: CounterConfig,
  dialogues: DialogueDatabase,
  playerName: string,
): ScriptStep[] {
  const farewellPages = getText(
    dialogues,
    'BattleFrontier_BattleTowerLobby_Text_LookForwardToAnotherChallenge',
    playerName,
    [['We look forward to seeing you on', 'another challenge!']],
  )

  const startElevatorSteps = (levelMode: 'lv50' | 'open'): ScriptStep[] => [
    {
      type: 'setTowerSession',
      patch: {
        mode: cfg.mode,
        levelMode,
        chosenPartnerId: null,
        partnerSpriteKey: null,
        partnerName: null,
        partnerClass: null,
        floor: 1,
      },
    },
    {
      type: 'message',
      pages: getText(
        dialogues,
        'BattleFrontier_BattleTowerLobby_Text_ShowYouToBattleRoom',
        playerName,
        [['Right this way to the BATTLE ROOM!']],
      ),
    },
    { type: 'sfx', sound: 'sliding-door' },
    {
      type: 'warp',
      mapId: 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_ELEVATOR',
      x: 1,
      y: 6,
      facing: 'up',
    },
  ]

  const levelChoiceStep: ScriptStep = {
    type: 'choice',
    promptPages: getText(
      dialogues,
      'BattleFrontier_BattleTowerLobby_Text_WhichLevelMode',
      playerName,
      [['Please choose the level mode', 'you wish to enter.']],
    ),
    cancelIndex: 2,
    options: [
      { label: 'LV. 50', steps: startElevatorSteps('lv50') },
      { label: 'OPEN LEVEL', steps: startElevatorSteps('open') },
      { label: 'CANCEL', steps: [{ type: 'message', pages: farewellPages }] },
    ],
  }

  return [
    { type: 'lockNpcs', npcIds: [npcId] },
    { type: 'facePlayer', npcId },
    {
      type: 'message',
      pages: getText(dialogues, cfg.welcomeLabel, playerName, [['Welcome to the BATTLE TOWER!']]),
    },
    {
      type: 'choice',
      promptPages: getText(dialogues, cfg.takeLabel, playerName, [
        ['Would you like to take a challenge?'],
      ]),
      cancelIndex: 2,
      options: [
        { label: 'CHALLENGE', steps: [levelChoiceStep] },
        {
          label: 'INFO',
          reopenParentChoice: true,
          steps: [
            {
              type: 'message',
              pages: getText(dialogues, cfg.explainLabel, playerName, [
                ['Win seven matches in a row to complete a set!'],
              ]),
            },
          ],
        },
        { label: 'CANCEL', steps: [{ type: 'message', pages: farewellPages }] },
      ],
    },
  ]
}

function buildRulesBoardSteps(dialogues: DialogueDatabase, playerName: string): ScriptStep[] {
  return [
    {
      type: 'message',
      pages: getText(
        dialogues,
        'BattleFrontier_BattleTowerLobby_Text_RulesAreListed',
        playerName,
        [['The BATTLE TOWER rules are listed.']],
      ),
    },
    {
      type: 'choice',
      promptPages: getText(
        dialogues,
        'BattleFrontier_BattleTowerLobby_Text_ReadWhichHeading',
        playerName,
        [['Which heading do you want to read?']],
      ),
      cancelIndex: 4,
      options: [
        {
          label: 'BATTLE TOWER',
          reopenParentChoice: true,
          steps: [
            {
              type: 'message',
              pages: getText(
                dialogues,
                'BattleFrontier_BattleTowerLobby_Text_ExplainTowerRules',
                playerName,
                [['The BATTLE TOWER is a facility where you battle seven TRAINERS in a row.']],
              ),
            },
          ],
        },
        {
          label: 'POKéMON',
          reopenParentChoice: true,
          steps: [
            {
              type: 'message',
              pages: getText(
                dialogues,
                'BattleFrontier_BattleTowerLobby_Text_ExplainMonRules',
                playerName,
                [['You may not enter duplicate POKéMON or identical held items.']],
              ),
            },
          ],
        },
        {
          label: 'BATTLE SALON',
          reopenParentChoice: true,
          steps: [
            {
              type: 'message',
              pages: getText(
                dialogues,
                'BattleFrontier_BattleTowerLobby_Text_ExplainSalonRules',
                playerName,
                [['Choose an AI partner TRAINER in the BATTLE SALON for Multi Battles.']],
              ),
            },
          ],
        },
        {
          label: 'MULTI LINK',
          reopenParentChoice: true,
          steps: [
            {
              type: 'message',
              pages: getText(
                dialogues,
                'BattleFrontier_BattleTowerLobby_Text_ExplainMultiLinkRules',
                playerName,
                [['Team up with a friend via Link Cable to challenge Multi Battle Rooms.']],
              ),
            },
          ],
        },
        { label: 'EXIT', steps: [] },
      ],
    },
  ]
}

export function buildBattleTowerInteractionSteps(
  target: InteractionTarget,
  dialogues: DialogueDatabase,
  playerName: string,
): ScriptStep[] | null {
  if (target.kind === 'sign') {
    const scriptId = target.sign.scriptId
    if (scriptId === 'BattleFrontier_BattleTowerLobby_EventScript_RulesBoard') {
      return buildRulesBoardSteps(dialogues, playerName)
    }
    const resCfg = RESULTS_CONFIGS[scriptId]
    if (resCfg) {
      return [
        {
          type: 'showResults',
          card: {
            title: resCfg.title,
            modeLabel: resCfg.modeLabel,
            lines: [
              'LV. 50 RECORD:   0 WINS (CURRENT: 0)',
              'OPEN LV RECORD:  0 WINS (CURRENT: 0)',
              resCfg.note,
            ],
          },
        },
      ]
    }
    return null
  }

  const { npc } = target
  const scriptId = npc.scriptId

  const counterCfg = COUNTER_CONFIGS[scriptId]
  if (counterCfg) {
    return buildAttendantSteps(npc.id, counterCfg, dialogues, playerName)
  }

  if (scriptId === 'BattleFrontier_BattleTowerLobby_EventScript_FeelingsMan') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'choice',
        promptPages: getText(
          dialogues,
          'BattleFrontier_BattleTowerLobby_Text_DescribeFeelingsAboutBattleTower',
          playerName,
          [['How would you describe your feelings', 'about the BATTLE TOWER?']],
        ),
        cancelIndex: 2,
        options: [
          {
            label: 'FIRED UP!',
            steps: [
              {
                type: 'message',
                pages: getText(
                  dialogues,
                  'BattleFrontier_BattleTowerLobby_Text_ThatsHowYouFeel',
                  playerName,
                  [["So that's how you feel!", 'Give it everything you have!']],
                ),
              },
            ],
          },
          {
            label: 'A LITTLE NERVOUS',
            steps: [
              {
                type: 'message',
                pages: getText(
                  dialogues,
                  'BattleFrontier_BattleTowerLobby_Text_ThatsHowYouFeel',
                  playerName,
                  [["That's totally natural!", 'Even Salon Maiden ANABEL started somewhere.']],
                ),
              },
            ],
          },
          {
            label: 'NOT SURE',
            steps: [
              {
                type: 'message',
                pages: getText(
                  dialogues,
                  'BattleFrontier_BattleTowerLobby_Text_DontThinkMuchAboutIt',
                  playerName,
                  [["Oh, don't think too hard about it.", 'Just enjoy the BATTLE TOWER!']],
                ),
              },
            ],
          },
        ],
      },
    ]
  }

  if (scriptId === 'BattleFrontier_BattleTowerLobby_EventScript_Reporter') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: formatDialoguePages(
          [
            ['Hello there, {PLAYER}!', 'I am interviewing challengers here'],
            ['at the BATTLE TOWER for', 'HOENN TV!'],
            ['Everyone is talking about the', 'amazing battles happening upstairs!'],
          ],
          playerName,
        ),
      },
    ]
  }

  if (scriptId === 'BattleFrontier_BattleTowerLobby_EventScript_Apprentice') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: formatDialoguePages(
          [
            ['Excuse me, {PLAYER}!', 'I heard you are an awesome TRAINER!'],
            ['Please let me be your apprentice', 'here at the BATTLE TOWER someday!'],
          ],
          playerName,
        ),
      },
    ]
  }

  return null
}
