import { describe, expect, it } from 'vitest'
import type { InteriorCellKind, InteriorStructure, MapAtlasInfo } from '../../logic/types'
import { slotUv } from '../atlasGeometry'
import {
  buildInteriorFloorLayer,
  buildBlockGeometry,
  buildInteriorOverheadLayer,
  buildWallCapGeometry,
  clampOccludingHeight,
  MAX_OCCLUDING_HEIGHT,
  buildWallFacadeGeometry,
  findWallFacades,
} from './interiorStructureGeometry'

const ATLAS: MapAtlasInfo = {
  groundUrl: 'g.png',
  overheadUrl: 'o.png',
  cols: 4,
  rows: 4,
  tilePx: 16,
  paddingPx: 1,
  animations: [],
}

const KIND: Record<string, InteriorCellKind> = {
  '.': 'floor',
  w: 'wall',
  c: 'counter',
  f: 'furniture',
  '0': 'void',
}

function makeStructure(rows: string[]): InteriorStructure {
  const width = rows[0].length
  const cellKinds = rows.flatMap((r) => [...r].map((ch) => KIND[ch]))
  const wallHeights = Array.from({ length: width }, (_, x) => {
    let y = 0
    while (y < rows.length && rows[y][x] === '0') y++
    let h = 0
    while (y < rows.length && rows[y][x] === 'w') {
      h++
      y++
    }
    return h
  })
  return { cellKinds, wallHeights, counters: [], furniture: [], floorFillSlot: 5 }
}

describe('buildInteriorFloorLayer / buildInteriorOverheadLayer', () => {
  it('replaces wall/counter/furniture with floorFillSlot and void with 0', () => {
    const s = makeStructure(['wc', 'f.', '0.'])
    expect(buildInteriorFloorLayer([1, 2, 3, 4, 6, 7], s)).toEqual([5, 5, 5, 4, 0, 7])
  })

  it('keeps overhead art only on floor cells', () => {
    const s = makeStructure(['wc', 'f.'])
    expect(buildInteriorOverheadLayer([1, 2, 3, 4], s)).toEqual([0, 0, 0, 4])
  })
})

describe('findWallFacades', () => {
  it('emits one facade per vertical wall run standing on its southern edge', () => {
    const s = makeStructure(['www', 'w.w', '..w', '...'])
    expect(findWallFacades(s, 3, 4)).toEqual([
      { x: 0, baseZ: 2, rows: [1, 0] },
      { x: 1, baseZ: 1, rows: [0] },
      { x: 2, baseZ: 3, rows: [2, 1, 0] },
    ])
  })

  it('skips leading void and runs whose south neighbour is void', () => {
    const s = makeStructure(['0w', 'w0', '..'])
    expect(findWallFacades(s, 2, 3)).toEqual([{ x: 0, baseZ: 2, rows: [1] }])
  })

  it('emits interior wall runs on their own southern edge', () => {
    const s = makeStructure(['00', 'w.', 'w.', '..'])
    expect(findWallFacades(s, 2, 4)).toEqual([{ x: 0, baseZ: 3, rows: [2, 1] }])
  })
})

describe('buildWallFacadeGeometry', () => {
  it('stacks a column of 3 wall tiles vertically at z = run bottom + 1 with original UVs', () => {
    const s = makeStructure(['w', 'w', 'w', '.'])
    const layer = [1, 2, 3, 9]
    const facades = findWallFacades(s, 1, 4)
    const geom = buildWallFacadeGeometry(layer, 1, facades, ATLAS)
    const pos = geom.getAttribute('position')
    const uv = geom.getAttribute('uv')
    const normal = geom.getAttribute('normal')
    expect(pos.count).toBe(12)
    expect(geom.getIndex()!.count).toBe(18)

    // Every vertex sits on the plane z = 3 and faces +z (towards the camera)
    for (let i = 0; i < pos.count; i++) {
      expect(pos.getZ(i)).toBeCloseTo(3)
      expect(normal.getZ(i)).toBe(1)
    }
    // Quad 0 is the southern-most row (slot 3) at the base, quad 2 is row 0 (slot 1) on top
    const quadY = (q: number) => [0, 1, 2, 3].map((k) => pos.getY(q * 4 + k))
    expect(Math.min(...quadY(0))).toBeCloseTo(0)
    expect(Math.max(...quadY(0))).toBeCloseTo(1)
    expect(Math.min(...quadY(2))).toBeCloseTo(2)
    expect(Math.max(...quadY(2))).toBeCloseTo(3)

    const uvOf = (q: number) => {
      const us = [0, 1, 2, 3].map((k) => uv.getX(q * 4 + k))
      const vs = [0, 1, 2, 3].map((k) => uv.getY(q * 4 + k))
      return {
        u0: Math.min(...us),
        u1: Math.max(...us),
        vBot: Math.min(...vs),
        vTop: Math.max(...vs),
      }
    }
    const base = slotUv(3, ATLAS)
    const top = slotUv(1, ATLAS)
    expect(uvOf(0).u0).toBeCloseTo(base.u0)
    expect(uvOf(0).vTop).toBeCloseTo(base.vTop)
    expect(uvOf(2).u1).toBeCloseTo(top.u1)
    expect(uvOf(2).vBot).toBeCloseTo(top.vBot)

    // The upper edge of each quad samples the top of the tile (vTop)
    for (let k = 0; k < 4; k++) {
      const i = k
      const isUpper = pos.getY(i) > 0.5
      expect(uv.getY(i)).toBeCloseTo(isUpper ? base.vTop : base.vBot)
    }
  })

  it('skips empty slots and offsets the plane by zOffset', () => {
    const s = makeStructure(['w', 'w', '.'])
    const geom = buildWallFacadeGeometry([0, 2, 9], 1, findWallFacades(s, 1, 3), ATLAS, 0.01)
    const pos = geom.getAttribute('position')
    expect(pos.count).toBe(4)
    expect(pos.getZ(0)).toBeCloseTo(2.01)
    expect(Math.min(...[0, 1, 2, 3].map((k) => pos.getY(k)))).toBeCloseTo(0)
  })

  it('produces no vertices when there is no wall', () => {
    const s = makeStructure(['..', '..'])
    const geom = buildWallFacadeGeometry([1, 1, 1, 1], 2, findWallFacades(s, 2, 2), ATLAS)
    expect(geom.getAttribute('position').count).toBe(0)
  })
})

