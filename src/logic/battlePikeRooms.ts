export type PikePathChoice = 'left' | 'center' | 'right'

export type PikeRoomEventType =
  | 'HEAL_FULL'
  | 'STATUS_MON'
  | 'NPC_TIP'
  | 'WILD_MONS'
  | 'PIKE_QUEEN_LUCY'

export type PikeThreePaths = {
  paths: Record<PikePathChoice, PikeRoomEventType>
  hintedPath: PikePathChoice
}

const PRESETS: Record<PikePathChoice, PikeRoomEventType>[] = [
  { left: 'HEAL_FULL', center: 'WILD_MONS', right: 'PIKE_QUEEN_LUCY' },
  { left: 'STATUS_MON', center: 'HEAL_FULL', right: 'NPC_TIP' },
  { left: 'WILD_MONS', center: 'PIKE_QUEEN_LUCY', right: 'HEAL_FULL' },
]

export function rollPikeThreePaths(seed = 1): PikeThreePaths {
  const idx = Math.abs(Math.floor(seed)) % PRESETS.length
  const choices: PikePathChoice[] = ['left', 'center', 'right']
  return {
    paths: { ...PRESETS[idx] },
    hintedPath: choices[idx],
  }
}

export function getHintTextForRoomType(
  roomType: PikeRoomEventType,
  path: PikePathChoice,
): string {
  const label = path.toUpperCase()
  switch (roomType) {
    case 'HEAL_FULL':
      return `Behind the ${label} curtain… I sense a wave of nostalgia and soothing calm.`
    case 'STATUS_MON':
      return `Behind the ${label} curtain… I seem to have heard whispering in the dark.`
    case 'WILD_MONS':
      return `Behind the ${label} curtain… I catch the distinct aroma of wild POKéMON!`
    case 'PIKE_QUEEN_LUCY':
      return `Behind the ${label} curtain… I feel a terrifyingly powerful TRAINER's presence!`
    case 'NPC_TIP':
    default:
      return `Behind the ${label} curtain… I sense the presence of people waiting calmly.`
  }
}
