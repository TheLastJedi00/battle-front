import {
  formatDialoguePages,
  type InteractionTarget,
  type ScriptStep,
  type TowerSessionPatch,
} from './npcScripts'
import type { DialogueDatabase } from './types'

export type TowerSessionView = {
  mode: 'singles' | 'doubles' | 'multis' | 'link-multis'
  levelMode: 'lv50' | 'open'
  chosenPartnerId: string | null
  partnerSpriteKey: string | null
  partnerName: string | null
  partnerClass: string | null
  floor: number
}

export type TowerPartnerInfo = {
  id: string
  slotIndex: number
  scriptId: string
  name: string
  trainerClass: string
  spriteKey: string
  pokemon: [string, string]
  moves: [string, string]
  mentor: string
  introTextLabel: string
  mon1TextLabel: string
  mon2TextLabel: string
  acceptTextLabel: string
  rejectTextLabel: string
}

export const TOWER_PARTNERS: TowerPartnerInfo[] = [
  {
    id: 'Partner1',
    slotIndex: 0,
    scriptId: 'BattleFrontier_BattleTowerMultiPartnerRoom_EventScript_Partner1',
    name: 'SAWYER',
    trainerClass: 'HIKER',
    spriteKey: 'hiker',
    pokemon: ['ARMALDO', 'AGGRON'],
    moves: ['ROCK BLAST', 'IRON TAIL'],
    mentor: 'ANABEL',
    introTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice1Intro',
    mon1TextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice1Mon1',
    mon2TextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice1Mon2Ask',
    acceptTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice1Accept',
    rejectTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice1Reject',
  },
  {
    id: 'Partner2',
    slotIndex: 1,
    scriptId: 'BattleFrontier_BattleTowerMultiPartnerRoom_EventScript_Partner2',
    name: 'LACEY',
    trainerClass: 'LASS',
    spriteKey: 'lass',
    pokemon: ['ALTARIA', 'MILOTIC'],
    moves: ['DRAGON CLAW', 'SURF'],
    mentor: 'ANABEL',
    introTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice2Intro',
    mon1TextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice2Mon1',
    mon2TextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice2Mon2Ask',
    acceptTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice2Accept',
    rejectTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice2Reject',
  },
  {
    id: 'Partner3',
    slotIndex: 2,
    scriptId: 'BattleFrontier_BattleTowerMultiPartnerRoom_EventScript_Partner3',
    name: 'KALEB',
    trainerClass: 'PSYCHIC',
    spriteKey: 'psychic_m',
    pokemon: ['ALAKAZAM', 'GARDEVOIR'],
    moves: ['PSYCHIC', 'THUNDERBOLT'],
    mentor: 'ANABEL',
    introTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice3Intro',
    mon1TextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice3Mon1',
    mon2TextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice3Mon2Ask',
    acceptTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice3Accept',
    rejectTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice3Reject',
  },
  {
    id: 'Partner4',
    slotIndex: 3,
    scriptId: 'BattleFrontier_BattleTowerMultiPartnerRoom_EventScript_Partner4',
    name: 'RAVEN',
    trainerClass: 'HEX MANIAC',
    spriteKey: 'hex_maniac',
    pokemon: ['GENGAR', 'DUSCLOPS'],
    moves: ['SHADOW BALL', 'WILL-O-WISP'],
    mentor: 'ANABEL',
    introTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice4Intro',
    mon1TextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice4Mon1',
    mon2TextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice4Mon2Ask',
    acceptTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice4Accept',
    rejectTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice4Reject',
  },
  {
    id: 'Partner5',
    slotIndex: 4,
    scriptId: 'BattleFrontier_BattleTowerMultiPartnerRoom_EventScript_Partner5',
    name: 'KENJI',
    trainerClass: 'BLACK BELT',
    spriteKey: 'black_belt',
    pokemon: ['MACHAMP', 'HERACROSS'],
    moves: ['CROSS CHOP', 'MEGAHORN'],
    mentor: 'ANABEL',
    introTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice5Intro',
    mon1TextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice5Mon1',
    mon2TextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice5Mon2Ask',
    acceptTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice5Accept',
    rejectTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice5Reject',
  },
  {
    id: 'Partner6',
    slotIndex: 5,
    scriptId: 'BattleFrontier_BattleTowerMultiPartnerRoom_EventScript_Partner6',
    name: 'VALERIE',
    trainerClass: 'BEAUTY',
    spriteKey: 'beauty',
    pokemon: ['SALAMENCE', 'FLYGON'],
    moves: ['FLAMETHROWER', 'EARTHQUAKE'],
    mentor: 'ANABEL',
    introTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice6Intro',
    mon1TextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice6Mon1',
    mon2TextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice6Mon2Ask',
    acceptTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice6Accept',
    rejectTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice6Reject',
  },
  {
    id: 'Partner7',
    slotIndex: 6,
    scriptId: 'BattleFrontier_BattleTowerMultiPartnerRoom_EventScript_Partner7',
    name: 'ARTHUR',
    trainerClass: 'GENTLEMAN',
    spriteKey: 'gentleman',
    pokemon: ['METAGROSS', 'SNORLAX'],
    moves: ['METEOR MASH', 'BODY SLAM'],
    mentor: 'ANABEL',
    introTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice7Intro',
    mon1TextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice7Mon1',
    mon2TextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice7Mon2Ask',
    acceptTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice7Accept',
    rejectTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice7Reject',
  },
  {
    id: 'Partner8',
    slotIndex: 7,
    scriptId: 'BattleFrontier_BattleTowerMultiPartnerRoom_EventScript_Partner8',
    name: 'BRYCE',
    trainerClass: 'YOUNGSTER',
    spriteKey: 'youngster',
    pokemon: ['SCEPTILE', 'SWAMPERT'],
    moves: ['LEAF BLADE', 'MUDDY WATER'],
    mentor: 'ANABEL',
    introTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice8Intro',
    mon1TextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice8Mon1',
    mon2TextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice8Mon2Ask',
    acceptTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice8Accept',
    rejectTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice8Reject',
  },
]

