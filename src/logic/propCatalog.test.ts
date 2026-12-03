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

  it('planter rows include the middle edge tiles (0x209/0x211/0x219) as one planter', () => {
    const W = 8
    const H = 5
    const cells = makeGrid(W, H)
    const rows = [
      [0x208, 0x209, 0x209, 0x20a],
      [0x210, 0x211, 0x211, 0x212],
      [0x218, 0x219, 0x219, 0x21a],
    ]
    rows.forEach((r, dy) =>
      r.forEach((id, dx) => {
        cells[(1 + dy) * W + 1 + dx] = { metatileId: id, collision: 1, elevation: 3 }
      }),
    )

    const planters = detectMapProps(cells, W, H, [], { includeArches: false }).props.filter(
      (p) => p.kind === 'flower-planter',
    )
    expect(planters).toHaveLength(1)
    expect(planters[0]).toMatchObject({ x: 1, y: 1, w: 4, h: 3 })
  })

  it('2-wide Hoenn trees: right-column tiles (0x00f/0x0c7/0x017) and cliff-top crowns (0x0ce) are 3D too', () => {
    const W = 8
    const H = 6
    const cells = makeGrid(W, H)
    const set = (x: number, y: number, id: number) => {
      cells[y * W + x] = { metatileId: id, collision: 1, elevation: 3 }
    }
    // Tree column pair: crowns (0x0e|0x0f), trunks (0x0c6|0x0c7), bases (0x016|0x017)
    set(1, 1, 0x00e)
    set(2, 1, 0x00f)
    set(1, 2, 0x0c6)
    set(2, 2, 0x0c7)
    set(1, 3, 0x016)
    set(2, 3, 0x017)
    // Small 1x2 tree: crown 0x0f over base 0x17
    set(5, 1, 0x00f)
    set(5, 2, 0x017)
    // Crown over a cliff (0x0ce) above a stacked trunk (0x0c7)
    set(6, 3, 0x0ce)
    set(6, 4, 0x0c7)
    // Crown over the plaza edge (0x01d) above a base (0x017)
    set(4, 4, 0x01d)
    set(4, 5, 0x017)

    const result = detectMapProps(cells, W, H, [], { includeArches: false })
    const at = (x: number, y: number) =>
      result.props.filter((p) => p.x === x && p.y === y).map((p) => p.kind)
    expect(at(1, 3)).toEqual(['palm-tree'])
    expect(at(2, 3)).toEqual(['palm-tree'])
    expect(at(5, 2)).toEqual(['palm-tree'])
    expect(at(6, 4)).toEqual(['hedge'])
    expect(at(4, 5)).toEqual(['palm-tree'])
    // Crowns/trunks above a base are absorbed (cleared), never left flat nor duplicated
    expect(result.props).toHaveLength(5)
    const cleared = new Set(result.clearTiles.map((t) => `${t.x},${t.y}`))
    for (const k of ['1,1', '2,1', '1,2', '2,2', '5,1', '6,3', '4,4']) expect(cleared.has(k)).toBe(true)
  })

  it('blocked round bushes (0x403) and 2x2 boulders (0x083/0x084/0x08b/0x08c) become 3D props', () => {
    const W = 6
    const H = 4
    const cells = makeGrid(W, H)
    cells[0 * W + 0] = { metatileId: 0x403, collision: 1, elevation: 3 }
    cells[1 * W + 2] = { metatileId: 0x083, collision: 1, elevation: 3 }
    cells[1 * W + 3] = { metatileId: 0x084, collision: 1, elevation: 3 }
    cells[2 * W + 2] = { metatileId: 0x08b, collision: 1, elevation: 3 }
    cells[2 * W + 3] = { metatileId: 0x08c, collision: 1, elevation: 3 }

    const props = detectMapProps(cells, W, H, [], { includeArches: false }).props
    expect(props.find((p) => p.kind === 'round-bush')).toMatchObject({ x: 0, y: 0 })
    expect(props.find((p) => p.kind === 'rock-mound')).toMatchObject({ x: 2, y: 1, w: 2, h: 2 })
  })

  it('wall-side flags (0x3f6+0x3f7 over 0x3f5) and 2x2 banner flags (0x3c6..0x3cf) are 3D flags with a variant', () => {
    const W = 10
    const H = 6
    const cells = makeGrid(W, H)
    // East-side 2x2 banner (0x5ea/0x5eb over 0x5f2/0x5f3)
    cells[4 * W + 2].metatileId = 0x5ea
    cells[4 * W + 3].metatileId = 0x5eb
    cells[5 * W + 2].metatileId = 0x5f2
    cells[5 * W + 3].metatileId = 0x5f3
    cells[1 * W + 1].metatileId = 0x3f6
    cells[1 * W + 2].metatileId = 0x3f7
    cells[2 * W + 1].metatileId = 0x3f5
    cells[1 * W + 5].metatileId = 0x3c6
    cells[1 * W + 6].metatileId = 0x3c7
    cells[2 * W + 5].metatileId = 0x3ce
    cells[2 * W + 6].metatileId = 0x3cf
    // Pole stub drawn on the fence row under a regular pennant flag
    cells[4 * W + 8].metatileId = 0x39e
    cells[5 * W + 8].metatileId = 0x3fd

    const result = detectMapProps(cells, W, H, [], { includeArches: false })
    const flags = result.props.filter((p) => p.kind === 'flag')
    expect(flags).toHaveLength(4)
    expect(flags.find((p) => p.x === 2)).toMatchObject({ y: 4, variant: 'banner' })
    expect(flags.find((p) => p.x === 1)).toMatchObject({ y: 1, variant: 'side' })
    expect(flags.find((p) => p.x === 5)).toMatchObject({ y: 1, variant: 'banner' })
    expect(flags.find((p) => p.x === 8)?.variant).toBeUndefined()
    const cleared = new Set(result.clearTiles.map((t) => `${t.x},${t.y}`))
    for (const k of ['1,1', '2,1', '1,2', '5,1', '6,1', '5,2', '6,2', '8,5']) {
      expect(cleared.has(k)).toBe(true)
    }
  })

  it('garden fences (0x134..0x14a) become fence props connected to their fence neighbours', () => {
    const W = 6
    const H = 4
    const cells = makeGrid(W, H)
    const set = (x: number, y: number, id: number) => {
      cells[y * W + x] = { metatileId: id, collision: 1, elevation: 3 }
    }
    set(1, 1, 0x138)
    set(4, 1, 0x13a)
    set(1, 2, 0x148)
    set(2, 2, 0x149)
    set(3, 2, 0x149)
    set(4, 2, 0x14a)

    const fences = detectMapProps(cells, W, H, [], { includeArches: false }).props.filter(
      (p) => p.kind === 'fence',
    )
    expect(fences).toHaveLength(6)
    expect(fences.find((p) => p.x === 2 && p.y === 2)?.variant).toBe('ew')
    expect(fences.find((p) => p.x === 1 && p.y === 2)?.variant).toBe('ne')
    expect(fences.find((p) => p.x === 1 && p.y === 1)?.variant).toBe('s')
  })

  it('clears the arch artwork above the north entrance arch on both layers', () => {
    const north = ENTRANCE_ARCH_SPECS.find((a) => a.id === 'entrance-arch-north')!
    const W = 40
    const H = 64
    const cells = makeGrid(W, H, 0x05e)
    cells[46 * W + 26].metatileId = 0x23d
    cells[47 * W + 26].metatileId = 0x20c

    const result = detectMapProps(cells, W, H, [])
    const at = (x: number, y: number) => result.clearTiles.find((t) => t.x === x && t.y === y)
    expect(north.overheadClearRect.y).toBeLessThanOrEqual(46)
    expect(at(26, 46)).toMatchObject({ clearGround: true, clearOverhead: true })
    expect(at(26, 47)).toMatchObject({ clearGround: true, clearOverhead: true })
    // Plain plaza inside the rect keeps its ground
    expect(at(25, 49)?.clearGround ?? false).toBe(false)
  })
})
