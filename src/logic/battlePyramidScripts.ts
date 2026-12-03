import { cardinalDirectionToExit, generatePyramidFloorLayout } from './battlePyramidFloor'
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

export function buildBattlePyramidInteractionSteps(
  target: InteractionTarget,
  dialogues: DialogueDatabase,
  playerName: string,
): ScriptStep[] | null {
  if (target.kind === 'sign') {
    const scriptId = target.sign.scriptId
    if (scriptId === 'BattleFrontier_BattlePyramidLobby_EventScript_ShowResults') {
      return [
        {
          type: 'showResults',
          card: {
            title: 'BATTLE PYRAMID — QUEST RECORDS',
            modeLabel: 'DARK LABYRINTH EXPEDITION',
            lines: [
              'LV. 50 SUMMITS:   0 (STREAK: 0 FLOORS)',
              'OPEN LV SUMMITS:  0 (STREAK: 0 FLOORS)',
              'Find the glowing blue warp tile to climb toward the summit.',
            ],
          },
        },
      ]
    }
    if (scriptId === 'BattleFrontier_BattlePyramidLobby_EventScript_RulesBoard') {
      return [
        {
          type: 'message',
          pages: getText(
            dialogues,
            'BattleFrontier_BattlePyramidLobby_Text_RulesAreListed',
            playerName,
            [['The BATTLE PYRAMID rules are listed.']],
          ),
        },
        {
          type: 'choice',
          promptPages: formatDialoguePages([['Which heading do you want to read?']], playerName),
          cancelIndex: 3,
          options: [
            {
              label: 'THE PYRAMID',
              reopenParentChoice: true,
              steps: [
                {
                  type: 'message',
                  pages: getText(
                    dialogues,
                    'BattleFrontier_BattlePyramidLobby_Text_ExplainPyramidRules',
                    playerName,
                    [['Explore dark floors using your lantern light to locate the blue warp tile.']],
                  ),
                },
              ],
            },
            {
              label: 'BATTLE BAG',
              reopenParentChoice: true,
              steps: [
                {
                  type: 'message',
                  pages: getText(
                    dialogues,
                    'BattleFrontier_BattlePyramidLobby_Text_ExplainBagRules',
                    playerName,
                    [['Your regular Bag is held safely while you gather items inside the Pyramid.']],
                  ),
                },
              ],
            },
            {
              label: 'DARKNESS',
              reopenParentChoice: true,
              steps: [
                {
                  type: 'message',
                  pages: formatDialoguePages(
                    [['Speaking with explorer guides widens your field of vision across the floor!']],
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

  if (scriptId === 'BattleFrontier_BattlePyramidLobby_EventScript_Attendant') {
    const farewell = getText(
      dialogues,
      'BattleFrontier_BattlePyramidLobby_Text_AwaitFutureChallenge',
      playerName,
      [['We await your future challenge!']],
    )
    const startQuest = (levelMode: 'lv50' | 'open'): ScriptStep[] => [
      {
        type: 'setPyramidSession',
        patch: { levelMode, floor: 1, lightRadius: 4.5, itemsCollected: 0 },
      },
      {
        type: 'message',
        pages: getText(
          dialogues,
          'BattleFrontier_BattlePyramidLobby_Text_ShowYouIntoPyramid',
          playerName,
          [['I will now guide you into the BATTLE PYRAMID!']],
        ),
      },
      { type: 'sfx', sound: 'sliding-door' },
      {
        type: 'warp',
        mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_FLOOR',
        x: 1,
        y: 6,
        facing: 'up',
      },
    ]

    const levelChoice: ScriptStep = {
      type: 'choice',
      promptPages: getText(
        dialogues,
        'BattleFrontier_BattlePyramidLobby_Text_WhichLevelMode',
        playerName,
        [['Which level mode do you wish to enter?']],
      ),
      cancelIndex: 2,
      options: [
        { label: 'LV. 50', steps: startQuest('lv50') },
        { label: 'OPEN LEVEL', steps: startQuest('open') },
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
          'BattleFrontier_BattlePyramidLobby_Text_WelcomeToBattlePyramid',
          playerName,
          [['Welcome to the BATTLE PYRAMID!']],
        ),
      },
      {
        type: 'choice',
        promptPages: getText(
          dialogues,
          'BattleFrontier_BattlePyramidLobby_Text_EmbarkOnChallenge',
          playerName,
          [['Will you embark on a Battle Quest?']],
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
                  'BattleFrontier_BattlePyramidLobby_Text_ExplainBattlePyramid',
                  playerName,
                  [['Conquer the dark labyrinth floors to reach the summit!']],
                ),
              },
            ],
          },
          { label: 'CANCEL', steps: [{ type: 'message', pages: farewell }] },
        ],
      },
    ]
  }

  if (scriptId === 'BattleFrontier_BattlePyramidLobby_EventScript_HintGiver') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: formatDialoguePages(
          [
            ['Fufufu… I sense what awaits inside', 'the BATTLE PYRAMID right now…'],
            ['Keep an eye out for glowing blue warp', 'panels to the northeast of the chamber!'],
          ],
          playerName,
        ),
      },
    ]
  }

  if (
    scriptId === 'BattleFrontier_BattlePyramidFloor_EventScript_Guide1' ||
    scriptId === 'BattleFrontier_BattlePyramidFloor_EventScript_Guide2'
  ) {
    const floor = generatePyramidFloorLayout(1)
    const dir = cardinalDirectionToExit({ x: npc.x, y: npc.y }, floor.exitTile)
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      { type: 'sfx', sound: 'select' },
      { type: 'setPyramidSession', patch: { lightRadiusDelta: 3.0 } },
      {
        type: 'message',
        pages: formatDialoguePages(
          [
            ['Your lantern grew brighter!', `The glowing blue warp panel lies to the ${dir.toUpperCase()}!`],
          ],
          playerName,
        ),
      },
    ]
  }

  if (
    scriptId === 'BattleFrontier_BattlePyramidFloor_EventScript_Item1' ||
    scriptId === 'BattleFrontier_BattlePyramidFloor_EventScript_Item2'
  ) {
    const floor = generatePyramidFloorLayout(1)
    const found = floor.items.find((i) => i.id === npc.id)
    const itemName = found?.itemName ?? 'HYPER POTION'
    return [
      { type: 'sfx', sound: 'ding-dong' },
      { type: 'hideNpc', npcId: npc.id },
      { type: 'setPyramidSession', patch: { itemsCollectedDelta: 1, lightRadiusDelta: 1.2 } },
      {
        type: 'message',
        pages: formatDialoguePages(
          [[`{PLAYER} found a ${itemName}!`, 'Placed it safely in the BATTLE BAG.']],
          playerName,
        ),
      },
    ]
  }

  if (
    scriptId === 'BattleFrontier_BattlePyramidTop_EventScript_Attendant' ||
    npc.id === 'LOCALID_BRANDON'
  ) {
    return buildBattlePyramidCoordEventSteps(
      'BattleFrontier_BattlePyramidTop_EventScript_BattleBrandon',
      dialogues,
      playerName,
    )
  }

  return null
}

