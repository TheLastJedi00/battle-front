export type RentalPokemonEntry = {
  id: string
  species: string
  type: string
  heldItem: string
  nature: string
  moves: [string, string, string, string]
}

const RENTAL_POOL_LV50: RentalPokemonEntry[] = [
  {
    id: 'slaking',
    species: 'SLAKING',
    type: 'NORMAL',
    heldItem: 'CHOICE BAND',
    nature: 'ADAMANT',
    moves: ['HYPER BEAM', 'EARTHQUAKE', 'SHADOW BALL', 'BRICK BREAK'],
  },
  {
    id: 'starmie',
    species: 'STARMIE',
    type: 'WATER / PSYCHIC',
    heldItem: 'LUM BERRY',
    nature: 'TIMID',
    moves: ['SURF', 'PSYCHIC', 'THUNDERBOLT', 'ICE BEAM'],
  },
  {
    id: 'heracross',
    species: 'HERACROSS',
    type: 'BUG / FIGHTING',
    heldItem: 'SALAC BERRY',
    nature: 'JOLLY',
    moves: ['MEGAHORN', 'BRICK BREAK', 'ROCK SLIDE', 'ENDURE'],
  },
  {
    id: 'metagross',
    species: 'METAGROSS',
    type: 'STEEL / PSYCHIC',
    heldItem: 'LEFTOVERS',
    nature: 'ADAMANT',
    moves: ['METEOR MASH', 'EARTHQUAKE', 'SHADOW BALL', 'EXPLOSION'],
  },
  {
    id: 'salamence',
    species: 'SALAMENCE',
    type: 'DRAGON / FLYING',
    heldItem: 'SCOPE LENS',
    nature: 'MODEST',
    moves: ['DRAGON CLAW', 'FLAMETHROWER', 'HYDRO PUMP', 'CRUNCH'],
  },
  {
    id: 'milotic',
    species: 'MILOTIC',
    type: 'WATER',
    heldItem: 'LEFTOVERS',
    nature: 'BOLD',
    moves: ['SURF', 'ICE BEAM', 'TOXIC', 'RECOVER'],
  },
  {
    id: 'gengar',
    species: 'GENGAR',
    type: 'GHOST / POISON',
    heldItem: 'BRIGHTPOWDER',
    nature: 'TIMID',
    moves: ['THUNDERBOLT', 'ICE PUNCH', 'FIRE PUNCH', 'DESTINY BOND'],
  },
  {
    id: 'snorlax',
    species: 'SNORLAX',
    type: 'NORMAL',
    heldItem: 'CHESTO BERRY',
    nature: 'CAREFUL',
    moves: ['BODY SLAM', 'CURSE', 'EARTHQUAKE', 'REST'],
  },
]

export function drawRentalDraft(levelMode: 'lv50' | 'open', seed = 1): RentalPokemonEntry[] {
  const offset = (levelMode === 'open' ? 2 : 0) + Math.abs(Math.floor(seed))
  const out: RentalPokemonEntry[] = []
  for (let i = 0; i < 6; i++) {
    out.push(RENTAL_POOL_LV50[(offset + i) % RENTAL_POOL_LV50.length])
  }
  return out
}

export function buildOpponentStyleHint(draft: RentalPokemonEntry[]): string {
  const lead = draft[0]
  return `The opponent appears to favor a high-risk, high-return strategy led by ${lead.type}-type coverage!`
}
