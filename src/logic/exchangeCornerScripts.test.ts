import { describe, expect, it } from 'vitest'
import { buildExchangeCornerInteractionSteps } from './exchangeCornerScripts'
import { createNpcRuntimeState } from './npcMovement'
import type { ScriptStep } from './npcScripts'
import type { DialogueDatabase } from './types'

function makeNpc(id: string, scriptId: string) {
  return createNpcRuntimeState(
    { id, x: 4, y: 4, elevation: 3, spriteKey: 'teala', facing: 'down', scriptId },
    () => 0,
  )
}

describe('exchangeCornerScripts', () => {
  it('resolve os 4 balcões BP com catálogos oficiais (Decor1, Decor2, Vitamins, HoldItems)', () => {
    const dialogues: DialogueDatabase = { texts: {}, scripts: {} }
    const clerks = [
      ['BattleFrontier_ExchangeServiceCorner_EventScript_DecorClerk1', 10],
      ['BattleFrontier_ExchangeServiceCorner_EventScript_DecorClerk2', 5],
      ['BattleFrontier_ExchangeServiceCorner_EventScript_VitaminClerk', 6],
      ['BattleFrontier_ExchangeServiceCorner_EventScript_HoldItemClerk', 9],
    ] as const

    for (const [scriptId, expectedLen] of clerks) {
      const steps = buildExchangeCornerInteractionSteps(
        { kind: 'npc', npc: makeNpc(scriptId, scriptId) },
        dialogues,
        'BRENDAN',
      )
      const shop = steps?.find(
        (s): s is Extract<ScriptStep, { type: 'showShopCatalog' }> => s.type === 'showShopCatalog',
      )
      expect(shop, `missing showShopCatalog for ${scriptId}`).toBeDefined()
      expect(shop!.data.currency).toBe('BP')
      expect(shop!.data.items).toHaveLength(expectedLen)
    }
  })
})
