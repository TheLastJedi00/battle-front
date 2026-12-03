import { describe, expect, it } from 'vitest'
import { detectMapProps, ENTRANCE_ARCH_SPECS } from './propCatalog'

function makeGrid(width: number, height: number, fillId = 0x001) {
  return Array.from({ length: width * height }, () => ({
    metatileId: fillId,
    collision: 0,
    elevation: 3,
  }))
}

describe('propCatalog.detectMapProps', () => {
  it('defines the 3 north entrance arches and the Battle Arena dojo gate arch', () => {
    const entrance = ENTRANCE_ARCH_SPECS.filter((a) => a.kind === 'entrance-arch')
    const arena = ENTRANCE_ARCH_SPECS.filter((a) => a.kind === 'arena-arch')
    expect(entrance.length).toBe(3)
    expect(arena.length).toBe(1)
  })

  it('detects palm trees (1x3) without creating duplicate hedges on their middle trunk tile', () => {
    const W = 10
    const H = 10
    const cells = makeGrid(W, H)
    // Palm tree at x=3, y=2..4 (top=0x00e, mid=0x0c6, base=0x016)
    cells[2 * W + 3].metatileId = 0x00e
    cells[3 * W + 3] = { metatileId: 0x0c6, collision: 1, elevation: 3 }
    cells[4 * W + 3] = { metatileId: 0x016, collision: 1, elevation: 3 }
    // Standalone hedge at (6, 4)
    cells[4 * W + 6] = { metatileId: 0x0c6, collision: 1, elevation: 3 }

    const result = detectMapProps(cells, W, H, [], { includeArches: false })
    const palms = result.props.filter((p) => p.kind === 'palm-tree')
    const hedges = result.props.filter((p) => p.kind === 'hedge')

    expect(palms.length).toBe(1)
    expect(palms[0]).toMatchObject({ x: 3, y: 4 })
    expect(hedges.length).toBe(1)
    expect(hedges[0]).toMatchObject({ x: 6, y: 4 })
    // All 3 tiles of the palm tree are marked for clearing
    const palmClear = result.clearTiles.filter((t) => t.x === 3)
    expect(palmClear.map((t) => t.y).sort()).toEqual([2, 3, 4])
  })

  it('groups 2x2 Hoenn round trees, 2x2 Pyramid rock mounds, and 2x4 flower planters into single props', () => {
    const W = 16
    const H = 12
    const cells = makeGrid(W, H)

    // 2x2 round tree at (2..3, 2..3)
    cells[2 * W + 2].metatileId = 0x1fc
    cells[2 * W + 3].metatileId = 0x1fd
    cells[3 * W + 2] = { metatileId: 0x1e6, collision: 1, elevation: 3 }
    cells[3 * W + 3] = { metatileId: 0x1e7, collision: 1, elevation: 3 }

    // 2x2 rock mound at (6..7, 2..3)
    cells[2 * W + 6] = { metatileId: 0x0a3, collision: 1, elevation: 3 }
    cells[2 * W + 7] = { metatileId: 0x0a4, collision: 1, elevation: 3 }
    cells[3 * W + 6] = { metatileId: 0x0ab, collision: 1, elevation: 3 }
    cells[3 * W + 7] = { metatileId: 0x0ac, collision: 1, elevation: 3 }

    // 2x4 raised flower planter at (10..11, 2..5)
    cells[2 * W + 10] = { metatileId: 0x208, collision: 1, elevation: 3 }
    cells[2 * W + 11] = { metatileId: 0x20a, collision: 1, elevation: 3 }
    cells[3 * W + 10] = { metatileId: 0x210, collision: 1, elevation: 3 }
    cells[3 * W + 11] = { metatileId: 0x212, collision: 1, elevation: 3 }
    cells[4 * W + 10] = { metatileId: 0x210, collision: 1, elevation: 3 }
    cells[4 * W + 11] = { metatileId: 0x212, collision: 1, elevation: 3 }
    cells[5 * W + 10] = { metatileId: 0x218, collision: 1, elevation: 3 }
    cells[5 * W + 11] = { metatileId: 0x21a, collision: 1, elevation: 3 }

    const result = detectMapProps(cells, W, H, [], { includeArches: false })
    expect(result.props.filter((p) => p.kind === 'round-tree')).toHaveLength(1)
    expect(result.props.filter((p) => p.kind === 'rock-mound')).toHaveLength(1)
    const planters = result.props.filter((p) => p.kind === 'flower-planter')
    expect(planters).toHaveLength(1)
    expect(planters[0]).toMatchObject({ x: 10, y: 2, w: 2, h: 4 })
  })

  it('detects flags (2-tile pair), potted shrubs, round bushes, small rocks, flowers, signposts and benches', () => {
    const W = 14
    const H = 8
    const cells = makeGrid(W, H)

    cells[2 * W + 1].metatileId = 0x39e
    cells[2 * W + 2].metatileId = 0x39f
    cells[2 * W + 4].metatileId = 0x007 // potted-shrub
    cells[2 * W + 5].metatileId = 0x402 // round-bush
    cells[2 * W + 6].metatileId = 0x0e0 // small-rock
    cells[2 * W + 7].metatileId = 0x004 // flower-patch
    cells[2 * W + 8].metatileId = 0x003 // signpost
    cells[2 * W + 9].metatileId = 0x006 // bench

    const result = detectMapProps(cells, W, H, [], { includeArches: false })
    const kinds = result.props.map((p) => p.kind)
    expect(kinds).toContain('flag')
    expect(kinds.filter((k) => k === 'flag')).toHaveLength(1)
    expect(kinds).toContain('potted-shrub')
    expect(kinds).toContain('round-bush')
    expect(kinds).toContain('small-rock')
    expect(kinds).toContain('flower-patch')
    expect(kinds).toContain('signpost')
    expect(kinds).toContain('bench')
  })

  it('ignores tiles that fall inside a Spec 003 building footprint', () => {
    const W = 10
    const H = 10
    const cells = makeGrid(W, H)
    cells[3 * W + 3].metatileId = 0x004 // inside building rect
    cells[7 * W + 7].metatileId = 0x004 // outside building rect

    const result = detectMapProps(
      cells,
      W,
      H,
      [{ x: 2, y: 2, w: 4, h: 4 }],
      { includeArches: false },
    )
    expect(result.props).toHaveLength(1)
    expect(result.props[0]).toMatchObject({ x: 7, y: 7, kind: 'flower-patch' })
  })
})
