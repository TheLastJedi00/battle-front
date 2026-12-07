import {
  FURNITURE_DEFAULT_HEIGHT,
  type FurnitureKind,
  type InteriorCellKind,
  type InteriorCounterSegment,
  type InteriorFurniture,
  type InteriorStructure,
  type InteriorStructureOverrides,
  type TilePos,
} from './types'

export const COUNTER_HEIGHT = 0.9

export type ClassifyInteriorInput = {
  width: number
  height: number
  /** Ground layer atlas slots (0 = empty). */
  ground: number[]
  blocked: boolean[]
  behaviors: number[]
  mbCounter: number
  /** Cells the player can stand on or interact with: warps, spawn and NPC positions. */
  seeds: TilePos[]
  /** Atlas slots whose pixels are fully black/transparent (outside the room). */
  voidSlots: number[]
  overrides?: InteriorStructureOverrides
}

const NEIGHBOURS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]

/**
 * 4-neighbour flood fill over non-blocked cells. A seed on a blocked cell is
 * marked reachable but never expanded (e.g. an NPC standing behind a desk).
 */
export function computeReachable(
  width: number,
  height: number,
  blocked: boolean[],
  seeds: TilePos[],
): boolean[] {
  const reachable = new Array<boolean>(width * height).fill(false)
  const queue: number[] = []
  for (const s of seeds) {
    if (s.x < 0 || s.y < 0 || s.x >= width || s.y >= height) continue
    const i = s.y * width + s.x
    if (reachable[i]) continue
    reachable[i] = true
    if (!blocked[i]) queue.push(i)
  }
  while (queue.length > 0) {
    const i = queue.shift()!
    const x = i % width
    const y = (i - x) / width
    for (const [dx, dy] of NEIGHBOURS) {
      const nx = x + dx
      const ny = y + dy
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
      const n = ny * width + nx
      if (reachable[n] || blocked[n]) continue
      reachable[n] = true
      queue.push(n)
    }
  }
  return reachable
}

function groupComponents(
  width: number,
  height: number,
  isMember: (i: number) => boolean,
): number[][] {
  const seen = new Array<boolean>(width * height).fill(false)
  const groups: number[][] = []
  for (let start = 0; start < width * height; start++) {
    if (seen[start] || !isMember(start)) continue
    const group: number[] = []
    const queue = [start]
    seen[start] = true
    while (queue.length > 0) {
      const i = queue.shift()!
      group.push(i)
      const x = i % width
      const y = (i - x) / width
      for (const [dx, dy] of NEIGHBOURS) {
        const nx = x + dx
        const ny = y + dy
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
        const n = ny * width + nx
        if (seen[n] || !isMember(n)) continue
        seen[n] = true
        queue.push(n)
      }
    }
    group.sort((a, b) => a - b)
    groups.push(group)
  }
  return groups
}

/**
 * Classifies every interior cell for 3D rendering only (collision is untouched).
 * Priority: void → floorCells → counter → wall → furniture → floor.
 */
