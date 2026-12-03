import type { InteractionTarget, ScriptStep } from './npcScripts'
import type { DialogueDatabase } from './types'

const WELCOME_BP_AMOUNT = 3

function getPages(
  dialogues: DialogueDatabase,
  label: string,
  playerName: string,
  strVar1?: string,
): string[][] {
  const raw = dialogues.texts[label]
  if (!raw || raw.length === 0) return [['…']]
  return raw.map((lines) =>
    lines.map((line) => {
      let out = line.replaceAll('{PLAYER}', playerName)
      if (strVar1 !== undefined) {
        out = out.replaceAll('{STR_VAR_1}', strVar1)
      }
      return out
    }),
  )
}

export function buildScottsHouseInteractionSteps(
  target: InteractionTarget,
  dialogues: DialogueDatabase,
  flags: Record<string, boolean>,
  playerName: string,
): ScriptStep[] | null {
  if (target.kind !== 'npc') return null
  const { npc } = target
  if (
    npc.scriptId !== 'BattleFrontier_ScottsHouse_EventScript_Scott' &&
    npc.id !== 'LOCALID_SCOTTS_HOUSE_SCOTT'
  ) {
    return null
  }

  if (!flags['FLAG_SCOTT_GIVES_BATTLE_POINTS']) {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: getPages(
          dialogues,
          'BattleFrontier_ScottsHouse_Text_WelcomeToBattleFrontier',
          playerName,
        ),
      },
      { type: 'delay', durationMs: 260 },
      { type: 'faceAwayPlayer', npcId: npc.id },
      {
        type: 'message',
        pages: getPages(
          dialogues,
          'BattleFrontier_ScottsHouse_Text_HowMuchEffortItTookToMakeReal',
          playerName,
        ),
      },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: getPages(
          dialogues,
          'BattleFrontier_ScottsHouse_Text_HaveThisAsMementoOfOurPathsCrossing',
          playerName,
        ),
      },
      { type: 'adjustBattlePoints', delta: WELCOME_BP_AMOUNT },
      { type: 'sfx', sound: 'select' },
      {
        type: 'message',
        pages: getPages(
          dialogues,
          'BattleFrontier_ScottsHouse_Text_ObtainedXBattlePoints',
          playerName,
          String(WELCOME_BP_AMOUNT),
        ),
      },
      {
        type: 'message',
        pages: getPages(dialogues, 'BattleFrontier_ScottsHouse_Text_ExplainBattlePoints', playerName),
      },
      { type: 'setFlag', flag: 'FLAG_SCOTT_GIVES_BATTLE_POINTS', value: true },
    ]
  }

  return [
    { type: 'lockNpcs', npcIds: [npc.id] },
    { type: 'facePlayer', npcId: npc.id },
    {
      type: 'choice',
      promptPages: getPages(
        dialogues,
        'BattleFrontier_ScottsHouse_Text_ExpectingGreatThings',
        playerName,
      ),
      cancelIndex: 4,
      options: [
        {
          label: 'FRONTIER TIPS',
          reopenParentChoice: true,
          steps: [
            {
              type: 'message',
              pages: getPages(
                dialogues,
                'BattleFrontier_ScottsHouse_Text_WhyIGoSeekingTrainers',
                playerName,
              ),
            },
            {
              type: 'message',
              pages: getPages(
                dialogues,
                'BattleFrontier_ScottsHouse_Text_HaveYouMetFrontierBrain',
                playerName,
              ),
            },
            {
              type: 'message',
              pages: getPages(
                dialogues,
                'BattleFrontier_ScottsHouse_Text_MayFindWildMonsInFrontier',
                playerName,
              ),
            },
          ],
        },
        {
          label: 'SILVER SYMBOLS',
          reopenParentChoice: true,
          steps: [
            {
              type: 'message',
              pages: getPages(
                dialogues,
                'BattleFrontier_ScottsHouse_Text_YouveCollectedAllSilverSymbols',
                playerName,
              ),
            },
            {
              type: 'message',
              pages: getPages(
                dialogues,
                'BattleFrontier_ScottsHouse_Text_SoGladIBroughtYouHere',
                playerName,
              ),
            },
          ],
        },
        {
          label: 'GOLD SYMBOLS',
          reopenParentChoice: true,
          steps: [
            {
              type: 'message',
              pages: getPages(
                dialogues,
                'BattleFrontier_ScottsHouse_Text_YouveCollectedAllGoldSymbols',
                playerName,
              ),
            },
            {
              type: 'message',
              pages: getPages(
                dialogues,
                'BattleFrontier_ScottsHouse_Text_SoGladIBroughtYouHere',
                playerName,
              ),
            },
          ],
        },
        {
          label: 'TOWER SHIELDS',
          reopenParentChoice: true,
          steps: [
            {
              type: 'message',
              pages: getPages(
                dialogues,
                'BattleFrontier_ScottsHouse_Text_Beat50TrainersInARow',
                playerName,
              ),
            },
            {
              type: 'message',
              pages: getPages(
                dialogues,
                'BattleFrontier_ScottsHouse_Text_Beat100TrainersInARow',
                playerName,
              ),
            },
            {
              type: 'message',
              pages: getPages(
                dialogues,
                'BattleFrontier_ScottsHouse_Text_ExpectingToHearEvenGreaterThings',
                playerName,
              ),
            },
          ],
        },
        {
          label: 'EXIT',
          steps: [],
        },
      ],
    },
  ]
}
