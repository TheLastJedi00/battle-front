import { describe, expect, it } from 'vitest'
import {
  classifyTerrainTile,
  computeTerrainHeights,
  getEffectiveTileHeight,
  TERRAIN_KIND_ID,
} from './terrainRelief'

describe('terrainRelief', () => {
  it('classifica água, penhasco, escada, solo, grama, praça e construção corretamente', () => {
    expect(
      classifyTerrainTile({ r: 84, g: 108, b: 213, rowContrast: 4, colContrast: 4 }, false, 0x15, 1),
    ).toBe('water')

    expect(
      classifyTerrainTile({ r: 136, g: 98, b: 102, rowContrast: 8, colContrast: 8 }, true, 0, 0),
    ).toBe('cliff')

    expect(
      classifyTerrainTile({ r: 185, g: 185, b: 188, rowContrast: 18, colContrast: 3 }, false, 0, 0),
    ).toBe('stairs')

    expect(
      classifyTerrainTile({ r: 222, g: 204, b: 131, rowContrast: 5, colContrast: 5 }, false, 0, 3),
    ).toBe('soil')

    expect(
      classifyTerrainTile({ r: 116, g: 197, b: 165, rowContrast: 4, colContrast: 4 }, false, 0, 3),
    ).toBe('grass')

    expect(
      classifyTerrainTile({ r: 219, g: 228, b: 237, rowContrast: 3, colContrast: 3 }, false, 0, 3),
    ).toBe('plaza')

    expect(
      classifyTerrainTile({ r: 180, g: 175, b: 190, rowContrast: 6, colContrast: 6 }, true, 0, 0),
    ).toBe('building')
  })

  it('computa alturas 3D com água rebaixada, penhascos elevados e buildingRelief configurável', () => {
    const kinds = [
      TERRAIN_KIND_ID.water,
      TERRAIN_KIND_ID.grass,
      TERRAIN_KIND_ID.plaza,
      TERRAIN_KIND_ID.cliff,
      TERRAIN_KIND_ID.building,
    ]
    const heights = computeTerrainHeights(kinds, [0x15, 0, 0, 0, 0], 5, 1)

    expect(heights[0]).toBeLessThan(0) // water sunken
    expect(heights[1]).toBe(0) // grass baseline
    expect(heights[2]).toBeGreaterThan(0) // plaza slightly raised
    expect(heights[3]).toBeGreaterThan(0.4) // cliff elevated

    expect(getEffectiveTileHeight(heights, kinds, 5, 4, 0, 1.0, 0.5)).toBeCloseTo(0.57, 4)
    expect(getEffectiveTileHeight(heights, kinds, 5, 4, 0, 1.0, 0.0)).toBeCloseTo(0.07, 4)
  })
})
