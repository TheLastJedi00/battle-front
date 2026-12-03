import type { PropKind } from './types'

export type GridCellLike = {
  metatileId: number
  collision: number
  elevation: number
}

export type RectArea = {
  x: number
  y: number
  w: number
  h: number
}

export type ClearTileInstruction = {
  x: number
  y: number
  clearGround: boolean
  clearOverhead: boolean
}

export type DetectedProp = {
  id: string
  kind: PropKind
  variant?: string
  x: number
  y: number
  w: number
  h: number
  heightSampleX: number
  heightSampleY: number
}

export type ArchSpec = {
  id: string
  kind: 'entrance-arch' | 'arena-arch'
  x: number
  y: number
  w: number
  h: number
  heightSampleX: number
  heightSampleY: number
  overheadClearRect: RectArea
  pillarClearTiles: { x: number; y: number }[]
}

/**
 * Pass-under monumental arches of the Battle Frontier:
 * - 3 stone entrance arches along the north boulevard out of Reception Gate (y=60, 55, 50);
 * - 1 traditional dojo entrance gate arch leading into Battle Arena (x=91..99, y=36..38).
 */
export const ENTRANCE_ARCH_SPECS: ArchSpec[] = [
  {
    id: 'entrance-arch-south',
    kind: 'entrance-arch',
    x: 24,
    y: 60,
    w: 5,
    h: 1,
    heightSampleX: 26,
    heightSampleY: 60,
    overheadClearRect: { x: 24, y: 56, w: 5, h: 5 },
    pillarClearTiles: [
      { x: 24, y: 60 },
      { x: 28, y: 60 },
    ],
  },
  {
    id: 'entrance-arch-mid',
    kind: 'entrance-arch',
    x: 24,
    y: 55,
    w: 5,
    h: 1,
    heightSampleX: 26,
    heightSampleY: 55,
    overheadClearRect: { x: 24, y: 51, w: 5, h: 5 },
    pillarClearTiles: [
      { x: 24, y: 55 },
      { x: 28, y: 55 },
    ],
  },
  {
    id: 'entrance-arch-north',
    kind: 'entrance-arch',
    x: 24,
    y: 50,
    w: 5,
    h: 1,
    heightSampleX: 26,
    heightSampleY: 50,
    // The arch artwork spans the 4 rows above the pillar row (y=46..49), like the other two arches.
    overheadClearRect: { x: 24, y: 46, w: 5, h: 5 },
    pillarClearTiles: [
      { x: 24, y: 50 },
      { x: 28, y: 50 },
    ],
  },
  {
    id: 'battle-arena-gate-arch',
    kind: 'arena-arch',
    x: 91,
    y: 37,
    w: 9,
    h: 2,
    heightSampleX: 95,
    heightSampleY: 37,
    overheadClearRect: { x: 91, y: 36, w: 9, h: 3 },
    pillarClearTiles: [
      { x: 91, y: 37 },
      { x: 91, y: 38 },
      { x: 99, y: 37 },
      { x: 99, y: 38 },
    ],
  },
]

// Raised planters: corners + edges, including the middle edge tiles of long planters (0x209/0x211/0x219).
const PLANTER_IDS = new Set([
  0x208, 0x209, 0x20a, 0x210, 0x211, 0x212, 0x218, 0x219, 0x21a,
  0x408, 0x409, 0x40a, 0x410, 0x411, 0x412, 0x418, 0x419, 0x41a,
])

const FLAG_LEFT_IDS = new Set([0x39e, 0x59e])
const FLAG_RIGHT_IDS = new Set([0x39f, 0x59f])
/** Pole stub drawn on the fence row right under a pennant flag. */
const FLAG_POLE_STUB_IDS = new Set([0x3fd, 0x5fd])
/** Flags hung on the side walls of the canals: top (pole + cloth), cloth tip to the east, pole base below. */
const SIDE_FLAG_TOP_IDS = new Set([0x3f6, 0x5f6])
const SIDE_FLAG_TIP_IDS = new Set([0x3f7, 0x5f7])
const SIDE_FLAG_BASE_IDS = new Set([0x3f5, 0x5f5])
/** 2x2 banner flags along the north shore and the south pier: West (0x3c6..) and East (0x5ea..). */
const BANNER_FLAG_SETS: [number, number, number][][] = [
  [
    [0, 0, 0x3c6],
    [1, 0, 0x3c7],
    [0, 1, 0x3ce],
    [1, 1, 0x3cf],
  ],
  [
    [0, 0, 0x5ea],
    [1, 0, 0x5eb],
    [0, 1, 0x5f2],
    [1, 1, 0x5f3],
  ],
]