export function buildBattlePyramidCoordEventSteps(
  scriptId: string,
  dialogues: DialogueDatabase | undefined,
  playerName: string,
): ScriptStep[] {
  const db: DialogueDatabase = dialogues ?? { texts: {}, scripts: {} }
  if (scriptId === 'BattleFrontier_BattlePyramidTop_EventScript_BattleBrandon') {
    return [
      { type: 'lockNpcs', npcIds: ['LOCALID_BRANDON'] },
      {
        type: 'message',
        pages: [
          ...getText(
            db,
            'BattleFrontier_BattlePyramidTop_Text_ExplorationsAreGrandestAdventure',
            playerName,
            [['Young explorer! Explorations are the grandest of adventures!']],
          ),
          ...getText(
            db,
            'BattleFrontier_BattlePyramidTop_Text_ImPyramidKingBrandon',
            playerName,
            [['I am the PYRAMID KING, BRANDON!']],
          ),
        ],
      },
      {
        type: 'choice',
        promptPages: formatDialoguePages(
          [['You conquered the summit of the BATTLE PYRAMID!', 'Return to the LOBBY or look around?']],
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
                mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_LOBBY',
                x: 7,
                y: 14,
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
                  [['Enjoy the summit view! Talk to BRANDON or the attendant to return.']],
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
