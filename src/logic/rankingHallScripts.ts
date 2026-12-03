import { formatDialoguePages, type InteractionTarget, type ScriptStep } from './npcScripts'
import type { DialogueDatabase } from './types'

const HALL_RECORDS: Record<string, { title: string; modeLabel: string; note: string }> = {
  BattleFrontier_RankingHall_EventScript_TowerSinglesRecords: {
    title: 'RANKING HALL — TOWER SINGLES',
    modeLabel: 'BATTLE TOWER SINGLE ROOMS',
    note: 'Top consecutive win streaks in Battle Tower Singles.',
  },
  BattleFrontier_RankingHall_EventScript_TowerDoublesRecords: {
    title: 'RANKING HALL — TOWER DOUBLES',
    modeLabel: 'BATTLE TOWER DOUBLE ROOMS',
    note: 'Top consecutive win streaks in Battle Tower Doubles.',
  },
  BattleFrontier_RankingHall_EventScript_TowerMultisRecords: {
    title: 'RANKING HALL — TOWER MULTIS',
    modeLabel: 'BATTLE TOWER MULTI ROOMS',
    note: 'Top consecutive win streaks with a Battle Salon partner.',
  },
  BattleFrontier_RankingHall_EventScript_TowerLinkRecords: {
    title: 'RANKING HALL — TOWER LINK MULTIS',
    modeLabel: 'BATTLE TOWER LINK MULTI ROOMS',
    note: 'Top Link Cable tag-team win streaks.',
  },
  BattleFrontier_RankingHall_EventScript_DomeRecords: {
    title: 'RANKING HALL — BATTLE DOME',
    modeLabel: 'BATTLE TOURNEY CHAMPIONSHIPS',
    note: 'Consecutive Battle Dome tournament championships.',
  },
  BattleFrontier_RankingHall_EventScript_PikeRecords: {
    title: 'RANKING HALL — BATTLE PIKE',
    modeLabel: 'BATTLE CHOICE ROOMS CLEARED',
    note: 'Most Battle Pike halls cleared in a row.',
  },
  BattleFrontier_RankingHall_EventScript_FactoryRecords: {
    title: 'RANKING HALL — BATTLE FACTORY',
    modeLabel: 'BATTLE SWAP WINS & SWAPS',
    note: 'Top Battle Factory rental win streaks.',
  },
  BattleFrontier_RankingHall_EventScript_ArenaRecords: {
    title: 'RANKING HALL — BATTLE ARENA',
    modeLabel: 'SET KO TOURNEY STREAKS',
    note: 'Consecutive victories under Mind / Skill / Body judgment.',
  },
  BattleFrontier_RankingHall_EventScript_PalaceRecords: {
    title: 'RANKING HALL — BATTLE PALACE',
    modeLabel: 'BATTLE HALL AUTONOMOUS WINS',
    note: 'Top consecutive win streaks guided by POKéMON Natures.',
  },
  BattleFrontier_RankingHall_EventScript_PyramidRecords: {
    title: 'RANKING HALL — BATTLE PYRAMID',
    modeLabel: 'BATTLE QUEST FLOORS CLEARED',
    note: 'Deepest Battle Pyramid expeditions conquered.',
  },
}

export function buildRankingHallInteractionSteps(
  target: InteractionTarget,
  dialogues: DialogueDatabase,
  playerName: string,
): ScriptStep[] | null {
  if (target.kind !== 'sign') return null
  const scriptId = target.sign.scriptId
  const rec = HALL_RECORDS[scriptId]
  if (rec) {
    return [
      {
        type: 'showResults',
        card: {
          title: rec.title,
          modeLabel: rec.modeLabel,
          lines: [
            `#1 ${playerName}  —  LV. 50: 0  |  OPEN LV: 0`,
            'HALL OF FAME RECORD BOARD',
            rec.note,
          ],
        },
      },
    ]
  }

  if (scriptId === 'BattleFrontier_RankingHall_EventScript_DomePikeFactoryRecordsSign') {
    const raw = dialogues.texts.BattleFrontier_RankingHall_Text_ExplainWestWing
    return [
      {
        type: 'message',
        pages: formatDialoguePages(
          raw && raw.length > 0
            ? raw
            : [['WEST WING: BATTLE PIKE, BATTLE DOME,', 'and BATTLE FACTORY Records.']],
          playerName,
        ),
      },
    ]
  }
  if (scriptId === 'BattleFrontier_RankingHall_EventScript_PalaceArenaPyramidRecordsSIgn') {
    const raw = dialogues.texts.BattleFrontier_RankingHall_Text_ExplainEastWing
    return [
      {
        type: 'message',
        pages: formatDialoguePages(
          raw && raw.length > 0
            ? raw
            : [['EAST WING: BATTLE ARENA, BATTLE PYRAMID,', 'and BATTLE PALACE Records.']],
          playerName,
        ),
      },
    ]
  }
  return null
}
