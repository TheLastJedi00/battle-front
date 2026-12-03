import { describe, expect, it } from 'vitest'
import { isFrontierMapJson, parseFrontierMap, type FrontierMapJson } from './frontierMap'

function makeFixture(): FrontierMapJson {
  return {
    version: 2,
    name: 'BattleFrontier_Outside',
    tileSize: 16,
    width: 3,
    height: 2,
    westWidth: 2,
    spawn: { x: 0, y: 0 },
    spawnElevation: 3,
    ground: [1, 2, 3, 4, 5, 6],
    overhead: [0, 0, 7, 0, 0, 0],
    blocked: [false, false, false, false, true, false],
    elevation: [3, 3, 3, 3, 3, 4],
    behaviors: [0, 0, 0, 0, 0, 0],
    warps: [{ x: 2, y: 0, destMap: 'MAP_BATTLE_TOWER', destWarpId: 0 }],
    npcs: [
      {
        id: 'npc-1',
        x: 1,
        y: 0,
        elevation: 3,
        spriteKey: 'boy_2',
        facing: 'down',
        widthTiles: 1,
        heightTiles: 2,
      },
    ],
    atlas: {
      groundUrl: '/maps/battle-frontier/ground-atlas.png',
      overheadUrl: '/maps/battle-frontier/overhead-atlas.png',
      animUrl: '/maps/battle-frontier/anim-atlas.png',
      cols: 32,
      rows: 1,
      tilePx: 16,
      paddingPx: 1,
      animations: [],
    },
    elevatedObjects: [],
  }
}

describe('parseFrontierMap', () => {
  it('detecta e parseia FrontierMapJson versão 2 e bloqueia tiles ocupados por NPCs', () => {
    const fixture = makeFixture()
    expect(isFrontierMapJson(fixture)).toBe(true)

    const map = parseFrontierMap(fixture)
    expect(map.width).toBe(3)
    expect(map.height).toBe(2)
    expect(map.tileSize).toBe(16)
    expect(map.spawn).toEqual({ x: 0, y: 0 })
    expect(map.spawnElevation).toBe(3)
    expect(map.overhead).toEqual([0, 0, 7, 0, 0, 0])
    expect(map.warps).toHaveLength(1)
    expect(map.npcs).toHaveLength(1)
    // NPC at (1, 0) blocks index 1
    expect(map.blocked[1]).toBe(true)
    expect(map.blocked[0]).toBe(false)
  })

  it('lança erro quando version !== 2 ou tamanhos dos arrays não batem', () => {
    const badVersion = { ...makeFixture(), version: 1 as unknown as 2 }
    expect(() => parseFrontierMap(badVersion)).toThrow(/version/i)

    const badSize = { ...makeFixture(), ground: [1, 2] }
    expect(() => parseFrontierMap(badSize)).toThrow(/size|length/i)
  })
})
