import type { InteractionTarget, ScriptStep, ShopCatalogItem } from './npcScripts'
import type { DialogueDatabase } from './types'

export const LEFT_MOVE_TUTOR_MOVES: ShopCatalogItem[] = [
  { id: 'softboiled', name: 'SOFTBOILED', price: 16, description: "Recovers up to half the user's maximum HP." },
  { id: 'seismic-toss', name: 'SEISMIC TOSS', price: 24, description: "Inflicts damage identical to the user's level." },
  { id: 'dream-eater', name: 'DREAM EATER', price: 24, description: 'Recovers half the damage inflicted on a sleeping foe.' },
  { id: 'mega-punch', name: 'MEGA PUNCH', price: 24, description: 'A strong punch thrown with incredible power.' },
  { id: 'mega-kick', name: 'MEGA KICK', price: 48, description: 'An extremely powerful kick with intense force.' },
  { id: 'body-slam', name: 'BODY SLAM', price: 48, description: 'A full-body slam that may cause paralysis.' },
  { id: 'rock-slide', name: 'ROCK SLIDE', price: 48, description: 'Large boulders are hurled. May cause flinching.' },
  { id: 'counter', name: 'COUNTER', price: 48, description: 'Retaliates any physical hit with double the power.' },
  { id: 'thunder-wave', name: 'THUNDER WAVE', price: 48, description: 'A weak jolt of electricity that paralyzes the foe.' },
  { id: 'swords-dance', name: 'SWORDS DANCE', price: 48, description: 'A fighting dance that sharply raises ATTACK.' },
]

export const RIGHT_MOVE_TUTOR_MOVES: ShopCatalogItem[] = [
  { id: 'defense-curl', name: 'DEFENSE CURL', price: 16, description: 'Curls up to conceal weak spots and raise DEFENSE.' },
  { id: 'snore', name: 'SNORE', price: 24, description: 'A loud attack that can be used only while asleep.' },
  { id: 'mud-slap', name: 'MUD-SLAP', price: 24, description: "Hurls mud in the foe's face to reduce its accuracy." },
  { id: 'swift', name: 'SWIFT', price: 24, description: 'Sprays star-shaped rays that never miss.' },
  { id: 'icy-wind', name: 'ICY WIND', price: 24, description: "A chilling attack that lowers the foe's SPEED." },
  { id: 'endure', name: 'ENDURE', price: 48, description: 'Endures any attack for 1 turn, leaving 1HP.' },
  { id: 'psych-up', name: 'PSYCH UP', price: 48, description: "Copies the foe's effect(s) and gives to the user." },
  { id: 'ice-punch', name: 'ICE PUNCH', price: 48, description: 'An icy punch that may freeze the foe.' },
  { id: 'thunderpunch', name: 'THUNDERPUNCH', price: 48, description: 'An electrified punch that may paralyze the foe.' },
  { id: 'fire-punch', name: 'FIRE PUNCH', price: 48, description: 'A fiery punch that may burn the foe.' },
]

function getPages(dialogues: DialogueDatabase, label: string, playerName: string): string[][] {
  const raw = dialogues.texts[label]
  if (!raw || raw.length === 0) return [['…']]
  return raw.map((lines) => lines.map((l) => l.replaceAll('{PLAYER}', playerName)))
}

export function buildLounge7InteractionSteps(
  target: InteractionTarget,
  dialogues: DialogueDatabase,
  flags: Record<string, boolean>,
  playerName: string,
): ScriptStep[] | null {
  if (target.kind !== 'npc') return null
  const { npc } = target
  const id = npc.scriptId

  if (id === 'BattleFrontier_Lounge7_EventScript_LeftMoveTutor') {
    const met = Boolean(flags['FLAG_MET_FRONTIER_BEAUTY_MOVE_TUTOR'])
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: getPages(
          dialogues,
          met
            ? 'BattleFrontier_Lounge7_Text_LeftTutorWelcomeBack'
            : 'BattleFrontier_Lounge7_Text_LeftTutorIntro',
          playerName,
        ),
      },
      ...(!met ? [{ type: 'setFlag' as const, flag: 'FLAG_MET_FRONTIER_BEAUTY_MOVE_TUTOR', value: true }] : []),
      {
        type: 'showShopCatalog',
        data: {
          title: 'MOVE TUTOR — SPECIAL MOVES',
          currency: 'BP',
          items: LEFT_MOVE_TUTOR_MOVES,
        },
      },
      {
        type: 'message',
        pages: getPages(dialogues, 'BattleFrontier_Lounge7_Text_YouDontWantTo', playerName),
      },
    ]
  }

  if (id === 'BattleFrontier_Lounge7_EventScript_RightMoveTutor') {
    const met = Boolean(flags['FLAG_MET_FRONTIER_SWIMMER_MOVE_TUTOR'])
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: getPages(
          dialogues,
          met
            ? 'BattleFrontier_Lounge7_Text_RightTutorWelcomeBack'
            : 'BattleFrontier_Lounge7_Text_RightTutorIntro',
          playerName,
        ),
      },
      ...(!met ? [{ type: 'setFlag' as const, flag: 'FLAG_MET_FRONTIER_SWIMMER_MOVE_TUTOR', value: true }] : []),
      {
        type: 'showShopCatalog',
        data: {
          title: 'MOVE TUTOR — HARD MOVES',
          currency: 'BP',
          items: RIGHT_MOVE_TUTOR_MOVES,
        },
      },
      {
        type: 'message',
        pages: getPages(dialogues, 'BattleFrontier_Lounge7_Text_YouDontWantTo', playerName),
      },
    ]
  }

  if (id === 'BattleFrontier_Lounge7_EventScript_Sailor') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: getPages(dialogues, 'BattleFrontier_Lounge7_Text_ThinkLadiesDontGetAlong', playerName),
      },
    ]
  }

  if (id === 'BattleFrontier_Lounge7_EventScript_Gentleman') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: getPages(
          dialogues,
          'BattleFrontier_Lounge7_Text_LadiesWereStrongAndBeautiful',
          playerName,
        ),
      },
    ]
  }

  return null
}
