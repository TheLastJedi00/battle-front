import type { InteractionTarget, ScriptStep } from './npcScripts'
import type { DialogueDatabase } from './types'

export type PokemonNature =
  | 'Hardy'
  | 'Lonely'
  | 'Brave'
  | 'Adamant'
  | 'Naughty'
  | 'Bold'
  | 'Docile'
  | 'Relaxed'
  | 'Impish'
  | 'Lax'
  | 'Timid'
  | 'Hasty'
  | 'Serious'
  | 'Jolly'
  | 'Naive'
  | 'Modest'
  | 'Mild'
  | 'Quiet'
  | 'Bashful'
  | 'Rash'
  | 'Calm'
  | 'Gentle'
  | 'Sassy'
  | 'Careful'
  | 'Quirky'

// Exact Emerald sBattlePalaceNatureToMoveGroupLikelihood mapping (high HP / low HP dominant move group)
export const BATTLE_PALACE_NATURE_TEXT: Record<PokemonNature, string> = {
  Hardy: 'BattleFrontier_Lounge5_Text_NatureGirlAttackHighAttackLow',
  Lonely: 'BattleFrontier_Lounge5_Text_NatureGirlSupportHighAttackLow',
  Brave: 'BattleFrontier_Lounge5_Text_NatureGirlAttackHighSupportLow',
  Adamant: 'BattleFrontier_Lounge5_Text_NatureGirlAttackHighSupportLow',
  Naughty: 'BattleFrontier_Lounge5_Text_NatureGirlDefenseHighAttackLow',
  Bold: 'BattleFrontier_Lounge5_Text_NatureGirlDefenseHighAttackLow',
  Docile: 'BattleFrontier_Lounge5_Text_NatureGirlAttackHighAttackLow',
  Relaxed: 'BattleFrontier_Lounge5_Text_NatureGirlDefenseHighSupportLow',
  Impish: 'BattleFrontier_Lounge5_Text_NatureGirlAttackHighDefenseLow',
  Lax: 'BattleFrontier_Lounge5_Text_NatureGirlDefenseHighSupportLow',
  Timid: 'BattleFrontier_Lounge5_Text_NatureGirlAttackHighSupportLow',
  Hasty: 'BattleFrontier_Lounge5_Text_NatureGirlAttackHighAttackLow',
  Serious: 'BattleFrontier_Lounge5_Text_NatureGirlDefenseHighSupportLow',
  Jolly: 'BattleFrontier_Lounge5_Text_NatureGirlSupportHighAttackLow',
  Naive: 'BattleFrontier_Lounge5_Text_NatureGirlAttackHighSupportLow',
  Modest: 'BattleFrontier_Lounge5_Text_NatureGirlDefenseHighDefenseLow',
  Mild: 'BattleFrontier_Lounge5_Text_NatureGirlAttackHighDefenseLow',
  Quiet: 'BattleFrontier_Lounge5_Text_NatureGirlAttackHighAttackLow',
  Bashful: 'BattleFrontier_Lounge5_Text_NatureGirlAttackHighDefenseLow',
  Rash: 'BattleFrontier_Lounge5_Text_NatureGirlSupportHighSupportLow',
  Calm: 'BattleFrontier_Lounge5_Text_NatureGirlSupportHighDefenseLow',
  Gentle: 'BattleFrontier_Lounge5_Text_NatureGirlSupportHighAttackLow',
  Sassy: 'BattleFrontier_Lounge5_Text_NatureGirlAttackHighDefenseLow',
  Careful: 'BattleFrontier_Lounge5_Text_NatureGirlDefenseHighDefenseLow',
  Quirky: 'BattleFrontier_Lounge5_Text_NatureGirlAttackHighDefenseLow',
}

export function getNatureGirlTextLabel(nature: PokemonNature): string {
  return BATTLE_PALACE_NATURE_TEXT[nature]
}

const FEATURED_NATURES: { label: string; nature?: PokemonNature; isEgg?: boolean }[] = [
  { label: 'ADAMANT (METAGROSS)', nature: 'Adamant' },
  { label: 'MODEST (LATIOS)', nature: 'Modest' },
  { label: 'HARDY (BLAZIKEN)', nature: 'Hardy' },
  { label: 'BOLD (MILOTIC)', nature: 'Bold' },
  { label: 'CALM (GARDEVOIR)', nature: 'Calm' },
  { label: 'MYSTERY EGG', isEgg: true },
]

function getPages(dialogues: DialogueDatabase, label: string, playerName: string): string[][] {
  const raw = dialogues.texts[label]
  if (!raw || raw.length === 0) return [['…']]
  return raw.map((lines) => lines.map((l) => l.replaceAll('{PLAYER}', playerName)))
}

export function buildLounge5InteractionSteps(
  target: InteractionTarget,
  dialogues: DialogueDatabase,
  playerName: string,
): ScriptStep[] | null {
  if (target.kind !== 'npc') return null
  const { npc } = target
  const id = npc.scriptId

  if (id === 'BattleFrontier_Lounge5_EventScript_NatureGirl') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'choice',
        promptPages: getPages(
          dialogues,
          'BattleFrontier_Lounge5_Text_NatureGirlGreeting',
          playerName,
        ),
        cancelIndex: FEATURED_NATURES.length,
        options: [
          ...FEATURED_NATURES.map((entry) => ({
            label: entry.label,
            reopenParentChoice: true,
            steps: [
              {
                type: 'message' as const,
                pages: getPages(
                  dialogues,
                  entry.isEgg || !entry.nature
                    ? 'BattleFrontier_Lounge5_Text_NatureGirlEgg'
                    : getNatureGirlTextLabel(entry.nature),
                  playerName,
                ),
              },
            ],
          })),
          {
            label: 'NO',
            steps: [
              {
                type: 'message',
                pages: getPages(
                  dialogues,
                  'BattleFrontier_Lounge5_Text_NatureGirlNoneShown',
                  playerName,
                ),
              },
            ],
          },
        ],
      },
    ]
  }

  const simpleMap: Record<string, string> = {
    BattleFrontier_Lounge5_EventScript_Gentleman:
      'BattleFrontier_Lounge5_Text_LadyClaimsSheUnderstandsPokemon',
    BattleFrontier_Lounge5_EventScript_BlackBelt:
      'BattleFrontier_Lounge5_Text_GirlSayingSomethingProfound',
    BattleFrontier_Lounge5_EventScript_LittleBoy:
      'BattleFrontier_Lounge5_Text_GirlPlaysAtRedHouseALot',
  }
  if (simpleMap[id]) {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      { type: 'message', pages: getPages(dialogues, simpleMap[id], playerName) },
    ]
  }

  return null
}
