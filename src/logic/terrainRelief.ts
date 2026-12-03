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

export const BASE_TERRAIN_HEIGHT: Record<TerrainKind, number> = {
  water: -0.55,
  soil: -0.03,
  grass: 0.0,
  plaza: 0.07,
  stairs: 0.04,
  cliff: 0.55,
  building: 0.07,
}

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

export function classifyTerrainTile(
  stats: TileColorStats,
  blocked: boolean,
  behavior: number,
  elevation: number,
): TerrainKind {
  // 1. Water & waterfalls (MB_POND_WATER=0x10, MB_DEEP_WATER=0x12, MB_WATERFALL=0x13, MB_OCEAN_WATER=0x15)
  if (
    behavior === 0x15 ||
    behavior === 0x13 ||
    behavior === 0x10 ||
    behavior === 0x12 ||
    (elevation === 1 && stats.b > stats.r + 25 && stats.b > stats.g + 12) ||
    (blocked && stats.b > stats.r + 38 && stats.b > stats.g + 22 && stats.b > 135)
  ) {
    return 'water'
  }

  // 2. Mountain tops & unidirectional ledges & Hoenn brown-mauve cliff rocks
  if (
    behavior === 0x0c ||
    (behavior >= 0x38 && behavior <= 0x3f) ||
    (blocked &&
      stats.r > stats.g + 16 &&
      stats.r >= stats.b + 10 &&
      stats.r >= 92 &&
      stats.r <= 195 &&
      stats.g >= 62 &&
      stats.g <= 148)
  ) {
    return 'cliff'
  }

  // 3. Stairs: walkable neutral stone steps (horizontal striping or Frontier step gray)
  if (!blocked) {
    const isNeutralGray =
      Math.abs(stats.r - stats.g) <= 10 &&
      Math.abs(stats.g - stats.b) <= 12 &&
      stats.r >= 150 &&
      stats.r <= 205
    const isHorizontalSteps =
      stats.rowContrast > 14 && stats.rowContrast > stats.colContrast * 1.8 && stats.r >= 130
    if (isNeutralGray || isHorizontalSteps) {
      return 'stairs'
    }
  }

  // 4. Soil / sand / dirt paths (warm ochre/tan)
  if (
    !blocked &&
    stats.r > stats.b + 24 &&
    stats.g > stats.b + 14 &&
    stats.r >= 155
  ) {
    return 'soil'
  }

  // 5. Grass / emerald turf (and foliage/trees stay at ground/mound height, not boxy buildings)
  if (stats.g > stats.r + 14 && stats.g >= stats.b - 6) {
    return 'grass'
  }

  // 6. Bright stone plaza / walkways
  if (!blocked && stats.r >= 160 && stats.g >= 188 && stats.b >= 188) {
    return 'plaza'
  }

  // 7. Remaining blocked tiles (building roofs, walls, pillars, fences)
  if (blocked) {
    return 'building'
  }

  return 'soil'
}

export function computeTerrainHeights(
  kinds: number[],
  behaviors: number[],
  width: number,
  height: number,
): number[] {
  const heights = new Array<number>(width * height)

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x
      const kind = TERRAIN_ID_TO_KIND[kinds[idx]] ?? 'grass'
      const beh = behaviors[idx] ?? 0

      if (kind === 'water') {
        heights[idx] = beh === 0x13 ? -0.22 : BASE_TERRAIN_HEIGHT.water
        continue
      }

      if (kind === 'cliff') {
        // Count cliff neighbors to create multi-tiered rocky ridges
        let cliffNeighbors = 0
        const dirs = [
          [0, -1],
          [0, 1],
          [-1, 0],
          [1, 0],
        ]
        for (const [dx, dy] of dirs) {
          const nx = x + dx
          const ny = y + dy
          if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
            if (kinds[ny * width + nx] === TERRAIN_KIND_ID.cliff) cliffNeighbors++
          }
        }
        const isRidge = beh === 0x0c || cliffNeighbors >= 3
        heights[idx] = isRidge ? 0.85 : BASE_TERRAIN_HEIGHT.cliff
        continue
      }

      heights[idx] = BASE_TERRAIN_HEIGHT[kind]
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
  buildingRelief = 0.35,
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
