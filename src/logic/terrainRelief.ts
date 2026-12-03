export type TerrainKind = 'grass' | 'soil' | 'plaza' | 'stairs' | 'cliff' | 'water' | 'building'

export const TERRAIN_KIND_ID: Record<TerrainKind, number> = {
  grass: 0,
  soil: 1,
  plaza: 2,
  stairs: 3,
  cliff: 4,
  water: 5,
  building: 6,
}

export const TERRAIN_ID_TO_KIND: TerrainKind[] = [
  'grass',
  'soil',
  'plaza',
  'stairs',
  'cliff',
  'water',
  'building',
]

export const WATER_LEVEL = -1.1
export const WATERFALL_LEVEL = -0.45
export const TERRACE_STEP_HEIGHT = 0.85

export type TileColorStats = {
  r: number
  g: number
  b: number
  rowContrast: number
  colContrast: number
}

export function computeTileColorStats(
  rgba: Uint8ClampedArray | Uint8Array,
  imgWidth: number,
  ox: number,
  oy: number,
  tilePx = 16,
): TileColorStats {
  let rSum = 0
  let gSum = 0
  let bSum = 0
  const luma = new Float32Array(tilePx * tilePx)

  for (let y = 0; y < tilePx; y++) {
    for (let x = 0; x < tilePx; x++) {
      const p = ((oy + y) * imgWidth + (ox + x)) * 4
      const r = rgba[p]
      const g = rgba[p + 1]
      const b = rgba[p + 2]
      rSum += r
      gSum += g
      bSum += b
      luma[y * tilePx + x] = 0.299 * r + 0.587 * g + 0.114 * b
    }
  }

  let rowDiff = 0
  let colDiff = 0
  for (let y = 0; y < tilePx; y++) {
    for (let x = 0; x < tilePx; x++) {
      const v = luma[y * tilePx + x]
      if (y > 0) rowDiff += Math.abs(v - luma[(y - 1) * tilePx + x])
      if (x > 0) colDiff += Math.abs(v - luma[y * tilePx + (x - 1)])
    }
  }

  const n = tilePx * tilePx
  return {
    r: rSum / n,
    g: gSum / n,
    b: bSum / n,
    rowContrast: rowDiff / (tilePx * (tilePx - 1)),
    colContrast: colDiff / (tilePx * (tilePx - 1)),
  }
}

// Exact primary/general Hoenn metatile IDs from pokeemerald-expansion
function isPrimaryCliffMetatile(id: number): boolean {
  if (id >= 0x070 && id <= 0x07f && id !== 0x071) return true
  if (id >= 0x080 && id <= 0x08f) return true
  if (id >= 0x0a0 && id <= 0x0ae) return true
  return false
}

function isPrimaryWaterMetatile(id: number): boolean {
  return id >= 0x150 && id <= 0x19f
}

function isPrimaryStairsMetatile(id: number): boolean {
  return id === 0x0cf || id === 0x0af
}

function isPrimarySandSoilMetatile(id: number): boolean {
  return (id >= 0x120 && id <= 0x12f) || id === 0x01d
}

function isPrimaryPlazaMetatile(id: number): boolean {
  return id === 0x05e || (id >= 0x100 && id <= 0x11f)
}

function isPrimaryGrassOrTreeMetatile(id: number): boolean {
  return (
    id === 0x001 ||
    (id >= 0x003 && id <= 0x017) ||
    id === 0x071 ||
    id === 0x0b3 ||
    id === 0x0b9 ||
    id === 0x0c1 ||
    (id >= 0x0c6 && id <= 0x0ce)
  )
}

/**
 * Classifies a tile using exact pokeemerald metatile IDs first, falling back to behavior/RGB only for secondary tiles.
 */
