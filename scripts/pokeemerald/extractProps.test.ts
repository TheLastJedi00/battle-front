import { describe, expect, it } from 'vitest'
import type { ClearTileInstruction } from '../../src/logic/propCatalog'
import { clearPropTiles, sampleSafeTerrainHeight } from './extractProps'

describe('extractProps.clearPropTiles', () => {
  it('replaces ground with nearest walkable neighbor, clears overhead, and never mutates blocked[]', () => {
    const W = 6
    const H = 6
    // Grass walkable tiles have slot 10, kind 0, height 0.04
    const ground = new Array(W * H).fill(10)
    const overhead = new Array(W * H).fill(0)
    const terrainHeights = new Array(W * H).fill(0.04)
    const terrainKinds = new Array(W * H).fill(0)
    const blocked = new Array(W * H).fill(false)

    // Tree tile at (3, 3) is blocked, has tree ground slot 99, overhead slot 55, and -1.10 pit height
    const idx = 3 * W + 3
    ground[idx] = 99
    overhead[idx] = 55
    terrainHeights[idx] = -1.1
    terrainKinds[idx] = 6
    blocked[idx] = true

    const instructions: ClearTileInstruction[] = [
      { x: 3, y: 3, clearGround: true, clearOverhead: true },
    ]
    clearPropTiles(ground, overhead, terrainHeights, terrainKinds, blocked, W, H, instructions)

    expect(ground[idx]).toBe(10)
    expect(overhead[idx]).toBe(0)
    expect(terrainHeights[idx]).toBeCloseTo(0.04, 3)
    expect(terrainKinds[idx]).toBe(0)
    // Collision MUST stay untouched
    expect(blocked[idx]).toBe(true)
  })

  it('clears overhead under pass-under arches without changing corridor ground or blocked flags', () => {
    const W = 8
    const H = 8
    const ground = new Array(W * H).fill(20) // plaza floor
    const overhead = new Array(W * H).fill(0)
    const terrainHeights = new Array(W * H).fill(0.04)
    const terrainKinds = new Array(W * H).fill(2) // 2 = plaza
    const blocked = new Array(W * H).fill(false)

    // Arch corridor at (3, 3) is walkable with overhead arch lintel (slot 77)
    const corridorIdx = 3 * W + 3
    overhead[corridorIdx] = 77
    // Pillar at (2, 3) is blocked with pillar tile (slot 88)
    const pillarIdx = 3 * W + 2
    ground[pillarIdx] = 88
    overhead[pillarIdx] = 78
    blocked[pillarIdx] = true

    clearPropTiles(ground, overhead, terrainHeights, terrainKinds, blocked, W, H, [
      { x: 3, y: 3, clearGround: false, clearOverhead: true },
      { x: 2, y: 3, clearGround: true, clearOverhead: true },
    ])

    expect(ground[corridorIdx]).toBe(20)
    expect(overhead[corridorIdx]).toBe(0)
    expect(blocked[corridorIdx]).toBe(false)

    expect(ground[pillarIdx]).toBe(20)
    expect(overhead[pillarIdx]).toBe(0)
    expect(blocked[pillarIdx]).toBe(true)
  })

  it('sampleSafeTerrainHeight falls back to nearest non-water neighbor when tile sits in a -1.10 pit', () => {
    const W = 5
    const H = 5
    const heights = new Array(W * H).fill(0.85)
    heights[2 * W + 2] = -1.1
    expect(sampleSafeTerrainHeight(heights, W, H, 2, 2)).toBeCloseTo(0.85, 3)
  })
})