export function classifyInteriorStructure(input: ClassifyInteriorInput): InteriorStructure {
  const { width, height, ground, blocked, behaviors, mbCounter, seeds, overrides = {} } = input
  const total = width * height
  const idx = (p: TilePos) => p.y * width + p.x
  const inBounds = (p: TilePos) => p.x >= 0 && p.y >= 0 && p.x < width && p.y < height
  const voidSet = new Set(input.voidSlots)

  const kinds = new Array<InteriorCellKind | null>(total).fill(null)
  const reachable = computeReachable(width, height, blocked, seeds)

  // 1. void
  for (let i = 0; i < total; i++) {
    if (!ground[i] || ground[i] <= 0 || voidSet.has(ground[i])) kinds[i] = 'void'
  }

  // 2. forced floor (manifest exceptions)
  for (const p of overrides.floorCells ?? []) {
    if (inBounds(p) && kinds[idx(p)] !== 'void') kinds[idx(p)] = 'floor'
  }

  // 3. counters
  const desks = new Set(
    (overrides.receptionDesks ?? [])
      .filter(inBounds)
      .map(idx)
      .filter((i) => blocked[i]),
  )
  for (let i = 0; i < total; i++) {
    if (kinds[i] !== null) continue
    if (behaviors[i] === mbCounter || desks.has(i)) kinds[i] = 'counter'
  }

  // 4a. forced walls (never over void, forced floor or counters)
  const forceWall = (i: number) => {
    if (kinds[i] === null) kinds[i] = 'wall'
  }
  for (const row of overrides.wallRows ?? []) {
    if (row < 0 || row >= height) continue
    for (let x = 0; x < width; x++) forceWall(row * width + x)
  }
  for (const p of overrides.wallCells ?? []) {
    if (inBounds(p)) forceWall(idx(p))
  }

  // 4b. back wall: per column, top-down until the first reachable walkable cell
  if (!overrides.noBackWall) {
    const cap = overrides.backWallHeight ?? Number.POSITIVE_INFINITY
    for (let x = 0; x < width; x++) {
      let y = 0
      while (y < height && kinds[y * width + x] === 'void') y++
      let count = 0
      for (; y < height && count < cap; y++, count++) {
        const i = y * width + x
        if (kinds[i] === 'wall') continue
        if (kinds[i] !== null) break
        if (!blocked[i] && reachable[i]) break
        kinds[i] = 'wall'
      }
    }
  }

  // 4c. interior wall runs hanging from a wall/void above reachable floor
  for (let x = 0; x < width; x++) {
    let y = 0
    while (y < height) {
      const i = y * width + x
      if (kinds[i] !== null || !blocked[i]) {
        y++
        continue
      }
      let end = y
      while (end + 1 < height) {
        const n = (end + 1) * width + x
        if (kinds[n] !== null || !blocked[n]) break
        end++
      }
      const above = y > 0 ? kinds[(y - 1) * width + x] : null
      const below = end + 1 < height ? (end + 1) * width + x : -1
      // With a back wall cap, runs below the capped wall stay furniture (raised platforms, desks).
      const hangs = above === 'void' || (above === 'wall' && overrides.backWallHeight === undefined)
      const facesFloor = below >= 0 && !blocked[below] && reachable[below]
      if (hangs && facesFloor) {
        for (let yy = y; yy <= end; yy++) kinds[yy * width + x] = 'wall'
      }
      y = end + 1
    }
  }

  // 5. furniture: remaining blocked cells
  for (let i = 0; i < total; i++) {
    if (kinds[i] === null && blocked[i] && !overrides.flatFurniture) kinds[i] = 'furniture'
  }
  // 6. floor
  for (let i = 0; i < total; i++) {
    if (kinds[i] === null) kinds[i] = 'floor'
  }
  const cellKinds = kinds as InteriorCellKind[]

  const toPos = (i: number): TilePos => ({ x: i % width, y: Math.floor(i / width) })

  const counters: InteriorCounterSegment[] = groupComponents(
    width,
    height,
    (i) => cellKinds[i] === 'counter',
  ).map((g) => ({ cells: g.map(toPos), height: COUNTER_HEIGHT }))

  const furnitureOverrides = (overrides.furniture ?? []).filter((f) => inBounds(f.at))
  const furniture: InteriorFurniture[] = groupComponents(
    width,
    height,
    (i) => cellKinds[i] === 'furniture',
  ).map((g) => {
    const cells = g.map(toPos)
    const members = new Set(g)
    const override = furnitureOverrides.find((f) => members.has(idx(f.at)))
    const kind: FurnitureKind = override?.kind ?? 'generic'
    const xs = cells.map((c) => c.x)
    const ys = cells.map((c) => c.y)
    const minX = Math.min(...xs)
    const minY = Math.min(...ys)
    return {
      id: `furn-${minX}-${minY}`,
      kind,
      height: override?.height ?? FURNITURE_DEFAULT_HEIGHT[kind],
      cells,
      minX,
      minY,
      maxX: Math.max(...xs),
      maxY: Math.max(...ys),
    }
  })

  const wallHeights: number[] = []
  for (let x = 0; x < width; x++) {
    let y = 0
    while (y < height && cellKinds[y * width + x] === 'void') y++
    let h = 0
    while (y < height && cellKinds[y * width + x] === 'wall') {
      h++
      y++
    }
    wallHeights.push(h)
  }

  const countSlots = (filter: (i: number) => boolean) => {
    const counts = new Map<number, number>()
    for (let i = 0; i < total; i++) {
      if (cellKinds[i] !== 'floor' || !filter(i)) continue
      counts.set(ground[i], (counts.get(ground[i]) ?? 0) + 1)
    }
    let best = 0
    let bestCount = 0
    for (const [slot, c] of counts) {
      if (c > bestCount) {
        best = slot
        bestCount = c
      }
    }
    return best
  }
  const floorFillSlot = countSlots((i) => reachable[i]) || countSlots(() => true)

  return { cellKinds, wallHeights, counters, furniture, floorFillSlot }
}

/** Gap between a facade and a sprite projected onto it. */
export const FACADE_SPRITE_OFFSET = 0.08

/**
 * Sprites standing on a wall cell (e.g. Battle Dome audience on the stands) would be
 * hidden behind the vertical facade. Returns where to draw them instead: on the facade
 * plane, lifted by how many rows above the facade base the cell is. `null` = no change.
 */
export function projectOntoFacade(
  structure: InteriorStructure,
  width: number,
  height: number,
  x: number,
  y: number,
): { lift: number; z: number } | null {
  if (x < 0 || y < 0 || x >= width || y >= height) return null
  const kindAt = (yy: number) => structure.cellKinds[yy * width + x]
  if (kindAt(y) !== 'wall') return null
  let bottom = y
  while (bottom + 1 < height && kindAt(bottom + 1) === 'wall') bottom++
  if (bottom + 1 < height && kindAt(bottom + 1) === 'void') return null
  return { lift: bottom - y, z: bottom + 1 + FACADE_SPRITE_OFFSET }
}
