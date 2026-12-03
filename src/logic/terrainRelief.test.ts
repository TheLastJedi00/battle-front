import { describe, expect, it } from 'vitest'
import {
  classifyTerrainTile,
  computeTerrainHeights,
  getEffectiveTileHeight,
  TERRAIN_KIND_ID,
  WATER_LEVEL,
} from './terrainRelief'

describe('terrainRelief', () => {
  it('classifica pelos IDs exatos de metatile primário sem confundir telhado secundário com barranco', () => {
    // Primary water (0x170)
    expect(
      classifyTerrainTile({ r: 84, g: 108, b: 213, rowContrast: 4, colContrast: 4 }, false, 0x15, 1, 0x170),
    ).toBe('water')

    // Primary cliff/barranco (0x07c, 0x0a9)
    expect(
      classifyTerrainTile({ r: 136, g: 98, b: 102, rowContrast: 8, colContrast: 8 }, true, 0, 0, 0x07c),
    ).toBe('cliff')
    expect(
      classifyTerrainTile({ r: 121, g: 83, b: 89, rowContrast: 8, colContrast: 8 }, true, 0, 0, 0x0a9),
    ).toBe('cliff')

    // Secondary reddish building roof (0x250) must be 'building', NOT 'cliff'!
    expect(
      classifyTerrainTile({ r: 136, g: 98, b: 102, rowContrast: 8, colContrast: 8 }, true, 0, 0, 0x250),
    ).toBe('building')

    // Primary stairs (0x0cf)
    expect(
      classifyTerrainTile({ r: 185, g: 185, b: 188, rowContrast: 18, colContrast: 3 }, false, 0, 0, 0x0cf),
    ).toBe('stairs')

    // Primary grass (0x001), soil (0x121), plaza (0x05e)
    expect(
      classifyTerrainTile({ r: 116, g: 197, b: 165, rowContrast: 4, colContrast: 4 }, false, 0, 3, 0x001),
    ).toBe('grass')
    expect(
      classifyTerrainTile({ r: 222, g: 204, b: 131, rowContrast: 5, colContrast: 5 }, false, 0, 3, 0x121),
    ).toBe('soil')
    expect(
      classifyTerrainTile({ r: 219, g: 228, b: 237, rowContrast: 3, colContrast: 3 }, false, 0, 3, 0x05e),
    ).toBe('plaza')
  })

  it('barranco DESCE do platô até o mar (nunca sobe acima do solo) e escada sobe para terraço superior', () => {
    // 1x6 vertical slice (north to south):
    // y=0: upper grass | y=1: stairs | y=2: main grass (spawn) | y=3: cliff top | y=4: cliff base | y=5: ocean
    const kinds = [
      TERRAIN_KIND_ID.grass,
      TERRAIN_KIND_ID.stairs,
      TERRAIN_KIND_ID.grass,
      TERRAIN_KIND_ID.cliff,
      TERRAIN_KIND_ID.cliff,
      TERRAIN_KIND_ID.water,
    ]
    const behaviors = [0, 0, 0, 0, 0, 0x15]
    const heights = computeTerrainHeights(kinds, behaviors, 1, 6, { x: 0, y: 2 })

    // Upper terrace (y=0) is HIGHER than main grass (y=2)
    expect(heights[0]).toBeGreaterThan(heights[2])
    // Stairs (y=1) sit strictly between upper terrace and main grass
    expect(heights[1]).toBeLessThan(heights[0])
    expect(heights[1]).toBeGreaterThan(heights[2])
    // Coastal cliff (y=3, y=4) strictly DESCENDS from main grass (y=2) down to ocean (y=5)!
    expect(heights[3]).toBeLessThan(heights[2])
    expect(heights[4]).toBeLessThan(heights[3])
    expect(heights[5]).toBe(WATER_LEVEL)
    expect(heights[4]).toBeGreaterThan(WATER_LEVEL)

    // Effective height scales cleanly
    expect(getEffectiveTileHeight(heights, kinds, 1, 0, 2, 1.0, 0.0)).toBe(0)
  })

  it('paredes do píer (secundário 0x21c/0x224) ficam rentes à plataforma e caem verticalmente no mar', () => {
    const pierStats = { r: 150, g: 96, b: 88, rowContrast: 10, colContrast: 6 }
    expect(classifyTerrainTile(pierStats, true, 0, 0, 0x21c)).toBe('building')
    expect(classifyTerrainTile(pierStats, true, 0, 0, 0x224)).toBe('building')

    // 1x4 slice: y=0 pier deck (spawn) | y=1, y=2 pier wall tiles | y=3 ocean
    const kinds = [
      TERRAIN_KIND_ID.plaza,
      TERRAIN_KIND_ID.building,
      TERRAIN_KIND_ID.building,
      TERRAIN_KIND_ID.water,
    ]
    const heights = computeTerrainHeights(kinds, [0, 0, 0, 0x15], 1, 4, { x: 0, y: 0 }, [
      false,
      true,
      true,
      false,
    ])
    // No sloped ramp: both wall rows sit at the deck tier, the drop to the sea is a vertical wall
    expect(heights[1]).toBeCloseTo(0)
    expect(heights[2]).toBeCloseTo(0)
    expect(heights[3]).toBe(WATER_LEVEL)
  })
})