export function classifyTerrainTile(
  stats: TileColorStats,
  blocked: boolean,
  behavior: number,
  elevation: number,
  globalMetatileId?: number,
): TerrainKind {
  // 1. Behavior-based water & waterfalls
  if (behavior === 0x15 || behavior === 0x13 || behavior === 0x10 || behavior === 0x12) {
    return 'water'
  }

  // 2. Behavior-based ledges (barranco unidirecional) & mountain rim
  if (behavior === 0x0c || (behavior >= 0x38 && behavior <= 0x3f)) {
    return 'cliff'
  }

  // 3. Exact primary/general metatile IDs (zero confusion between cliffs and building roofs!)
  if (globalMetatileId !== undefined && globalMetatileId < 512) {
    if (isPrimaryWaterMetatile(globalMetatileId)) return 'water'
    if (isPrimaryCliffMetatile(globalMetatileId)) return 'cliff'
    if (isPrimaryStairsMetatile(globalMetatileId)) return 'stairs'
    if (isPrimarySandSoilMetatile(globalMetatileId)) return 'soil'
    if (isPrimaryPlazaMetatile(globalMetatileId)) return 'plaza'
    if (isPrimaryGrassOrTreeMetatile(globalMetatileId)) return 'grass'
  }

  // 4. Secondary tileset pier retaining walls (0x21c, 0x224 in OutsideWest): they are the vertical
  //    face of a man-made pier, not a natural slope. As 'building' they inherit the deck's tier and
  //    the drop to the ocean is rendered as a vertical side wall instead of a harmonic cliff ramp.
  if (globalMetatileId !== undefined && globalMetatileId >= 512) {
    const localSec = (globalMetatileId - 512) % 512
    if (localSec === 0x1c || localSec === 0x24) {
      return 'building'
    }
  }

  // 5. Fallback for secondary tileset tiles (including blocked ocean waves/rocks/edges in secondary tilesets)
  if (
    (elevation === 1 && stats.b > stats.r + 25 && stats.b > stats.g + 12) ||
    (stats.b > stats.r + 34 && stats.b > stats.g + 16 && stats.b > 125)
  ) {
    return 'water'
  }

  if (!blocked) {
    const isNeutralGray =
      Math.abs(stats.r - stats.g) <= 8 &&
      Math.abs(stats.g - stats.b) <= 10 &&
      stats.r >= 170 &&
      stats.r <= 198
    if (isNeutralGray && stats.rowContrast > 12) {
      return 'stairs'
    }
    if (stats.r > stats.b + 24 && stats.g > stats.b + 14 && stats.r >= 155) {
      return 'soil'
    }
    if (stats.g > stats.r + 14 && stats.g >= stats.b - 6) {
      return 'grass'
    }
    if (stats.r >= 160 && stats.g >= 188 && stats.b >= 188) {
      return 'plaza'
    }
    return 'soil'
  }

  // Blocked secondary green trees/hedges stay at ground level (not boxy buildings)
  if (stats.g > stats.r + 14 && stats.g >= stats.b - 6) {
    return 'grass'
  }

  return 'building'
}

/**
 * Computes true 3D topography:
 * - Ocean sits at WATER_LEVEL (-1.10), waterfalls cascade down (-0.45)
 * - Walkable plateaus get discrete terrace tiers (0 = main island, +1 = upper terraces north of stairs)
 * - Buildings & trees inherit the height of their adjacent walkable plateau
 * - Cliffs (barrancos) and stairs NEVER rise above their upper plateau; they smoothly DESCEND
 *   from the upper plateau down to the lower terrace or ocean via harmonic interpolation!
 */
