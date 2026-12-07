import { describe, expect, it } from 'vitest'
import { createNpcRuntimeState } from './npcMovement'
import { BATTLE_FRONTIER_MART_ITEMS, buildPokeMartInteractionSteps } from './pokeMartScripts'
import type { DialogueDatabase } from './types'

const DIALOGUES: DialogueDatabase = {
  texts: {
    BattleFrontier_Mart_Text_ChaperonGrandson: [['Chaperon grandson']],
    BattleFrontier_Mart_Text_ProteinMakeNiceGift: [['PRO...TE...IN?']],
    BattleFrontier_Mart_Text_FacilitiesDontAllowItems: [['No items allowed']],
  },
  scripts: {},
}

function makeNpc(id: string, scriptId: string) {
  return createNpcRuntimeState(
    {
      id,
      x: 1,
      y: 3,
      elevation: 3,
      spriteKey: 'mart_employee',
      facing: 'right',
      movementType: 'MOVEMENT_TYPE_FACE_RIGHT',
      scriptId,
    },
    () => 0.5,
  )
}

describe('pokeMartScripts', () => {
  it('Clerk abre showShopCatalog em moeda ₽ com os exatos 13 itens de BattleFrontier_Mart_Pokemart', () => {
    expect(BATTLE_FRONTIER_MART_ITEMS).toHaveLength(13)
    const steps = buildPokeMartInteractionSteps(
      {
        kind: 'npc',
        npc: makeNpc('LOCALID_FRONTIER_MART_CLERK', 'BattleFrontier_Mart_EventScript_Clerk'),
      },
      DIALOGUES,
      'BRENDAN',
    )
    expect(steps).not.toBeNull()
    const shop = steps!.find((s) => s.type === 'showShopCatalog')
    expect(shop).toBeDefined()
    if (shop && shop.type === 'showShopCatalog') {
      expect(shop.data.currency).toBe('₽')
      expect(shop.data.items).toHaveLength(13)
      expect(shop.data.items[0].name).toBe('ULTRA BALL')
      expect(shop.data.items[12].name).toBe('HP UP')
    }
  })

  it('OldWoman olha para baixo (face down) e OldMan / Boy exibem diálogos originais', () => {
    const womanSteps = buildPokeMartInteractionSteps(
      {
        kind: 'npc',
        npc: makeNpc(
          'LOCALID_FRONTIER_MART_OLD_WOMAN',
          'BattleFrontier_Mart_EventScript_OldWoman',
        ),
      },
      DIALOGUES,
      'BRENDAN',
    )
    expect(womanSteps!.some((s) => s.type === 'face' && s.dir === 'down')).toBe(true)

    const manSteps = buildPokeMartInteractionSteps(
      { kind: 'npc', npc: makeNpc('old-man', 'BattleFrontier_Mart_EventScript_OldMan') },
      DIALOGUES,
      'BRENDAN',
    )
    const boySteps = buildPokeMartInteractionSteps(
      { kind: 'npc', npc: makeNpc('boy', 'BattleFrontier_Mart_EventScript_Boy') },
      DIALOGUES,
      'BRENDAN',
    )
    expect(manSteps!.length).toBeGreaterThan(0)
    expect(boySteps!.length).toBeGreaterThan(0)
  })
})
