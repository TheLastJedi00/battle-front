import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { encode } from 'fast-png'
import {
  detectMapProps,
  type ClearTileInstruction,
  type GridCellLike,
  type RectArea,
} from '../../src/logic/propCatalog'
import type { PropPlacement } from '../../src/logic/types'
import { cropCompositeRegionRgba, type AtlasImage } from './extractBuildingTextures'

/**
 * Reads terrainHeight at (x, y), falling back to the nearest non-water neighbor (> -1.0)
 * if the tile itself sits in a -1.10 dark-metatile pit.
 */
export function sampleSafeTerrainHeight(
  terrainHeights: number[],
  gridWidth: number,
  gridHeight: number,
  x: number,
  y: number,
): number {
  const cx = Math.max(0, Math.min(gridWidth - 1, x))
  const cy = Math.max(0, Math.min(gridHeight - 1, y))
  const direct = terrainHeights[cy * gridWidth + cx] ?? 0
  if (direct > -0.95) return direct

  for (let r = 1; r <= 4; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue
        const nx = cx + dx
        const ny = cy + dy
        if (nx < 0 || nx >= gridWidth || ny < 0 || ny >= gridHeight) continue
        const h = terrainHeights[ny * gridWidth + nx] ?? -1.1
        if (h > -0.95) return h
      }
    }
  }
  return 0
}

/**
 * Replaces flat 2D prop ground/overhead tiles with the nearest clean walkable floor tile
 * on the same terrace, leveling any -1.10 pits while NEVER mutating blocked[].
 */
export function clearPropTiles(
  groundGrid: number[],
  overheadGrid: number[],
  terrainHeights: number[],
  terrainKinds: number[],
  blocked: boolean[],
  gridWidth: number,
  gridHeight: number,
  instructions: ClearTileInstruction[],
): void {
  const clearingGround = new Set<number>()
  for (const ins of instructions) {
    if (ins.clearGround) {
      clearingGround.add(ins.y * gridWidth + ins.x)
    }
  }

  // Snapshot original grids before mutating so neighbor lookups are order-independent
  const origGround = [...groundGrid]
  const origKinds = [...terrainKinds]
  const origHeights = [...terrainHeights]

  const findCleanFloorIndex = (x: number, y: number): number => {
    // Majority vote among immediate clean walkable neighbors so plaza tiles stay plaza & grass stays grass
    for (let r = 1; r <= 6; r++) {
      const slotCounts = new Map<number, { count: number; idx: number }>()
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || nx >= gridWidth || ny < 0 || ny >= gridHeight) continue
          const ni = ny * gridWidth + nx
          if (clearingGround.has(ni) || blocked[ni]) continue
          const k = origKinds[ni]
          // 0=grass, 1=soil, 2=plaza (white stone boulevard)
          if ((k === 0 || k === 1 || k === 2) && origHeights[ni] > -0.95) {
            const slot = origGround[ni]
            const prev = slotCounts.get(slot)
            if (prev) prev.count++
            else slotCounts.set(slot, { count: 1, idx: ni })
          }
        }
      }
      if (slotCounts.size > 0) {
        let best = { count: 0, idx: -1 }
        for (const entry of slotCounts.values()) {
          if (entry.count > best.count) best = entry
        }
        if (best.idx >= 0) return best.idx
      }
    }
    // Second pass: any non-water tile not being cleared
    for (let r = 1; r <= 6; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || nx >= gridWidth || ny < 0 || ny >= gridHeight) continue
          const ni = ny * gridWidth + nx
          if (clearingGround.has(ni)) continue
          if (origHeights[ni] > -0.95 && origKinds[ni] !== 5) {
            return ni
          }
        }
      }
    }
    return -1
  }

  for (const ins of instructions) {
    if (ins.x < 0 || ins.x >= gridWidth || ins.y < 0 || ins.y >= gridHeight) continue
    const idx = ins.y * gridWidth + ins.x

    if (ins.clearOverhead) {
      overheadGrid[idx] = 0
    }
    if (ins.clearGround) {
      const donor = findCleanFloorIndex(ins.x, ins.y)
      if (donor >= 0) {
        groundGrid[idx] = origGround[donor]
        terrainKinds[idx] = origKinds[donor]
        if (terrainHeights[idx] <= -0.95) {
          terrainHeights[idx] = origHeights[donor]
        }
      }
    }
  }
}

