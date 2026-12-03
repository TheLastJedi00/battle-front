import type { InteractionTarget, ScriptStep } from './npcScripts'
import type { DialogueDatabase } from './types'

export type IvSpread = {
  hp: number
  atk: number
  def: number
  spatk: number
  spdef: number
  speed: number
}

export type IvEvaluationResult = {
  totalLabel: string
  bestStatLabel: string
  bestValueLabel: string
}

const STAT_ORDER: { key: keyof IvSpread; label: string }[] = [
  { key: 'hp', label: 'BattleFrontier_Lounge1_Text_BestAspectHP' },
  { key: 'atk', label: 'BattleFrontier_Lounge1_Text_BestAspectAtk' },
  { key: 'def', label: 'BattleFrontier_Lounge1_Text_BestAspectDef' },
  { key: 'speed', label: 'BattleFrontier_Lounge1_Text_BestAspectSpeed' },
  { key: 'spatk', label: 'BattleFrontier_Lounge1_Text_BestAspectSpAtk' },
  { key: 'spdef', label: 'BattleFrontier_Lounge1_Text_BestAspectSpDef' },
]

export function evaluatePokemonIvs(ivs: IvSpread): IvEvaluationResult {
  const sum = ivs.hp + ivs.atk + ivs.def + ivs.spatk + ivs.spdef + ivs.speed
  const totalLabel =
    sum <= 90
      ? 'BattleFrontier_Lounge1_Text_AverageAbility'
      : sum <= 120
        ? 'BattleFrontier_Lounge1_Text_BetterThanAverageAbility'
        : sum <= 150
          ? 'BattleFrontier_Lounge1_Text_ImpressiveAbility'
          : 'BattleFrontier_Lounge1_Text_OutstandingAbility'

  let bestStat = STAT_ORDER[0]
  let bestVal = ivs[bestStat.key]
  for (const stat of STAT_ORDER) {
    if (ivs[stat.key] > bestVal) {
      bestVal = ivs[stat.key]
      bestStat = stat
    }
  }

  const bestValueLabel =
    bestVal <= 15
      ? 'BattleFrontier_Lounge1_Text_StatRelativelyGood'
      : bestVal <= 25
        ? 'BattleFrontier_Lounge1_Text_StatImpressive'
        : bestVal <= 30
          ? 'BattleFrontier_Lounge1_Text_StatOutstanding'
          : 'BattleFrontier_Lounge1_Text_StatFlawless'

  return {
    totalLabel,
    bestStatLabel: bestStat.label,
    bestValueLabel,
  }
}

const DEMO_PARTY: { name: string; ivs?: IvSpread; isEgg?: boolean }[] = [
  { name: 'METAGROSS', ivs: { hp: 28, atk: 31, def: 30, spatk: 24, spdef: 27, speed: 29 } },
  { name: 'LATIOS', ivs: { hp: 24, atk: 12, def: 22, spatk: 30, spdef: 26, speed: 28 } },
  { name: 'SWAMPERT', ivs: { hp: 25, atk: 20, def: 19, spatk: 18, spdef: 17, speed: 15 } },
  { name: 'ZIGZAGOON', ivs: { hp: 10, atk: 11, def: 9, spatk: 8, spdef: 10, speed: 15 } },
  { name: 'MYSTERY EGG', isEgg: true },
]

function getPages(dialogues: DialogueDatabase, label: string, playerName: string): string[][] {
  const raw = dialogues.texts[label]
  if (!raw || raw.length === 0) return [['…']]
  return raw.map((lines) => lines.map((l) => l.replaceAll('{PLAYER}', playerName)))
}

export function buildLounge1InteractionSteps(
  target: InteractionTarget,
  dialogues: DialogueDatabase,
  flags: Record<string, boolean>,
  playerName: string,
): ScriptStep[] | null {
  if (target.kind !== 'npc') return null
  const { npc } = target
  const id = npc.scriptId

  if (id === 'BattleFrontier_Lounge1_EventScript_Breeder') {
    const met = Boolean(flags['FLAG_MET_BATTLE_FRONTIER_BREEDER'])
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: getPages(
          dialogues,
          met
            ? 'BattleFrontier_Lounge1_Text_LetsLookAtYourPokemon'
            : 'BattleFrontier_Lounge1_Text_PokemonBreederIntro',
          playerName,
        ),
      },
      ...(!met ? [{ type: 'setFlag' as const, flag: 'FLAG_MET_BATTLE_FRONTIER_BREEDER', value: true }] : []),
      {
        type: 'choice',
        promptPages: [['Which POKéMON would you like', 'the TOP BREEDER to judge?']],
        cancelIndex: DEMO_PARTY.length,
        options: [
          ...DEMO_PARTY.map((mon) => {
            if (mon.isEgg || !mon.ivs) {
              return {
                label: mon.name,
                reopenParentChoice: true,
                steps: [
                  {
                    type: 'message' as const,
                    pages: getPages(
                      dialogues,
                      'BattleFrontier_Lounge1_Text_EvenICantTell',
                      playerName,
                    ),
                  },
                ],
              }
            }
            const res = evaluatePokemonIvs(mon.ivs)
            return {
              label: mon.name,
              reopenParentChoice: true,
              steps: [
                { type: 'message' as const, pages: getPages(dialogues, res.totalLabel, playerName) },
                {
                  type: 'message' as const,
                  pages: getPages(dialogues, res.bestStatLabel, playerName),
                },
                {
                  type: 'message' as const,
                  pages: getPages(dialogues, res.bestValueLabel, playerName),
                },
              ],
            }
          }),
          {
            label: 'CANCEL',
            steps: [
              {
                type: 'message',
                pages: getPages(
                  dialogues,
                  'BattleFrontier_Lounge1_Text_NoTimeForMyAdvice',
                  playerName,
                ),
              },
            ],
          },
        ],
      },
    ]
  }

  if (id === 'BattleFrontier_Lounge1_EventScript_Boy1') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: getPages(dialogues, 'BattleFrontier_Lounge1_Text_SaidMyMonIsOutstanding', playerName),
      },
    ]
  }

  if (id === 'BattleFrontier_Lounge1_EventScript_Boy2') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: getPages(
          dialogues,
          'BattleFrontier_Lounge1_Text_DidntDoAnythingSpecialRaisingIt',
          playerName,
        ),
      },
    ]
  }

  return null
}
