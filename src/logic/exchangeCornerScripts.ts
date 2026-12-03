import {
  formatDialoguePages,
  type InteractionTarget,
  type ScriptStep,
  type ShopCatalogItem,
} from './npcScripts'
import type { DialogueDatabase } from './types'

const DECOR1_ITEMS: ShopCatalogItem[] = [
  { id: 'kiss-poster', name: 'KISS POSTER', price: 16, description: 'A cute SMOOCHUM poster for your Secret Base.' },
  { id: 'kiss-cushion', name: 'KISS CUSHION', price: 32, description: 'A soft SMOOCHUM cushion for your Secret Base.' },
  { id: 'smoochum-doll', name: 'SMOOCHUM DOLL', price: 32, description: 'A SMOOCHUM doll. Place it on a mat or desk.' },
  { id: 'togepi-doll', name: 'TOGEPI DOLL', price: 48, description: 'A TOGEPI doll. Place it on a mat or desk.' },
  { id: 'meowth-doll', name: 'MEOWTH DOLL', price: 48, description: 'A MEOWTH doll. Place it on a mat or desk.' },
  { id: 'clefairy-doll', name: 'CLEFAIRY DOLL', price: 48, description: 'A CLEFAIRY doll. Place it on a mat or desk.' },
  { id: 'ditto-doll', name: 'DITTO DOLL', price: 48, description: 'A DITTO doll. Place it on a mat or desk.' },
  { id: 'cyndaquil-doll', name: 'CYNDAQUIL DOLL', price: 80, description: 'A rare CYNDAQUIL doll for your Secret Base.' },
  { id: 'chikorita-doll', name: 'CHIKORITA DOLL', price: 80, description: 'A rare CHIKORITA doll for your Secret Base.' },
  { id: 'totodile-doll', name: 'TOTODILE DOLL', price: 80, description: 'A rare TOTODILE doll for your Secret Base.' },
]

const DECOR2_ITEMS: ShopCatalogItem[] = [
  { id: 'lapras-doll', name: 'LAPRAS DOLL', price: 128, description: 'A large LAPRAS doll. Place it on a mat or desk.' },
  { id: 'snorlax-doll', name: 'SNORLAX DOLL', price: 128, description: 'A huge SNORLAX doll. Place it on a mat or desk.' },
  { id: 'venusaur-doll', name: 'VENUSAUR DOLL', price: 256, description: 'A giant VENUSAUR doll. Place it on a mat or desk.' },
  { id: 'charizard-doll', name: 'CHARIZARD DOLL', price: 256, description: 'A giant CHARIZARD doll. Place it on a mat or desk.' },
  { id: 'blastoise-doll', name: 'BLASTOISE DOLL', price: 256, description: 'A giant BLASTOISE doll. Place it on a mat or desk.' },
]

const VITAMIN_ITEMS: ShopCatalogItem[] = [
  { id: 'protein', name: 'PROTEIN', price: 1, description: 'Raises the base ATTACK stat of one POKéMON.' },
  { id: 'calcium', name: 'CALCIUM', price: 1, description: 'Raises the base SP. ATK stat of one POKéMON.' },
  { id: 'iron', name: 'IRON', price: 1, description: 'Raises the base DEFENSE stat of one POKéMON.' },
  { id: 'zinc', name: 'ZINC', price: 1, description: 'Raises the base SP. DEF stat of one POKéMON.' },
  { id: 'carbos', name: 'CARBOS', price: 1, description: 'Raises the base SPEED stat of one POKéMON.' },
  { id: 'hp-up', name: 'HP UP', price: 1, description: 'Raises the base HP of one POKéMON.' },
]

const HOLD_ITEMS: ShopCatalogItem[] = [
  { id: 'leftovers', name: 'LEFTOVERS', price: 48, description: 'Gradually restores HP throughout battle.' },
  { id: 'white-herb', name: 'WHITE HERB', price: 48, description: 'Restores any lowered stat once in battle.' },
  { id: 'quick-claw', name: 'QUICK CLAW', price: 48, description: 'Occasionally allows the holder to strike first.' },
  { id: 'mental-herb', name: 'MENTAL HERB', price: 48, description: 'Snaps the holder out of infatuation.' },
  { id: 'brightpowder', name: 'BRIGHTPOWDER', price: 64, description: 'Casts a glare that reduces foe accuracy.' },
  { id: 'choice-band', name: 'CHOICE BAND', price: 64, description: 'Boosts ATTACK by 50%, locking into one move.' },
  { id: 'kings-rock', name: "KING'S ROCK", price: 64, description: 'May cause the target to flinch on hit.' },
  { id: 'focus-band', name: 'FOCUS BAND', price: 64, description: 'May prevent fainting with 1 HP remaining.' },
  { id: 'scope-lens', name: 'SCOPE LENS', price: 64, description: 'Raises the critical-hit ratio of moves.' },
]

const CLERK_CATALOGS: Record<string, { title: string; items: ShopCatalogItem[] }> = {
  BattleFrontier_ExchangeServiceCorner_EventScript_DecorClerk1: {
    title: 'EXCHANGE CORNER — DOLLS & POSTERS',
    items: DECOR1_ITEMS,
  },
  BattleFrontier_ExchangeServiceCorner_EventScript_DecorClerk2: {
    title: 'EXCHANGE CORNER — LARGE DOLLS',
    items: DECOR2_ITEMS,
  },
  BattleFrontier_ExchangeServiceCorner_EventScript_VitaminClerk: {
    title: 'EXCHANGE CORNER — VITAMINS',
    items: VITAMIN_ITEMS,
  },
  BattleFrontier_ExchangeServiceCorner_EventScript_HoldItemClerk: {
    title: 'EXCHANGE CORNER — HOLD ITEMS',
    items: HOLD_ITEMS,
  },
}

export function buildExchangeCornerInteractionSteps(
  target: InteractionTarget,
  dialogues: DialogueDatabase,
  playerName: string,
): ScriptStep[] | null {
  if (target.kind !== 'npc') return null
  const { npc } = target
  const cat = CLERK_CATALOGS[npc.scriptId]
  if (!cat) return null

  const welcomeRaw = dialogues.texts.BattleFrontier_ExchangeServiceCorner_Text_WelcomePleaseChoosePrize
  const goodbyeRaw = dialogues.texts.BattleFrontier_ExchangeServiceCorner_Text_ThankYouVisitWithPoints

  return [
    { type: 'lockNpcs', npcIds: [npc.id] },
    { type: 'facePlayer', npcId: npc.id },
    {
      type: 'message',
      pages: formatDialoguePages(
        welcomeRaw && welcomeRaw.length > 0
          ? welcomeRaw
          : [['Welcome! Please choose your Battle Point prize!']],
        playerName,
      ),
    },
    {
      type: 'showShopCatalog',
      data: {
        title: cat.title,
        currency: 'BP',
        items: cat.items,
      },
    },
    {
      type: 'message',
      pages: formatDialoguePages(
        goodbyeRaw && goodbyeRaw.length > 0
          ? goodbyeRaw
          : [['Thank you! Please visit again when you earn more Battle Points!']],
        playerName,
      ),
    },
  ]
}
