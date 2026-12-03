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
    overheadClearRect: { x: 24, y: 48, w: 5, h: 3 },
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

const PLANTER_IDS = new Set([
  0x208, 0x20a, 0x210, 0x212, 0x218, 0x21a,
  0x408, 0x40a, 0x410, 0x412, 0x418, 0x41a,
])

const FLAG_LEFT_IDS = new Set([0x39e, 0x59e])
const FLAG_RIGHT_IDS = new Set([0x39f, 0x59f])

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
          addClear(tx, ty, false, true)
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

  // 2. Palm trees (1x3 vertical: base 0x016, mid 0x0c6 above, optional top 0x00e above mid)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = idx(x, y)
      if (consumed[i]) continue
      if (cells[i].metatileId === 0x016) {
        consumed[i] = 1
        addClear(x, y, true, true)
        if (inBounds(x, y - 1) && idAt(x, y - 1) === 0x0c6 && !consumed[idx(x, y - 1)]) {
          consumed[idx(x, y - 1)] = 1
          addClear(x, y - 1, true, true)
        }
        if (inBounds(x, y - 2) && idAt(x, y - 2) === 0x00e && !consumed[idx(x, y - 2)]) {
          consumed[idx(x, y - 2)] = 1
          addClear(x, y - 2, true, true)
        }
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

  // 4. Giant 2x2 Rock Mounds (Battle Pyramid desert mounds & Battle Arena boulders: 0x0a3/0x0a4 + 0x0ab/0x0ac)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = idx(x, y)
      if (consumed[i]) continue
      if (
        cells[i].metatileId === 0x0a3 &&
        idAt(x + 1, y) === 0x0a4 &&
        idAt(x, y + 1) === 0x0ab &&
        idAt(x + 1, y + 1) === 0x0ac
      ) {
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

  // 7. Single-tile props: hedges, round bushes, potted shrubs, small rocks, flowers, signposts, benches
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = idx(x, y)
      if (consumed[i]) continue
      const id = cells[i].metatileId
      let kind: PropKind | null = null
      let variant: string | undefined

      if (id === 0x0c6) {
        kind = 'hedge'
      } else if (id === 0x402) {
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