/**
 * Hoenn trees are 2 tiles wide: crowns (0x0e|0x0f), trunks (0x0c6|0x0c7), bases (0x016|0x017).
 * 0x0ce is a crown drawn over a cliff edge, 0x01d a crown over the plaza edge.
 */
const TREE_BASE_IDS = new Set([0x016, 0x017])
const TREE_TRUNK_IDS = new Set([0x0c6, 0x0c7])
const TREE_CROWN_IDS = new Set([0x00e, 0x00f, 0x01d, 0x0ce])

/** 2x2 boulders: Pyramid desert mounds / Arena boulders (0x0a3..) and garden rocks (0x083..). */
const ROCK_MOUND_SETS: [number, number, number, number][] = [
  [0x0a3, 0x0a4, 0x0ab, 0x0ac],
  [0x083, 0x084, 0x08b, 0x08c],
]

/** Garden / cliff-top fences: corners, edges and straight runs. */
const FENCE_IDS = new Set([0x134, 0x138, 0x13a, 0x140, 0x142, 0x148, 0x149, 0x14a])

/** Arch artwork above the pillar row of the entrance arches (painted on the ground layer too). */
const ARCH_ART_IDS = new Set([
  0x20b, 0x20c, 0x20d, 0x20e, 0x20f, 0x213, 0x214, 0x215, 0x216, 0x217, 0x21e, 0x23c, 0x23d, 0x23e,
])

export type DetectPropsResult = {
  props: DetectedProp[]
  clearTiles: ClearTileInstruction[]
}

function insideAnyRect(x: number, y: number, rects: RectArea[]): boolean {
  for (const r of rects) {
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return true
  }
  return false
}

/**
 * Pure detector scanning stitched pokeemerald map cells by metatileId to locate all
 * 3D environmental props (trees, palms, hedges, bushes, rocks, mounds, flowers, planters,
 * flags, signposts, benches) plus the monumental pass-under arches.
 */
