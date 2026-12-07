import { describe, expect, it } from 'vitest'
import { buildRankingHallInteractionSteps } from './rankingHallScripts'
import type { DialogueDatabase } from './types'

describe('rankingHallScripts', () => {
  it('resolve todos os 10 quadros de recordes (showResults) e as 2 placas direcionais', () => {
    const dialogues: DialogueDatabase = { texts: {}, scripts: {} }
    const boards = [
      'BattleFrontier_RankingHall_EventScript_TowerSinglesRecords',
      'BattleFrontier_RankingHall_EventScript_TowerDoublesRecords',
      'BattleFrontier_RankingHall_EventScript_TowerMultisRecords',
      'BattleFrontier_RankingHall_EventScript_TowerLinkRecords',
      'BattleFrontier_RankingHall_EventScript_ArenaRecords',
      'BattleFrontier_RankingHall_EventScript_PalaceRecords',
      'BattleFrontier_RankingHall_EventScript_FactoryRecords',
      'BattleFrontier_RankingHall_EventScript_DomeRecords',
      'BattleFrontier_RankingHall_EventScript_PikeRecords',
      'BattleFrontier_RankingHall_EventScript_PyramidRecords',
    ]
    for (const scriptId of boards) {
      const steps = buildRankingHallInteractionSteps(
        { kind: 'sign', sign: { id: scriptId, x: 26, y: 9, scriptId } },
        dialogues,
        'BRENDAN',
      )
      expect(steps?.some((s) => s.type === 'showResults'), `missing showResults for ${scriptId}`).toBe(true)
    }

    for (const signScript of [
      'BattleFrontier_RankingHall_EventScript_DomePikeFactoryRecordsSign',
      'BattleFrontier_RankingHall_EventScript_PalaceArenaPyramidRecordsSIgn',
    ]) {
      const steps = buildRankingHallInteractionSteps(
        { kind: 'sign', sign: { id: signScript, x: 16, y: 8, scriptId: signScript } },
        dialogues,
        'BRENDAN',
      )
      expect(steps?.some((s) => s.type === 'message')).toBe(true)
    }
  })
})
