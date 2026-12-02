import { Dex, toID } from '@pkmn/sim'
import type { CreatureDex, CreatureInfo } from '../../ports'

export function createPkmnDex(format = 'gen9customgame'): CreatureDex {
  const dex = Dex.forFormat(format)
  const cache = new Map<string, CreatureInfo>()

  function toCreatureInfo(idOrName: string): CreatureInfo | undefined {
    const id = toID(idOrName)
    if (!id) return undefined

    const cached = cache.get(id)
    if (cached) return cached

    const species = dex.species.get(id)
    if (!species.exists) return undefined

    const info: CreatureInfo = {
      id: species.id,
      name: species.name,
      spriteKey: 'player',
      types: [...species.types],
      baseStats: {
        hp: species.baseStats.hp,
        atk: species.baseStats.atk,
        def: species.baseStats.def,
        spa: species.baseStats.spa,
        spd: species.baseStats.spd,
        spe: species.baseStats.spe,
      },
    }
    cache.set(id, info)
    return info
  }

  return {
    get(id: string) {
      return toCreatureInfo(id)
    },
    list() {
      return dex.species
        .all()
        .filter((s) => s.exists && s.num > 0)
        .map((s) => toCreatureInfo(s.id)!)
    },
  }
}