export function detectMapProps(
  cells: GridCellLike[],
  width: number,
  height: number,
  buildingRects: RectArea[],
  opts?: { includeArches?: boolean },
): DetectPropsResult {
  const props: DetectedProp[] = []
  const clearMap = new Map<string, ClearTileInstruction>()
  const consumed = new Uint8Array(width * height)
  let seq = 0

  const idx = (x: number, y: number) => y * width + x
  const inBounds = (x: number, y: number) => x >= 0 && x < width && y >= 0 && y < height
  const idAt = (x: number, y: number) => (inBounds(x, y) ? cells[idx(x, y)].metatileId : -1)

  const addClear = (x: number, y: number, clearGround: boolean, clearOverhead: boolean) => {
    if (!inBounds(x, y) || insideAnyRect(x, y, buildingRects)) return
    const key = `${x},${y}`
    const prev = clearMap.get(key)
    if (prev) {
      prev.clearGround = prev.clearGround || clearGround
      prev.clearOverhead = prev.clearOverhead || clearOverhead
    } else {
      clearMap.set(key, { x, y, clearGround, clearOverhead })
    }
  }

  // 0. Mark building footprints as consumed
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (insideAnyRect(x, y, buildingRects)) {
        consumed[idx(x, y)] = 1
      }
    }
  }

  // 1. Monumental pass-under arches (3 north entrance arches + Battle Arena gate arch)
  if (opts?.includeArches !== false) {
    for (const arch of ENTRANCE_ARCH_SPECS) {
      if (!inBounds(arch.x, arch.y)) continue
      props.push({
        id: arch.id,
        kind: arch.kind,
        x: arch.x,
        y: arch.y,
        w: arch.w,
        h: arch.h,
        heightSampleX: arch.heightSampleX,
        heightSampleY: arch.heightSampleY,
      })
      for (let ty = arch.overheadClearRect.y; ty < arch.overheadClearRect.y + arch.overheadClearRect.h; ty++) {
        for (let tx = arch.overheadClearRect.x; tx < arch.overheadClearRect.x + arch.overheadClearRect.w; tx++) {
          addClear(tx, ty, ARCH_ART_IDS.has(idAt(tx, ty)), true)
        }
      }
      for (const p of arch.pillarClearTiles) {
        if (inBounds(p.x, p.y)) {
          consumed[idx(p.x, p.y)] = 1
          addClear(p.x, p.y, true, true)
        }
      }
    }
  }

  // 2. Palm trees: base (0x016|0x017) absorbs the trunk above (0x0c6|0x0c7) and the crown above
  //    that, or a crown sitting directly on the base (small 1x2 trees: 0x00f over 0x017).
  const absorbAbove = (x: number, y: number, ids: Set<number>): boolean => {
    if (!inBounds(x, y) || consumed[idx(x, y)] || !ids.has(idAt(x, y))) return false
    consumed[idx(x, y)] = 1
    addClear(x, y, true, true)
    return true
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = idx(x, y)
      if (consumed[i]) continue
      if (TREE_BASE_IDS.has(cells[i].metatileId)) {
        consumed[i] = 1
        addClear(x, y, true, true)
        if (absorbAbove(x, y - 1, TREE_TRUNK_IDS)) absorbAbove(x, y - 2, TREE_CROWN_IDS)
        else absorbAbove(x, y - 1, TREE_CROWN_IDS)
        props.push({
          id: `palm-tree-${++seq}`,
          kind: 'palm-tree',
          x,
          y,
          w: 1,
          h: 1,
          heightSampleX: x,
          heightSampleY: y,
        })
      }
    }
  }

  // 3. Hoenn Round Trees (2x2: top 0x1fc/0x1fd, base 0x1e6/0x1e7)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = idx(x, y)
      if (consumed[i]) continue
      if (cells[i].metatileId === 0x1e6 && idAt(x + 1, y) === 0x1e7) {
        const treeTiles: [number, number][] = [
          [x, y],
          [x + 1, y],
        ]
        if (idAt(x, y - 1) === 0x1fc) treeTiles.push([x, y - 1])
        if (idAt(x + 1, y - 1) === 0x1fd) treeTiles.push([x + 1, y - 1])
        for (const [tx, ty] of treeTiles) {
          if (inBounds(tx, ty)) {
            consumed[idx(tx, ty)] = 1
            addClear(tx, ty, true, true)
          }
        }
        props.push({
          id: `round-tree-${++seq}`,
          kind: 'round-tree',
          x,
          y: Math.max(0, y - 1),
          w: 2,
          h: 2,
          heightSampleX: x,
          heightSampleY: y,
        })
      }
    }
  }

  // 4. Giant 2x2 Rock Mounds (see ROCK_MOUND_SETS)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = idx(x, y)
      if (consumed[i]) continue
      const isMound = ROCK_MOUND_SETS.some(
        ([tl, tr, bl, br]) =>
          cells[i].metatileId === tl &&
          idAt(x + 1, y) === tr &&
          idAt(x, y + 1) === bl &&
          idAt(x + 1, y + 1) === br,
      )
      if (isMound) {
        for (let dy = 0; dy < 2; dy++) {
          for (let dx = 0; dx < 2; dx++) {
            consumed[idx(x + dx, y + dy)] = 1
            addClear(x + dx, y + dy, true, true)
          }
        }
        props.push({
          id: `rock-mound-${++seq}`,
          kind: 'rock-mound',
          x,
          y,
          w: 2,
          h: 2,
          heightSampleX: x,
          heightSampleY: y + 1,
        })
      }
    }
  }

  // 5. Raised Rectangular Flower Planters (connected components of PLANTER_IDS)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = idx(x, y)
      if (consumed[i] || !PLANTER_IDS.has(cells[i].metatileId)) continue
      const queue: [number, number][] = [[x, y]]
      consumed[i] = 1
      let minX = x
      let maxX = x
      let minY = y
      let maxY = y
      while (queue.length > 0) {
        const [cx, cy] = queue.shift()!
        addClear(cx, cy, true, true)
        minX = Math.min(minX, cx)
        maxX = Math.max(maxX, cx)
        minY = Math.min(minY, cy)
        maxY = Math.max(maxY, cy)
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = cx + dx
          const ny = cy + dy
          if (!inBounds(nx, ny)) continue
          const ni = idx(nx, ny)
          if (!consumed[ni] && PLANTER_IDS.has(cells[ni].metatileId)) {
            consumed[ni] = 1
            queue.push([nx, ny])
          }
        }
      }
      props.push({
        id: `flower-planter-${++seq}`,
        kind: 'flower-planter',
        x: minX,
        y: minY,
        w: maxX - minX + 1,
        h: maxY - minY + 1,
        heightSampleX: minX,
        heightSampleY: Math.min(height - 1, maxY + 1),
      })
    }
  }

  // 6. Waving Frontier Flags (2-tile horizontal pair: left pole 0x39e/0x59e + right tip 0x39f/0x59f)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = idx(x, y)
      if (consumed[i]) continue
      const id = cells[i].metatileId
      if (FLAG_LEFT_IDS.has(id)) {
        consumed[i] = 1
        addClear(x, y, true, true)
        if (inBounds(x + 1, y) && FLAG_RIGHT_IDS.has(idAt(x + 1, y)) && !consumed[idx(x + 1, y)]) {
          consumed[idx(x + 1, y)] = 1
          addClear(x + 1, y, true, true)
        }
        absorbAbove(x, y + 1, FLAG_POLE_STUB_IDS)
        props.push({
          id: `flag-${++seq}`,
          kind: 'flag',
          x,
          y,
          w: 1,
          h: 1,
          heightSampleX: x,
          heightSampleY: y,
        })
      }
    }
  }
  // Catch any standalone flag right-tip tile at a seam (e.g. x=55/56)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = idx(x, y)
      if (consumed[i]) continue
      if (FLAG_RIGHT_IDS.has(cells[i].metatileId)) {
        consumed[i] = 1
        addClear(x, y, true, true)
        props.push({
          id: `flag-${++seq}`,
          kind: 'flag',
          x,
          y,
          w: 1,
          h: 1,
          heightSampleX: x,
          heightSampleY: y,
        })
      }
    }
  }

  // 6b. Wall-side flags (variant 'side') and 2x2 banner flags (variant 'banner')
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = idx(x, y)
      if (consumed[i]) continue
      const id = cells[i].metatileId
      if (SIDE_FLAG_TOP_IDS.has(id)) {
        consumed[i] = 1
        addClear(x, y, true, true)
        absorbAbove(x + 1, y, SIDE_FLAG_TIP_IDS)
        absorbAbove(x, y + 1, SIDE_FLAG_BASE_IDS)
        props.push({
          id: `flag-${++seq}`,
          kind: 'flag',
          variant: 'side',
          x,
          y,
          w: 1,
          h: 1,
          // The pole stands on the canal wall; sample the plaza the cloth hangs over.
          heightSampleX: Math.min(width - 1, x + 1),
          heightSampleY: y,
        })
      }
      const banner = BANNER_FLAG_SETS.find((set) =>
        set.every(([dx, dy, tid]) => idAt(x + dx, y + dy) === tid && !consumed[idx(x + dx, y + dy)]),
      )
      if (banner) {
        for (const [dx, dy] of banner) {
          consumed[idx(x + dx, y + dy)] = 1
          addClear(x + dx, y + dy, true, true)
        }
        props.push({
          id: `flag-${++seq}`,
          kind: 'flag',
          variant: 'banner',
          x,
          y,
          w: 1,
          h: 1,
          heightSampleX: x,
          heightSampleY: Math.min(height - 1, y + 1),
        })
      }
    }
  }

  // 6c. Fences: one post per tile, rails toward fence neighbours (variant = connected sides, "nesw" order)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = idx(x, y)
      if (consumed[i] || !FENCE_IDS.has(cells[i].metatileId)) continue
      const sides = (
        [
          ['n', 0, -1],
          ['e', 1, 0],
          ['s', 0, 1],
          ['w', -1, 0],
        ] as const
      )
        .filter(([, dx, dy]) => FENCE_IDS.has(idAt(x + dx, y + dy)))
        .map(([s]) => s)
        .join('')
      consumed[i] = 1
      addClear(x, y, true, true)
      props.push({
        id: `fence-${++seq}`,
        kind: 'fence',
        variant: sides,
        x,
        y,
        w: 1,
        h: 1,
        heightSampleX: x,
        heightSampleY: y,
      })
    }
  }

  // 7. Single-tile props: hedges, round bushes, potted shrubs, small rocks, flowers, signposts, benches
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = idx(x, y)
      if (consumed[i]) continue
      const id = cells[i].metatileId
      let kind: PropKind | null = null
      let variant: string | undefined

      if (TREE_CROWN_IDS.has(id)) {
        const below = idAt(x, y + 1)
        if (TREE_TRUNK_IDS.has(below) || TREE_BASE_IDS.has(below)) {
          // Crown of the trunk/base right below: that tile's 3D prop already represents it.
          consumed[i] = 1
          addClear(x, y, true, true)
          continue
        }
        kind = 'hedge'
      } else if (TREE_TRUNK_IDS.has(id)) {
        kind = 'hedge'
      } else if (id === 0x402 || id === 0x403) {
        kind = 'round-bush'
      } else if (id === 0x007) {
        kind = 'potted-shrub'
      } else if (id === 0x0e0) {
        kind = 'small-rock'
      } else if (id === 0x004) {
        kind = 'flower-patch'
      } else if (id === 0x003) {
        kind = 'signpost'
        variant = 'metal'
      } else if (id === 0x005 || id === 0x006) {
        kind = 'bench'
        variant = id === 0x005 ? 'west' : 'east'
      }

      if (kind) {
        consumed[i] = 1
        addClear(x, y, true, true)
        props.push({
          id: `${kind}-${++seq}`,
          kind,
          variant,
          x,
          y,
          w: 1,
          h: 1,
          heightSampleX: x,
          heightSampleY: y,
        })
      }
    }
  }

  return {
    props,
    clearTiles: Array.from(clearMap.values()),
  }
}
