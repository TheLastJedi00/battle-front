import type { InteractionTarget, ScriptStep } from './npcScripts'
import type { DialogueDatabase } from './types'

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
      if (strVar1 !== undefined) out = out.replaceAll('{STR_VAR_1}', strVar1)
      return out
    }),
  )
}

const FACILITY_SCOOPS = [
  {
    label: 'BATTLE TOWER',
    intro: 'BattleFrontier_Lounge2_Text_SalonMaidenIsThere',
    silver: 'BattleFrontier_Lounge2_Text_SalonMaidenSilverMons',
    gold: 'BattleFrontier_Lounge2_Text_SalonMaidenGoldMons',
  },
  {
    label: 'BATTLE DOME',
    intro: 'BattleFrontier_Lounge2_Text_DomeAceIsThere',
    silver: 'BattleFrontier_Lounge2_Text_DomeAceSilverMons',
    gold: 'BattleFrontier_Lounge2_Text_DomeAceGoldMons',
  },
  {
    label: 'BATTLE FACTORY',
    intro: 'BattleFrontier_Lounge2_Text_FactoryHeadIsThere',
    silver: 'BattleFrontier_Lounge2_Text_FactoryHeadSilverMons',
    gold: 'BattleFrontier_Lounge2_Text_FactoryHeadGoldMons',
  },
  {
    label: 'BATTLE PIKE',
    intro: 'BattleFrontier_Lounge2_Text_PikeQueenIsThere',
    silver: 'BattleFrontier_Lounge2_Text_PikeQueenSilverMons',
    gold: 'BattleFrontier_Lounge2_Text_PikeQueenGoldMons',
  },
  {
    label: 'BATTLE ARENA',
    intro: 'BattleFrontier_Lounge2_Text_ArenaTycoonIsThere',
    silver: 'BattleFrontier_Lounge2_Text_ArenaTycoonSilverMons',
    gold: 'BattleFrontier_Lounge2_Text_ArenaTycoonGoldMons',
  },
  {
    label: 'BATTLE PALACE',
    intro: 'BattleFrontier_Lounge2_Text_PalaceMavenIsThere',
    silver: 'BattleFrontier_Lounge2_Text_PalaceMavenSilverMons',
    gold: 'BattleFrontier_Lounge2_Text_PalaceMavenGoldMons',
  },
  {
    label: 'BATTLE PYRAMID',
    intro: 'BattleFrontier_Lounge2_Text_PyramidKingIsThere',
    silver: 'BattleFrontier_Lounge2_Text_PyramidKingSilverMons',
    gold: 'BattleFrontier_Lounge2_Text_PyramidKingGoldMons',
  },
] as const

export function buildLounge2InteractionSteps(
  target: InteractionTarget,
  dialogues: DialogueDatabase,
  flags: Record<string, boolean>,
  playerName: string,
): ScriptStep[] | null {
  if (target.kind !== 'npc') return null
  const { npc } = target
  const id = npc.scriptId

  if (id === 'BattleFrontier_Lounge2_EventScript_FrontierManiac') {
    const met = Boolean(flags['FLAG_MET_BATTLE_FRONTIER_MANIAC'])
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: getPages(
          dialogues,
          met
            ? 'BattleFrontier_Lounge2_Text_SwingByForTheLatestWord'
            : 'BattleFrontier_Lounge2_Text_FrontierManiacIntro',
          playerName,
        ),
      },
      ...(!met ? [{ type: 'setFlag' as const, flag: 'FLAG_MET_BATTLE_FRONTIER_MANIAC', value: true }] : []),
      {
        type: 'choice',
        promptPages: [['Which BATTLE FRONTIER facility', 'do you want the latest scoop on?']],
        cancelIndex: FACILITY_SCOOPS.length,
        options: [
          ...FACILITY_SCOOPS.map((f) => ({
            label: f.label,
            reopenParentChoice: true,
            steps: [
              {
                type: 'message' as const,
                pages: getPages(
                  dialogues,
                  'BattleFrontier_Lounge2_Text_FacilityIsHottest',
                  playerName,
                  f.label,
                ),
              },
              {
                type: 'message' as const,
                pages: getPages(dialogues, f.intro, playerName),
              },
              {
                type: 'message' as const,
                pages: getPages(dialogues, f.silver, playerName),
              },
              {
                type: 'message' as const,
                pages: getPages(dialogues, f.gold, playerName),
              },
            ],
          })),
          { label: 'EXIT', steps: [] },
        ],
      },
    ]
  }

  const followers: Record<string, { label: string; facePlayer: boolean }> = {
    BattleFrontier_Lounge2_EventScript_Maniac1: {
      label: 'BattleFrontier_Lounge2_Text_NewsGatheringPower',
      facePlayer: false,
    },
    BattleFrontier_Lounge2_EventScript_Maniac2: {
      label: 'BattleFrontier_Lounge2_Text_AmazingPowersOfObservation',
      facePlayer: false,
    },
    BattleFrontier_Lounge2_EventScript_Maniac3: {
      label: 'BattleFrontier_Lounge2_Text_AmazingPowerOfPersuasion',
      facePlayer: false,
    },
    BattleFrontier_Lounge2_EventScript_TriathleteF: {
      label: 'BattleFrontier_Lounge2_Text_ThisPlaceIsScaringMe',
      facePlayer: true,
    },
  }
  const f = followers[id]
  if (f) {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      ...(f.facePlayer ? [{ type: 'facePlayer' as const, npcId: npc.id }] : []),
      { type: 'message', pages: getPages(dialogues, f.label, playerName) },
    ]
  }

  return null
}
