import type { InteractionTarget, ScriptStep } from './npcScripts'

const ITEM_LABELS: Record<string, string> = {
  FLAG_ITEM_ARTISAN_CAVE_1F_CARBOS: 'CARBOS',
  FLAG_ITEM_ARTISAN_CAVE_B1F_HP_UP: 'HP UP',
  ITEM_ZINC: 'ZINC',
  ITEM_CALCIUM: 'CALCIUM',
  ITEM_PROTEIN: 'PROTEIN',
  ITEM_IRON: 'IRON',
}

function formatItemName(raw: string): string {
  if (ITEM_LABELS[raw]) return ITEM_LABELS[raw]
  return raw
    .replace(/^FLAG_ITEM_ARTISAN_CAVE_(?:1F|B1F)_/, '')
    .replace(/^ITEM_/, '')
    .replaceAll('_', ' ')
}

export function buildArtisanCaveInteractionSteps(
  target: InteractionTarget,
  flags: Record<string, boolean>,
  playerName: string,
): ScriptStep[] | null {
  if (target.kind === 'npc' && target.npc.scriptId === 'Common_EventScript_FindItem') {
    const flag = target.npc.flag ?? `FLAG_COLLECTED_${target.npc.id}`
    if (flags[flag]) return []
    const itemName = formatItemName(flag)
    return [
      { type: 'sfx', sound: 'select' },
      { type: 'hideNpc', npcId: target.npc.id },
      { type: 'setFlag', flag, value: true },
      {
        type: 'message',
        pages: [
          [`${playerName} found one ${itemName}!`],
          [`${playerName} put the ${itemName}`, 'in the ITEMS POCKET.'],
        ],
      },
    ]
  }

  if (
    target.kind === 'sign' &&
    target.sign.scriptId.startsWith('Common_EventScript_HiddenItem_')
  ) {
    const itemCode = target.sign.scriptId.replace('Common_EventScript_HiddenItem_', '')
    const flag = `FLAG_HIDDEN_${target.sign.id}_${itemCode}`
    if (flags[flag]) return []
    const itemName = formatItemName(itemCode)
    return [
      { type: 'sfx', sound: 'select' },
      { type: 'setFlag', flag, value: true },
      {
        type: 'message',
        pages: [
          [`${playerName} found one ${itemName}!`],
          [`${playerName} put the ${itemName}`, 'in the ITEMS POCKET.'],
        ],
      },
    ]
  }

  return null
}
