import type { InteractionTarget, ScriptStep, ShopCatalogItem } from './npcScripts'
import type { DialogueDatabase } from './types'

export const BATTLE_FRONTIER_MART_ITEMS: ShopCatalogItem[] = [
  { id: 'ultra-ball', name: 'ULTRA BALL', price: 1200, description: 'A better BALL with a higher catch rate.' },
  { id: 'hyper-potion', name: 'HYPER POTION', price: 1200, description: 'Restores the HP of a POKéMON by 200 points.' },
  { id: 'max-potion', name: 'MAX POTION', price: 2500, description: 'Fully restores the HP of a POKéMON.' },
  { id: 'full-restore', name: 'FULL RESTORE', price: 3000, description: 'Fully restores HP and status of a POKéMON.' },
  { id: 'full-heal', name: 'FULL HEAL', price: 600, description: 'Heals all the status problems of one POKéMON.' },
  { id: 'revive', name: 'REVIVE', price: 1500, description: 'Revives a fainted POKéMON with half its HP.' },
  { id: 'max-repel', name: 'MAX REPEL', price: 700, description: 'Repels weak wild POKéMON for 250 steps.' },
  { id: 'protein', name: 'PROTEIN', price: 9800, description: 'Raises the base ATTACK stat of one POKéMON.' },
  { id: 'calcium', name: 'CALCIUM', price: 9800, description: 'Raises the base SP. ATK stat of one POKéMON.' },
  { id: 'iron', name: 'IRON', price: 9800, description: 'Raises the base DEFENSE stat of one POKéMON.' },
  { id: 'zinc', name: 'ZINC', price: 9800, description: 'Raises the base SP. DEF stat of one POKéMON.' },
  { id: 'carbos', name: 'CARBOS', price: 9800, description: 'Raises the base SPEED stat of one POKéMON.' },
  { id: 'hp-up', name: 'HP UP', price: 9800, description: 'Raises the base HP of one POKéMON.' },
]

function getPages(dialogues: DialogueDatabase, label: string, playerName: string): string[][] {
  const raw = dialogues.texts[label]
  if (!raw || raw.length === 0) return [['…']]
  return raw.map((lines) => lines.map((l) => l.replaceAll('{PLAYER}', playerName)))
}

export function buildPokeMartInteractionSteps(
  target: InteractionTarget,
  dialogues: DialogueDatabase,
  playerName: string,
): ScriptStep[] | null {
  if (target.kind !== 'npc') return null
  const { npc } = target
  const id = npc.scriptId

  if (id === 'BattleFrontier_Mart_EventScript_Clerk') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      { type: 'message', pages: [['Welcome!', 'How may I serve you?']] },
      {
        type: 'showShopCatalog',
        data: {
          title: 'BATTLE FRONTIER POKé MART',
          currency: '₽',
          items: BATTLE_FRONTIER_MART_ITEMS,
        },
      },
      { type: 'message', pages: [['Please come again!']] },
    ]
  }

  if (id === 'BattleFrontier_Mart_EventScript_OldWoman') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'face', npcId: npc.id, dir: 'down' },
      {
        type: 'message',
        pages: getPages(dialogues, 'BattleFrontier_Mart_Text_ProteinMakeNiceGift', playerName),
      },
    ]
  }

  if (id === 'BattleFrontier_Mart_EventScript_OldMan') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: getPages(dialogues, 'BattleFrontier_Mart_Text_ChaperonGrandson', playerName),
      },
    ]
  }

  if (id === 'BattleFrontier_Mart_EventScript_Boy') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: getPages(dialogues, 'BattleFrontier_Mart_Text_FacilitiesDontAllowItems', playerName),
      },
    ]
  }

  return null
}
