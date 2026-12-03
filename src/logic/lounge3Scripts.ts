import type { InteractionTarget, ScriptStep } from './npcScripts'
import type { DialogueDatabase } from './types'

function getPages(dialogues: DialogueDatabase, label: string, playerName: string): string[][] {
  const raw = dialogues.texts[label]
  if (!raw || raw.length === 0) return [['…']]
  return raw.map((lines) => lines.map((l) => l.replaceAll('{PLAYER}', playerName)))
}

export function buildLounge3InteractionSteps(
  target: InteractionTarget,
  dialogues: DialogueDatabase,
  flags: Record<string, boolean>,
  playerName: string,
): ScriptStep[] | null {
  if (target.kind !== 'npc') return null
  const { npc } = target
  const id = npc.scriptId

  if (id === 'BattleFrontier_Lounge3_EventScript_Gambler') {
    if (flags['FLAG_GAMBLER_BET_ACTIVE']) {
      return [
        { type: 'lockNpcs', npcIds: [npc.id] },
        { type: 'facePlayer', npcId: npc.id },
        {
          type: 'message',
          pages: getPages(dialogues, 'BattleFrontier_Lounge3_Text_GetToBattleTowerSingle', playerName),
        },
        { type: 'faceOriginal', npcId: npc.id },
      ]
    }

    const met = Boolean(flags['FLAG_MET_BATTLE_FRONTIER_GAMBLER'])
    const makeBetSteps = (amount: number): ScriptStep[] => [
      { type: 'adjustBattlePoints', delta: -amount },
      { type: 'sfx', sound: 'select' },
      { type: 'setFlag', flag: 'FLAG_MET_BATTLE_FRONTIER_GAMBLER', value: true },
      { type: 'setFlag', flag: 'FLAG_GAMBLER_BET_ACTIVE', value: true },
      {
        type: 'message',
        pages: getPages(dialogues, 'BattleFrontier_Lounge3_Text_ThanksOffYouGo', playerName),
      },
      {
        type: 'message',
        pages: getPages(dialogues, 'BattleFrontier_Lounge3_Text_GetToBattleTowerSingle', playerName),
      },
      { type: 'faceOriginal', npcId: npc.id },
    ]

    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: getPages(
          dialogues,
          met
            ? 'BattleFrontier_Lounge3_Text_Oh'
            : 'BattleFrontier_Lounge3_Text_YouLookToughExplainGambling',
          playerName,
        ),
      },
      {
        type: 'message',
        pages: getPages(
          dialogues,
          'BattleFrontier_Lounge3_Text_ChallengeBattleTowerSingle',
          playerName,
        ),
      },
      {
        type: 'choice',
        promptPages: getPages(
          dialogues,
          'BattleFrontier_Lounge3_Text_HowMuchCanYouSpot',
          playerName,
        ),
        cancelIndex: 3,
        options: [
          { label: '5 BP', steps: makeBetSteps(5) },
          { label: '10 BP', steps: makeBetSteps(10) },
          { label: '15 BP', steps: makeBetSteps(15) },
          {
            label: 'CANCEL',
            steps: [
              {
                type: 'message',
                pages: getPages(dialogues, 'BattleFrontier_Lounge3_Text_NotInterested', playerName),
              },
              { type: 'faceOriginal', npcId: npc.id },
            ],
          },
        ],
      },
    ]
  }

  const faceOrigMap: Record<string, string> = {
    BattleFrontier_Lounge3_EventScript_FatMan: 'BattleFrontier_Lounge3_Text_TrainerGoodButRattled',
    BattleFrontier_Lounge3_EventScript_Woman: 'BattleFrontier_Lounge3_Text_BackedWrongTrainer',
    BattleFrontier_Lounge3_EventScript_PokefanF:
      'BattleFrontier_Lounge3_Text_KnowWinnerWhenISeeOne',
  }
  if (faceOrigMap[id]) {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      { type: 'message', pages: getPages(dialogues, faceOrigMap[id], playerName) },
      { type: 'faceOriginal', npcId: npc.id },
    ]
  }

  if (id === 'BattleFrontier_Lounge3_EventScript_Man') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: getPages(
          dialogues,
          'BattleFrontier_Lounge3_Text_ShouldBeTakingChallenges',
          playerName,
        ),
      },
    ]
  }

  return null
}