export function computeTerrainHeights(
  kinds: number[],
  behaviors: number[],
  width: number,
  height: number,
  spawn: { x: number; y: number } = { x: Math.floor(width / 2), y: Math.floor(height / 2) },
  blocked?: boolean[],
): number[] {
  const total = width * height
  const idx = (x: number, y: number) => y * width + x
  const inBounds = (x: number, y: number) => x >= 0 && x < width && y >= 0 && y < height

  const isBarrier = (k: number) =>
    k === TERRAIN_KIND_ID.water || k === TERRAIN_KIND_ID.cliff || k === TERRAIN_KIND_ID.stairs

  const isWalkableLand = (i: number) => !isBarrier(kinds[i]) && !(blocked && blocked[i])

  // 1. Connected components of WALKABLE flat land (blocked buildings/trees cannot bridge across cliffs!)
  const compId = new Int32Array(total).fill(-1)
  let compCount = 0
  const dirs = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ]

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const start = idx(x, y)
      if (compId[start] !== -1 || !isWalkableLand(start)) continue

      const id = compCount++
      const queue = [start]
      compId[start] = id
      while (queue.length > 0) {
        const cur = queue.shift()!
        const cx = cur % width
        const cy = Math.floor(cur / width)
        for (const [dx, dy] of dirs) {
          const nx = cx + dx
          const ny = cy + dy
          if (!inBounds(nx, ny)) continue
          const ni = idx(nx, ny)
          if (compId[ni] === -1 && isWalkableLand(ni)) {
            compId[ni] = id
            queue.push(ni)
          }
        }
      }
    }
  }

  // 2. Discover terrace tier transitions across vertical runs of STAIRS (north = +1 tier, south = -1 tier)
  const edges = new Map<number, Map<number, number>>() // fromComp -> (toComp -> deltaTier)
  const addEdge = (a: number, b: number, delta: number) => {
    if (a < 0 || b < 0 || a === b) return
    let m = edges.get(a)
    if (!m) {
      m = new Map()
      edges.set(a, m)
    }
    if (!m.has(b)) m.set(b, delta)
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (kinds[idx(x, y)] !== TERRAIN_KIND_ID.stairs) continue
      if (y > 0 && kinds[idx(x, y - 1)] === TERRAIN_KIND_ID.stairs) continue

      let botY = y
      while (botY + 1 < height && kinds[idx(x, botY + 1)] === TERRAIN_KIND_ID.stairs) {
        botY++
      }

      const northComp = y > 0 ? compId[idx(x, y - 1)] : -1
      const southComp = botY + 1 < height ? compId[idx(x, botY + 1)] : -1
      if (northComp >= 0 && southComp >= 0 && northComp !== southComp) {
        addEdge(southComp, northComp, 1)
        addEdge(northComp, southComp, -1)
      }
    }
  }

  // Assign terrace tiers via BFS from spawn's component (default tier 0)
  const compTier = new Int32Array(compCount).fill(0)
  const compVisited = new Uint8Array(compCount)
  const spawnComp = inBounds(spawn.x, spawn.y) ? compId[idx(spawn.x, spawn.y)] : -1
  if (spawnComp >= 0) {
    const q = [spawnComp]
    compVisited[spawnComp] = 1
    compTier[spawnComp] = 0
    while (q.length > 0) {
      const c = q.shift()!
      const neighbors = edges.get(c)
      if (!neighbors) continue
      for (const [nextC, delta] of neighbors.entries()) {
        if (!compVisited[nextC]) {
          compVisited[nextC] = 1
          compTier[nextC] = compTier[c] + delta
          q.push(nextC)
        }
      }
    }
  }

  // 2b. Propagate terrace tier from walkable tiles into adjacent blocked non-barrier tiles (buildings/trees)
  //     Prefer expanding northward (from front door up into building footprint!) first
  const tileTier = new Int32Array(total).fill(-999)
  const tierQueue: number[] = []
  for (let i = 0; i < total; i++) {
    if (compId[i] >= 0) {
      tileTier[i] = compTier[compId[i]]
      tierQueue.push(i)
    }
  }
  const propDirs = [
    [0, -1], // north (from front door into building)
    [-1, 0],
    [1, 0],
    [0, 1],
  ]
  while (tierQueue.length > 0) {
    const cur = tierQueue.shift()!
    const cx = cur % width
    const cy = Math.floor(cur / width)
    for (const [dx, dy] of propDirs) {
      const nx = cx + dx
      const ny = cy + dy
      if (!inBounds(nx, ny)) continue
      const ni = idx(nx, ny)
      if (tileTier[ni] === -999 && !isBarrier(kinds[ni])) {
        tileTier[ni] = tileTier[cur]
        tierQueue.push(ni)
      }
    }
  }

  // 3. Assign pinned heights to water and land plateaus
  const heights = new Array<number>(total).fill(0)
  const pinned = new Uint8Array(total)

  for (let i = 0; i < total; i++) {
    const k = kinds[i]
    const beh = behaviors[i] ?? 0
    if (k === TERRAIN_KIND_ID.water) {
      heights[i] = beh === 0x13 ? WATERFALL_LEVEL : WATER_LEVEL
      pinned[i] = 1
    } else if (!isBarrier(k)) {
      const tier = tileTier[i] !== -999 ? tileTier[i] : 0
      const baseTierH = tier * TERRACE_STEP_HEIGHT
      const microOffset =
        k === TERRAIN_KIND_ID.plaza
          ? 0.04
          : k === TERRAIN_KIND_ID.soil
            ? -0.02
            : 0.0
      heights[i] = baseTierH + microOffset
      pinned[i] = 1
    } else {
      heights[i] = WATER_LEVEL * 0.5
    }
  }

  // 4. Harmonic (Laplace) interpolation for cliff (barranco) and stair tiles:
  //    every barranco smoothly descends from its adjacent upper plateau down to the sea / lower plateau!
  const nextH = new Float64Array(heights)
  const verticalDirs = [
    [0, -1],
    [0, 1],
  ]
  for (let iter = 0; iter < 32; iter++) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = idx(x, y)
        if (pinned[i]) continue

        const activeDirs = kinds[i] === TERRAIN_KIND_ID.stairs ? verticalDirs : dirs
        let sum = 0
        let count = 0
        for (const [dx, dy] of activeDirs) {
          const nx = x + dx
          const ny = y + dy
          if (inBounds(nx, ny)) {
            sum += heights[idx(nx, ny)]
            count++
          }
        }
        nextH[i] = count > 0 ? sum / count : WATER_LEVEL
      }
    }
    for (let i = 0; i < total; i++) {
      if (!pinned[i]) heights[i] = nextH[i]
    }
  }

  return heights
}

export function getEffectiveTileHeight(
  terrainHeights: number[] | undefined,
  terrainKinds: number[] | undefined,
  width: number,
  x: number,
  y: number,
  terrainRelief = 1.0,
  buildingRelief = 0.0,
): number {
  if (!terrainHeights || !terrainKinds) return 0
  const height = Math.floor(terrainHeights.length / width)
  const cx = Math.max(0, Math.min(width - 1, x))
  const cy = Math.max(0, Math.min(height - 1, y))
  const idx = cy * width + cx
  const base = terrainHeights[idx] ?? 0
  const kind = TERRAIN_ID_TO_KIND[terrainKinds[idx]] ?? 'grass'

  if (kind === 'building') {
    return base * terrainRelief + buildingRelief
  }
  return base * terrainRelief
}
