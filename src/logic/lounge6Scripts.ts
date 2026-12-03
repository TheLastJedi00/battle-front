import type { InteractionTarget, ScriptStep } from './npcScripts'
import type { DialogueDatabase } from './types'

function getTradePages(
  dialogues: DialogueDatabase,
  label: string,
  playerName: string,
): string[][] {
  const raw = dialogues.texts[label]
  if (!raw || raw.length === 0) return [['…']]
  return raw.map((lines) =>
    lines.map((line) =>
      line
        .replaceAll('{PLAYER}', playerName)
        .replaceAll('{STR_VAR_1}', 'SKITTY')
        .replaceAll('{STR_VAR_2}', 'MEOWTH'),
    ),
  )
}

export function buildLounge6InteractionSteps(
  target: InteractionTarget,
  dialogues: DialogueDatabase,
  flags: Record<string, boolean>,
  playerName: string,
): ScriptStep[] | null {
  if (target.kind !== 'npc') return null
  const { npc } = target
  if (npc.scriptId !== 'BattleFrontier_Lounge6_EventScript_Trader') return null

  if (flags['FLAG_BATTLE_FRONTIER_TRADE_DONE']) {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: getTradePages(
          dialogues,
          'BattleFrontier_Lounge6_Text_SkittySoMuchCuterThanImagined',
          playerName,
        ),
      },
    ]
  }

  return [
    { type: 'lockNpcs', npcIds: [npc.id] },
    { type: 'facePlayer', npcId: npc.id },
    {
      type: 'choice',
      promptPages: getTradePages(
        dialogues,
        'BattleFrontier_Lounge6_Text_WouldYouLikeToTrade',
        playerName,
      ),
      cancelIndex: 1,
      options: [
        {
          label: 'YES',
          steps: [
            { type: 'sfx', sound: 'select' },
            {
              type: 'message',
              pages: [
                [`${playerName} traded SKITTY`, 'for MEOWOW (MEOWTH)!'],
                ['Take good care of MEOWOW!'],
              ],
            },
            { type: 'sfx', sound: 'meowth-cry' },
            { type: 'setFlag', flag: 'FLAG_BATTLE_FRONTIER_TRADE_DONE', value: true },
            {
              type: 'message',
              pages: getTradePages(
                dialogues,
                'BattleFrontier_Lounge6_Text_PromiseIllBeGoodToIt',
                playerName,
              ),
            },
          ],
        },
        {
          label: 'NO',
          steps: [
            {
              type: 'message',
              pages: getTradePages(
                dialogues,
                'BattleFrontier_Lounge6_Text_WellThatsFineToo',
                playerName,
              ),
            },
          ],
        },
      ],
    },
  ]
}