describe('buildWallCapGeometry', () => {
  it('adds an upward-facing cap on top of each facade', () => {
    const s = makeStructure(['ww', 'w.', '..'])
    const geom = buildWallCapGeometry(findWallFacades(s, 2, 3), 0.3)
    const pos = geom.getAttribute('position')
    expect(pos.count).toBe(8)
    const normal = geom.getAttribute('normal')
    for (let i = 0; i < pos.count; i++) expect(normal.getY(i)).toBe(1)
    // First cap: column 0, height 2, spanning z 1.7..2
    const ys = [0, 1, 2, 3].map((k) => pos.getY(k))
    const zs = [0, 1, 2, 3].map((k) => pos.getZ(k))
    expect(ys.every((y) => Math.abs(y - 2) < 1e-6)).toBe(true)
    expect(Math.min(...zs)).toBeCloseTo(1.7)
    expect(Math.max(...zs)).toBeCloseTo(2)
  })
})

describe('buildBlockGeometry', () => {
  // 3x2 map, one counter segment of 3 cells on row 0, slots 1..3
  const layer = [1, 2, 3, 9, 9, 9]
  const segment = {
    cells: [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
    ],
    height: 0.9,
  }

  it('builds top faces at the block height and front faces with the original slot UVs', () => {
    const geom = buildBlockGeometry(layer, 3, [segment], ATLAS)
    const pos = geom.getAttribute('position')
    const uv = geom.getAttribute('uv')
    expect(geom.groups).toHaveLength(2)
    const textured = geom.groups[0]
    // 3 tops + 3 fronts = 6 textured quads
    expect(textured.count).toBe(6 * 6)

    const tops = [0, 1, 2].map((q) => [0, 1, 2, 3].map((k) => pos.getY(q * 4 + k)))
    for (const ys of tops) for (const y of ys) expect(y).toBeCloseTo(0.9)

    // first top quad uses slot 1 UVs
    const top0u = [0, 1, 2, 3].map((k) => uv.getX(k))
    expect(Math.min(...top0u)).toBeCloseTo(slotUv(1, ATLAS).u0)

    // fronts stand at z = 1 (south edge of row 0), from y 0 to 0.9
    const front = 3
    const zs = [0, 1, 2, 3].map((k) => pos.getZ(front * 4 + k))
    const ys = [0, 1, 2, 3].map((k) => pos.getY(front * 4 + k))
    for (const z of zs) expect(z).toBeCloseTo(1)
    expect(Math.min(...ys)).toBeCloseTo(0)
    expect(Math.max(...ys)).toBeCloseTo(0.9)
  })

  it('puts side/back faces in a second material group and skips internal faces', () => {
    const geom = buildBlockGeometry(layer, 3, [segment], ATLAS)
    // sides: west of x=0, east of x=2, and 3 north faces = 5 quads
    expect(geom.groups[1].count).toBe(5 * 6)
    expect(geom.groups[1].materialIndex).toBe(1)
  })

  it('offsets every face outwards by `offset` (overhead art layer)', () => {
    const geom = buildBlockGeometry([0, 2, 0, 9, 9, 9], 3, [segment], ATLAS, 0.01)
    const pos = geom.getAttribute('position')
    // only cell (1,0) has art: 1 top + 1 front textured quads, sides are not emitted for overlays
    expect(geom.groups[0].count).toBe(2 * 6)
    expect(geom.groups[1].count).toBe(0)
    expect(pos.getY(0)).toBeCloseTo(0.91)
  })
})

describe('clampOccludingHeight', () => {
  it('limits furniture with floor right north of it so it never hides a sprite behind it', () => {
    const s = makeStructure(['..', 'ff', '..'])
    s.furniture = [
      {
        id: 'furn-0-1',
        kind: 'shelf',
        height: 1.6,
        cells: [
          { x: 0, y: 1 },
          { x: 1, y: 1 },
        ],
        minX: 0,
        minY: 1,
        maxX: 1,
        maxY: 1,
      },
    ]
    expect(clampOccludingHeight(s, 2, 3)).toEqual([
      { cells: s.furniture[0].cells, height: MAX_OCCLUDING_HEIGHT },
    ])
  })

  it('keeps the manifest height when the piece stands against a wall', () => {
    const s = makeStructure(['ww', 'ff', 'ff'])
    s.furniture = [
      {
        id: 'furn-0-1',
        kind: 'pillar',
        height: 2.4,
        cells: [
          { x: 0, y: 1 },
          { x: 1, y: 1 },
          { x: 0, y: 2 },
          { x: 1, y: 2 },
        ],
        minX: 0,
        minY: 1,
        maxX: 1,
        maxY: 2,
      },
    ]
    expect(clampOccludingHeight(s, 2, 3)[0].height).toBe(2.4)
  })
})
