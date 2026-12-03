import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { encode } from 'fast-png'
import type { StitchedPokeMap } from '../../src/logic/pokeemerald/stitch'
import type { ElevatedObject, ElevatedObjectWindow } from '../../src/logic/types'
import {
  renderMetatileToRgba,
  resolveMetatileContext,
  type LoadedTileset,
} from './buildAtlas'

export type FacadeManifestEntry = {
  id: string
  x: number
  y: number
  w: number
  h: number
  heightTiles: number
  windows?: ElevatedObjectWindow[]
}

// Declarative manifest of the Battle Frontier's landmark buildings (coords in stitched 128x72 grid)
export const FRONTIER_FACADE_MANIFEST: FacadeManifestEntry[] = [
  // West landmarks
  {
    id: 'battle-dome',
    x: 15,
    y: 12,
    w: 9,
    h: 6,
    heightTiles: 6,
    windows: [
      { x: -2.2, y: 2.2, w: 1.1, h: 0.7 },
      { x: 2.2, y: 2.2, w: 1.1, h: 0.7 },
    ],
  },
  {
    id: 'battle-pike',
    x: 38,
    y: 21,
    w: 9,
    h: 7,
    heightTiles: 7,
    windows: [
      { x: -1.3, y: 3.4, w: 0.65, h: 0.55 },
      { x: 1.3, y: 3.4, w: 0.65, h: 0.55 },
    ],
  },
  {
    id: 'battle-factory',
    x: 7,
    y: 33,
    w: 9,
    h: 6,
    heightTiles: 6,
    windows: [
      { x: -2.4, y: 2.1, w: 1.2, h: 0.65 },
      { x: 2.4, y: 2.1, w: 1.2, h: 0.65 },
    ],
  },
  {
    id: 'poke-mart',
    x: 49,
    y: 48,
    w: 5,
    h: 4,
    heightTiles: 4,
    windows: [{ x: 1.1, y: 1.2, w: 1.2, h: 0.75 }],
  },
  {
    id: 'scotts-house',
    x: 42,
    y: 2,
    w: 5,
    h: 4,
    heightTiles: 4,
    windows: [{ x: -1.1, y: 1.3, w: 0.9, h: 0.7 }],
  },
  // East landmarks
  {
    id: 'battle-tower',
    x: 68,
    y: 7,
    w: 9,
    h: 8,
    heightTiles: 8,
    windows: [
      { x: -2.2, y: 2.4, w: 0.9, h: 0.75 },
      { x: 2.2, y: 2.4, w: 0.9, h: 0.75 },
      { x: 0, y: 5.2, w: 1.4, h: 0.7 },
    ],
  },
  {
    id: 'battle-arena',
    x: 91,
    y: 24,
    w: 9,
    h: 6,
    heightTiles: 6,
    windows: [
      { x: -2.1, y: 1.9, w: 1.0, h: 0.65 },
      { x: 2.1, y: 1.9, w: 1.0, h: 0.65 },
    ],
  },
  {
    id: 'battle-palace',
    x: 97,
    y: 50,
    w: 9,
    h: 7,
    heightTiles: 7,
    windows: [
      { x: -2.0, y: 2.2, w: 0.9, h: 0.7 },
      { x: 2.0, y: 2.2, w: 0.9, h: 0.7 },
    ],
  },
  {
    id: 'battle-pyramid',
    x: 110,
    y: 7,
    w: 9,
    h: 8,
    heightTiles: 8,
    windows: [
      { x: -1.4, y: 1.6, w: 0.7, h: 0.7 },
      { x: 1.4, y: 1.6, w: 0.7, h: 0.7 },
    ],
  },
  {
    id: 'pokemon-center',
    x: 57,
    y: 48,
    w: 5,
    h: 4,
    heightTiles: 4,
    windows: [
      { x: -1.3, y: 1.2, w: 0.85, h: 0.75 },
      { x: 1.3, y: 1.2, w: 0.85, h: 0.75 },
    ],
  },
  {
    id: 'ranking-hall',
    x: 88,
    y: 9,
    w: 7,
    h: 4,
    heightTiles: 4,
    windows: [
      { x: -1.6, y: 1.3, w: 0.9, h: 0.7 },
      { x: 1.6, y: 1.3, w: 0.9, h: 0.7 },
    ],
  },
  {
    id: 'exchange-corner',
    x: 64,
    y: 25,
    w: 5,
    h: 4,
    heightTiles: 4,
    windows: [{ x: -1.1, y: 1.2, w: 0.9, h: 0.7 }],
  },
]