export type ExtractFrontierPropsOptions = {
  cells: GridCellLike[]
  buildingRects: RectArea[]
  groundAtlas: AtlasImage
  overheadAtlas: AtlasImage
  groundGrid: number[]
  overheadGrid: number[]
  terrainHeights: number[]
  terrainKinds: number[]
  blocked: boolean[]
  gridWidth: number
  gridHeight: number
  outTexturesDir: string
  publicTexturesBaseUrl: string
}

export function extractAllFrontierProps(opts: ExtractFrontierPropsOptions): PropPlacement[] {
  mkdirSync(opts.outTexturesDir, { recursive: true })

  const detected = detectMapProps(opts.cells, opts.gridWidth, opts.gridHeight, opts.buildingRects, {
    includeArches: true,
  })

  // Crop authentic flag & signpost textures BEFORE clearing their tiles
  let flagTextureUrl: string | undefined
  let signTextureUrl: string | undefined

  const sampleFlag = detected.props.find(
    (p) => p.kind === 'flag' && !p.variant && p.x + 1 < opts.gridWidth,
  )
  if (sampleFlag) {
    const flagCrop = cropCompositeRegionRgba(
      opts.groundAtlas,
      opts.overheadAtlas,
      opts.groundGrid,
      opts.overheadGrid,
      opts.gridWidth,
      { x: sampleFlag.x, y: sampleFlag.y, w: 2, h: 1 },
    )
    writeFileSync(
      resolve(opts.outTexturesDir, 'frontier-flag.png'),
      encode({
        width: flagCrop.width,
        height: flagCrop.height,
        data: flagCrop.rgba,
        channels: 4,
        depth: 8,
      }),
    )
    flagTextureUrl = `${opts.publicTexturesBaseUrl}/frontier-flag.png`
  }

  const sampleSign = detected.props.find((p) => p.kind === 'signpost')
  if (sampleSign) {
    const signCrop = cropCompositeRegionRgba(
      opts.groundAtlas,
      opts.overheadAtlas,
      opts.groundGrid,
      opts.overheadGrid,
      opts.gridWidth,
      { x: sampleSign.x, y: sampleSign.y, w: 1, h: 1 },
    )
    writeFileSync(
      resolve(opts.outTexturesDir, 'frontier-sign.png'),
      encode({
        width: signCrop.width,
        height: signCrop.height,
        data: signCrop.rgba,
        channels: 4,
        depth: 8,
      }),
    )
    signTextureUrl = `${opts.publicTexturesBaseUrl}/frontier-sign.png`
  }

  // Sample heights before clearing
  const placements: PropPlacement[] = detected.props.map((p) => {
    const baseY = sampleSafeTerrainHeight(
      opts.terrainHeights,
      opts.gridWidth,
      opts.gridHeight,
      p.heightSampleX,
      p.heightSampleY,
    )
    return {
      id: p.id,
      kind: p.kind,
      variant: p.variant,
      x: p.x,
      y: p.y,
      w: p.w,
      h: p.h,
      baseY: Number(baseY.toFixed(3)),
      textureUrl:
        p.kind === 'flag' ? flagTextureUrl : p.kind === 'signpost' ? signTextureUrl : undefined,
    }
  })

  // Clear flat 2D prop ground/overhead tiles while keeping blocked[] 100% intact
  clearPropTiles(
    opts.groundGrid,
    opts.overheadGrid,
    opts.terrainHeights,
    opts.terrainKinds,
    opts.blocked,
    opts.gridWidth,
    opts.gridHeight,
    detected.clearTiles,
  )

  return placements
}