const PARTNER_BY_SCRIPT = new Map(TOWER_PARTNERS.map((p) => [p.scriptId, p]))

function substituteVars(pages: string[][], vars: Record<string, string>): string[][] {
  return pages.map((lines) =>
    lines.map((line) => {
      let out = line
      for (const [token, val] of Object.entries(vars)) {
        out = out.split(token).join(val)
      }
      return out
    }),
  )
}

function getText(
  dialogues: DialogueDatabase,
  label: string,
  playerName: string,
  fallback: string[][],
  vars?: Record<string, string>,
): string[][] {
  const raw = dialogues.texts[label]
  const base = !raw || raw.length === 0 ? fallback : raw
  const formatted = formatDialoguePages(base, playerName)
  return vars ? substituteVars(formatted, vars) : formatted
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

  // Multi Partner Room — 8 Partner Trainers
  const partner = PARTNER_BY_SCRIPT.get(scriptId)
  if (partner) {
    const introPages = getText(
      dialogues,
      partner.introTextLabel,
      playerName,
      [[`Hi! I'm ${partner.trainerClass} ${partner.name}!`]],
      {
        '{STR_VAR_1}': partner.mentor,
        '{STR_VAR_2}': String(partner.slotIndex + 1),
        '{STR_VAR_3}': `${partner.trainerClass} ${partner.name}`,
      },
    )
    const mon1Pages = getText(
      dialogues,
      partner.mon1TextLabel,
      playerName,
      [[`I brought ${partner.pokemon[0]} with ${partner.moves[0]} and`]],
      {
        '{STR_VAR_1}': partner.moves[0],
        '{STR_VAR_2}': partner.pokemon[0],
        '{STR_VAR_3}': partner.mentor,
      },
    )
    const mon2Pages = getText(
      dialogues,
      partner.mon2TextLabel,
      playerName,
      [[`${partner.pokemon[1]} with ${partner.moves[1]}.`, 'Will you team up with me?']],
      {
        '{STR_VAR_1}': partner.moves[1],
        '{STR_VAR_2}': partner.pokemon[1],
        '{STR_VAR_3}': partner.mentor,
      },
    )
    const acceptPages = getText(dialogues, partner.acceptTextLabel, playerName, [
      ['Awesome! Let us go register right away!'],
    ])
    const rejectPages = getText(dialogues, partner.rejectTextLabel, playerName, [
      ['Oh, maybe next time then!'],
    ])
    const thankYouPages = getText(
      dialogues,
      'BattleFrontier_BattleTowerMultiPartnerRoom_Text_ThankYouForChoosingPartner',
      playerName,
      [['Thank you for choosing a partner.', 'I will now show you to the MULTI BATTLE ROOM.']],
    )

    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      { type: 'message', pages: [...introPages, ...mon1Pages] },
      {
        type: 'choice',
        promptPages: mon2Pages,
        cancelIndex: 1,
        options: [
          {
            label: 'YES',
            steps: [
              { type: 'message', pages: acceptPages },
              {
                type: 'setTowerSession',
                patch: {
                  chosenPartnerId: partner.id,
                  partnerSpriteKey: partner.spriteKey,
                  partnerName: partner.name,
                  partnerClass: partner.trainerClass,
                },
              },
              { type: 'message', pages: thankYouPages },
              { type: 'sfx', sound: 'sliding-door' },
              {
                type: 'warp',
                mapId: 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_ELEVATOR',
                x: 1,
                y: 6,
                facing: 'up',
              },
            ],
          },
          {
            label: 'NO',
            steps: [{ type: 'message', pages: rejectPages }],
          },
        ],
      },
    ]
  }

  // Multi Partner Room — Attendant
  if (scriptId === 'BattleFrontier_BattleTowerMultiPartnerRoom_EventScript_Attendant') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'choice',
        promptPages: getText(
          dialogues,
          'BattleFrontier_BattleTowerMultiPartnerRoom_Text_QuitLookingForPartner',
          playerName,
          [['Would you like to quit looking', 'for a partner?']],
        ),
        cancelIndex: 1,
        options: [
          {
            label: 'YES',
            steps: [
              {
                type: 'setTowerSession',
                patch: {
                  chosenPartnerId: null,
                  partnerSpriteKey: null,
                  partnerName: null,
                  partnerClass: null,
                },
              },
              { type: 'sfx', sound: 'exit' },
              {
                type: 'warp',
                mapId: 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY',
                x: 12,
                y: 7,
                facing: 'down',
              },
            ],
          },
          {
            label: 'NO',
            steps: [
              {
                type: 'message',
                pages: getText(
                  dialogues,
                  'BattleFrontier_BattleTowerMultiPartnerRoom_Text_PleaseFindPartner2',
                  playerName,
                  [['Please find a partner from out of', 'the TRAINERS gathered here.']],
                ),
              },
            ],
          },
        ],
      },
    ]
  }

  // Battle Room / Multi Battle Room NPCs when player chose "LOOK AROUND"
  if (
    npc.id.startsWith('LOCALID_TOWER_BATTLE_') ||
    npc.id.startsWith('LOCALID_TOWER_MULTI_BATTLE_')
  ) {
    const isOpponent = npc.id.includes('OPPONENT')
    const isPartner = npc.id.includes('PARTNER')
    const promptLines = isOpponent
      ? [['I am ready whenever you are!', 'Would you like to return to the LOBBY?']]
      : isPartner
        ? [['Our tag team is ready to shine!', 'Would you like to return to the LOBBY?']]
        : [['Are you ready to return to the', 'BATTLE TOWER LOBBY?']]

    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'choice',
        promptPages: formatDialoguePages(promptLines, playerName),
        cancelIndex: 1,
        options: [
          {
            label: 'RETURN TO LOBBY',
            steps: [
              { type: 'sfx', sound: 'sliding-door' },
              {
                type: 'warp',
                mapId: 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY',
                x: 12,
                y: 7,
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

function buildReturnToLobbyChoice(playerName: string): ScriptStep {
  return {
    type: 'choice',
    promptPages: formatDialoguePages(
      [['The challenger stands ready!', 'Would you like to return to the LOBBY?']],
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
            mapId: 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY',
            x: 12,
            y: 7,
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
              [['Feel free to look around the BATTLE ROOM.', 'Talk to any attendant to return to the LOBBY.']],
              playerName,
            ),
          },
        ],
      },
    ],
  }
}

export function buildBattleTowerOnEnterSteps(
  mapId: string,
  dialogues: DialogueDatabase | undefined,
  session: TowerSessionView,
  playerName: string,
): ScriptStep[] {
  const db: DialogueDatabase = dialogues ?? { texts: {}, scripts: {} }

  if (mapId === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_ELEVATOR') {
    const destWarp: ScriptStep =
      session.mode === 'multis' && !session.chosenPartnerId
        ? {
            type: 'warp',
            mapId: 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_PARTNER_ROOM',
            x: 10,
            y: 2,
            facing: 'down',
          }
        : session.mode === 'multis' || session.mode === 'link-multis'
          ? {
              type: 'warp',
              mapId: 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_CORRIDOR',
              x: 7,
              y: 2,
              facing: 'up',
            }
          : {
              type: 'warp',
              mapId: 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_CORRIDOR',
              x: 8,
              y: 2,
              facing: 'right',
            }

    return [
      { type: 'lockNpcs', npcIds: ['LOCALID_TOWER_ELEVATOR_ATTENDANT'] },
      {
        type: 'moveNpc',
        npcId: 'LOCALID_TOWER_ELEVATOR_ATTENDANT',
        path: ['up', 'up', 'right'],
        stepMs: 130,
      },
      { type: 'movePlayer', path: ['up', 'up'], stepMs: 130 },
      { type: 'sfx', sound: 'elevator' },
      { type: 'cameraShake', intensity: 0.055, durationMs: 750 },
      { type: 'sfx', sound: 'ding-dong' },
      { type: 'delay', durationMs: 260 },
      { type: 'movePlayer', path: ['down', 'down'], stepMs: 130 },
      { type: 'sfx', sound: 'sliding-door' },
      destWarp,
    ]
  }

  if (mapId === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_CORRIDOR') {
    return [
      { type: 'lockNpcs', npcIds: ['LOCALID_TOWER_CORRIDOR_ATTENDANT'] },
      {
        type: 'moveNpc',
        npcId: 'LOCALID_TOWER_CORRIDOR_ATTENDANT',
        path: ['right', 'right', 'right'],
        stepMs: 135,
      },
      { type: 'movePlayer', path: ['right', 'right', 'right'], stepMs: 135 },
      { type: 'sfx', sound: 'sliding-door' },
      {
        type: 'warp',
        mapId: 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_BATTLE_ROOM',
        x: 5,
        y: 7,
        facing: 'up',
      },
    ]
  }

  if (mapId === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_BATTLE_ROOM') {
    const modeTitle = session.mode === 'doubles' ? 'DOUBLE BATTLE ROOM' : 'SINGLE BATTLE ROOM'
    const lvTitle = session.levelMode === 'open' ? 'OPEN LEVEL' : 'LV. 50'
    const readyPages = getText(
      db,
      'BattleFrontier_BattleTowerBattleRoom_Text_ReadyForOpponent',
      playerName,
      [['Are you ready for your opponent?']],
    )

    return [
      { type: 'lockNpcs', npcIds: ['LOCALID_TOWER_BATTLE_OPPONENT'] },
      { type: 'movePlayer', path: ['up', 'up'], stepMs: 140 },
      {
        type: 'moveNpc',
        npcId: 'LOCALID_TOWER_BATTLE_OPPONENT',
        path: ['down', 'down'],
        stepMs: 140,
      },
      {
        type: 'message',
        pages: [
          ...formatDialoguePages(
            [[`Welcome to the ${modeTitle}`, `(${lvTitle} — Match #1)!`]],
            playerName,
          ),
          ...readyPages,
        ],
      },
      buildReturnToLobbyChoice(playerName),
    ]
  }

  if (mapId === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_PARTNER_ROOM') {
    return [
      { type: 'lockNpcs', npcIds: ['LOCALID_TOWER_PARTNER_ROOM_ATTENDANT'] },
      { type: 'movePlayer', path: ['down', 'down'], stepMs: 135 },
      {
        type: 'message',
        pages: getText(
          db,
          'BattleFrontier_BattleTowerMultiPartnerRoom_Text_PleaseFindPartner',
          playerName,
          [['Please find a partner from out of', 'the TRAINERS gathered here.']],
        ),
      },
    ]
  }

  if (mapId === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_CORRIDOR') {
    return [
      {
        type: 'lockNpcs',
        npcIds: [
          'LOCALID_TOWER_MULTI_CORRIDOR_PLAYER',
          'LOCALID_TOWER_MULTI_CORRIDOR_PARTNER',
          'LOCALID_TOWER_MULTI_CORRIDOR_ATTENDANT_1',
          'LOCALID_TOWER_MULTI_CORRIDOR_ATTENDANT_2',
        ],
      },
      { type: 'setPlayerVisible', visible: false },
      {
        type: 'moveNpc',
        npcId: 'LOCALID_TOWER_MULTI_CORRIDOR_PLAYER',
        path: ['down', 'right', 'right', 'right', 'right', 'right', 'right', 'up'],
        stepMs: 95,
      },
      {
        type: 'moveNpc',
        npcId: 'LOCALID_TOWER_MULTI_CORRIDOR_PARTNER',
        path: ['down', 'left', 'left', 'left', 'left', 'left', 'left', 'up'],
        stepMs: 95,
      },
      { type: 'sfx', sound: 'sliding-door' },
      { type: 'setPlayerVisible', visible: true },
      {
        type: 'warp',
        mapId: 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_BATTLE_ROOM',
        x: 4,
        y: 6,
        facing: 'up',
      },
    ]
  }

  if (mapId === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_BATTLE_ROOM') {
    const partnerLabel =
      session.partnerClass && session.partnerName
        ? `${session.partnerClass} ${session.partnerName}`
        : 'your BATTLE SALON partner'
    const lvTitle = session.levelMode === 'open' ? 'OPEN LEVEL' : 'LV. 50'

    return [
      {
        type: 'lockNpcs',
        npcIds: [
          'LOCALID_TOWER_MULTI_BATTLE_OPPONENT_1',
          'LOCALID_TOWER_MULTI_BATTLE_OPPONENT_2',
          'LOCALID_TOWER_MULTI_BATTLE_PARTNER',
        ],
      },
      { type: 'setNpcVisible', npcId: 'LOCALID_TOWER_MULTI_BATTLE_PLAYER', visible: false },
      { type: 'setPlayerVisible', visible: true },
      {
        type: 'moveNpc',
        npcId: 'LOCALID_TOWER_MULTI_BATTLE_PARTNER',
        path: ['up', 'up'],
        stepMs: 130,
      },
      {
        type: 'moveNpc',
        npcId: 'LOCALID_TOWER_MULTI_BATTLE_OPPONENT_1',
        path: ['down', 'down'],
        stepMs: 120,
      },
      {
        type: 'moveNpc',
        npcId: 'LOCALID_TOWER_MULTI_BATTLE_OPPONENT_2',
        path: ['down', 'down'],
        stepMs: 120,
      },
      {
        type: 'message',
        pages: formatDialoguePages(
          [
            [`Welcome to the MULTI BATTLE ROOM`, `(${lvTitle})!`],
            [`{PLAYER} and ${partnerLabel}`, 'step onto the court together!'],
          ],
          playerName,
        ),
      },
      buildReturnToLobbyChoice(playerName),
    ]
  }

  return []
}