function blit16(
  src: Uint8ClampedArray,
  dst: Uint8ClampedArray,
  dstW: number,
  dstX: number,
  dstY: number,
  alphaBlend: boolean,
): void {
  for (let py = 0; py < 16; py++) {
    for (let px = 0; px < 16; px++) {
      const si = (py * 16 + px) * 4
      const a = src[si + 3]
      if (alphaBlend && a === 0) continue
      const di = ((dstY + py) * dstW + (dstX + px)) * 4
      dst[di] = src[si]
      dst[di + 1] = src[si + 1]
      dst[di + 2] = src[si + 2]
      dst[di + 3] = a
    }
  }
}

export function extractElevatedObjects(
  stitched: StitchedPokeMap,
  groundGrid: number[],
  overheadGrid: number[],
  primary: LoadedTileset,
  west: LoadedTileset,
  east: LoadedTileset,
  outDir: string,
  manifest: FacadeManifestEntry[] = FRONTIER_FACADE_MANIFEST,
  publicPrefix = '/sprites/pokeemerald/objects',
): ElevatedObject[] {
  mkdirSync(outDir, { recursive: true })
  const extracted: ElevatedObject[] = []

  for (const entry of manifest) {
    if (
      entry.x < 0 ||
      entry.y < 0 ||
      entry.x + entry.w > stitched.width ||
      entry.y + entry.h > stitched.height
    ) {
      continue
    }

    const imgW = entry.w * 16
    const imgH = entry.h * 16
    const rgba = new Uint8ClampedArray(imgW * imgH * 4)

    // Sample a clean ground base tile just south of the building center to fill footprint floor
    const sampleX = Math.min(stitched.width - 1, entry.x + Math.floor(entry.w / 2))
    const sampleY = Math.min(stitched.height - 1, entry.y + entry.h)
    const baseGroundSlot = groundGrid[sampleY * stitched.width + sampleX] || 1

    for (let dy = 0; dy < entry.h; dy++) {
      for (let dx = 0; dx < entry.w; dx++) {
        const gx = entry.x + dx
        const gy = entry.y + dy
        const cellIdx = gy * stitched.width + gx
        const cell = stitched.cells[cellIdx]
        const ctx = resolveMetatileContext(cell.metatileId, primary, west, east)
        if (!ctx.def) continue

        const secondaryScope: 'west' | 'east' = ctx.scope === 'east' ? 'east' : 'west'
        const rendered = renderMetatileToRgba(
          ctx.def,
          ctx.attr,
          primary,
          ctx.secondary,
          secondaryScope,
        )

        // If the tile is walkable (non-blocked) and has overhead roof pixels, take ONLY the
        // transparent overhead cutout so silhouettes (pyramids, domes, eaves) stay crisp!
        const isCutoutOverhang = cell.collision === 0 && rendered.hasOverhead
        if (isCutoutOverhang) {
          blit16(rendered.overhead, rgba, imgW, dx * 16, dy * 16, true)
          overheadGrid[cellIdx] = 0
        } else if (cell.collision !== 0) {
          blit16(rendered.ground, rgba, imgW, dx * 16, dy * 16, false)
          if (rendered.hasOverhead) {
            blit16(rendered.overhead, rgba, imgW, dx * 16, dy * 16, true)
          }
          overheadGrid[cellIdx] = 0
          groundGrid[cellIdx] = baseGroundSlot
        }
      }
    }

    const outPath = resolve(outDir, `${entry.id}.png`)
    writeFileSync(
      outPath,
      encode({ width: imgW, height: imgH, data: rgba, depth: 8, channels: 4 }),
    )

    extracted.push({
      id: entry.id,
      spriteUrl: `${publicPrefix}/${entry.id}.png`,
      x: entry.x,
      y: entry.y,
      w: entry.w,
      h: entry.h,
      heightTiles: entry.heightTiles,
      windows: entry.windows,
    })
  }

  return extracted
}
