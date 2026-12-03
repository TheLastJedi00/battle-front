import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { encode } from 'fast-png'
import type { BuildingManifestSpec, TileRect } from '../../src/logic/buildingManifest'
import type { BuildingPalette, BuildingPlacement } from '../../src/logic/types'

export type AtlasImage = {
  data: Uint8Array
  width: number
  height: number
  cols: number
  tilePx: number
  paddingPx: number
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)))
}

function rgbToHex(r: number, g: number, b: number): string {
  const h = (v: number) => clampByte(v).toString(16).padStart(2, '0')
  return `#${h(r)}${h(g)}${h(b)}`
}

function scaleRgb(r: number, g: number, b: number, factor: number): string {
  return rgbToHex(r * factor, g * factor, b * factor)
}

function lightenRgb(r: number, g: number, b: number, amount: number): string {
  return rgbToHex(r + (255 - r) * amount, g + (255 - g) * amount, b + (255 - b) * amount)
}

function quantizeBucket(r: number, g: number, b: number): number {
  const qr = r >> 4
  const qg = g >> 4
  const qb = b >> 4
  return (qr << 8) | (qg << 4) | qb
}

function saturation(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  return max === 0 ? 0 : (max - min) / max
}

function luminance(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b
}

type BucketStats = { count: number; rSum: number; gSum: number; bSum: number }

function dominantColorFromBuckets(
  buckets: Map<number, BucketStats>,
  minPixels: number,
): [number, number, number] | null {
  let best: BucketStats | null = null
  for (const b of buckets.values()) {
    if (!best || b.count > best.count) best = b
  }
  if (!best || best.count < minPixels) return null
  return [best.rSum / best.count, best.gSum / best.count, best.bSum / best.count]
}

function addBucket(buckets: Map<number, BucketStats>, r: number, g: number, b: number) {
  const key = quantizeBucket(r, g, b)
  const prev = buckets.get(key)
  if (prev) {
    prev.count++
    prev.rSum += r
    prev.gSum += g
    prev.bSum += b
  } else {
    buckets.set(key, { count: 1, rSum: r, gSum: g, bSum: b })
  }
}

/**
 * Extracts dominant Emerald roof, wall, and dark colors from a cropped building RGBA image,
 * using the manifest's authentic Emerald fallback palette for any missing accents/trims.
 */
export function extractDominantPalette(
  rgba: Uint8Array,
  width: number,
  height: number,
  fallback: BuildingPalette,
): BuildingPalette {
  const roofBuckets = new Map<number, BucketStats>()
  const roofFallbackBuckets = new Map<number, BucketStats>()
  const wallBuckets = new Map<number, BucketStats>()
  const darkBuckets = new Map<number, BucketStats>()

  const roofLimitY = Math.max(1, Math.floor(height * 0.58))

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4
      const a = rgba[idx + 3]
      if (a < 200) continue
      const r = rgba[idx]
      const g = rgba[idx + 1]
      const b = rgba[idx + 2]
      const sat = saturation(r, g, b)
      const lum = luminance(r, g, b)

      if (lum < 75) {
        addBucket(darkBuckets, r, g, b)
        continue
      }

      if (y < roofLimitY) {
        // Prefer chromatic roof colors over gray/white background
        if (sat >= 0.22 && lum >= 55 && lum <= 225) {
          addBucket(roofBuckets, r, g, b)
        } else if (lum >= 65 && lum <= 200) {
          addBucket(roofFallbackBuckets, r, g, b)
        }
      }

      if (y >= Math.floor(height * 0.35) && lum >= 165 && sat <= 0.32) {
        addBucket(wallBuckets, r, g, b)
      }
    }
  }

  const roofRgb =
    dominantColorFromBuckets(roofBuckets, 12) ??
    dominantColorFromBuckets(roofFallbackBuckets, 20)
  const wallRgb = dominantColorFromBuckets(wallBuckets, 12)
  const darkRgb = dominantColorFromBuckets(darkBuckets, 8)

  return {
    roof: roofRgb ? rgbToHex(roofRgb[0], roofRgb[1], roofRgb[2]) : fallback.roof,
    roofLight: roofRgb ? lightenRgb(roofRgb[0], roofRgb[1], roofRgb[2], 0.24) : fallback.roofLight,
    roofDark: roofRgb ? scaleRgb(roofRgb[0], roofRgb[1], roofRgb[2], 0.68) : fallback.roofDark,
    wall: wallRgb ? rgbToHex(wallRgb[0], wallRgb[1], wallRgb[2]) : fallback.wall,
    wallShade: wallRgb ? scaleRgb(wallRgb[0], wallRgb[1], wallRgb[2], 0.82) : fallback.wallShade,
    trim: fallback.trim,
    accent: fallback.accent,
    dark: darkRgb ? rgbToHex(darkRgb[0], darkRgb[1], darkRgb[2]) : fallback.dark,
  }
}

function blitAtlasSlot(
  atlas: AtlasImage,
  slot: number,
  dst: Uint8Array,
  dstWidth: number,
  dstX: number,
  dstY: number,
  alphaComposite: boolean,
) {
  if (slot <= 0) return
  const stride = atlas.tilePx + atlas.paddingPx * 2
  const col = slot % atlas.cols
  const row = Math.floor(slot / atlas.cols)
  const srcOx = col * stride + atlas.paddingPx
  const srcOy = row * stride + atlas.paddingPx

  for (let py = 0; py < atlas.tilePx; py++) {
    for (let px = 0; px < atlas.tilePx; px++) {
      const sIdx = ((srcOy + py) * atlas.width + (srcOx + px)) * 4
      const sa = atlas.data[sIdx + 3]
      if (sa === 0) continue
      const dIdx = ((dstY + py) * dstWidth + (dstX + px)) * 4
      if (!alphaComposite || sa === 255) {
        dst[dIdx] = atlas.data[sIdx]
        dst[dIdx + 1] = atlas.data[sIdx + 1]
        dst[dIdx + 2] = atlas.data[sIdx + 2]
        dst[dIdx + 3] = sa
      } else {
        const alpha = sa / 255
        const inv = 1 - alpha
        dst[dIdx] = clampByte(atlas.data[sIdx] * alpha + dst[dIdx] * inv)
        dst[dIdx + 1] = clampByte(atlas.data[sIdx + 1] * alpha + dst[dIdx + 1] * inv)
        dst[dIdx + 2] = clampByte(atlas.data[sIdx + 2] * alpha + dst[dIdx + 2] * inv)
        dst[dIdx + 3] = clampByte(sa + dst[dIdx + 3] * inv)
      }
    }
  }
}

/**
 * Crops a rectangular tile region compositing ground + overhead atlas slots into an RGBA buffer.
 */
export function cropCompositeRegionRgba(
  groundAtlas: AtlasImage,
  overheadAtlas: AtlasImage,
  groundGrid: number[],
  overheadGrid: number[],
  gridWidth: number,
  rect: TileRect,
): { rgba: Uint8Array; width: number; height: number } {
  const tilePx = groundAtlas.tilePx
  const width = rect.w * tilePx
  const height = rect.h * tilePx
  const rgba = new Uint8Array(width * height * 4)

  for (let dy = 0; dy < rect.h; dy++) {
    for (let dx = 0; dx < rect.w; dx++) {
      const tx = rect.x + dx
      const ty = rect.y + dy
      const idx = ty * gridWidth + tx
      const gSlot = groundGrid[idx] ?? 0
      const oSlot = overheadGrid[idx] ?? 0
      blitAtlasSlot(groundAtlas, gSlot, rgba, width, dx * tilePx, dy * tilePx, false)
      blitAtlasSlot(overheadAtlas, oSlot, rgba, width, dx * tilePx, dy * tilePx, true)
    }
  }

  return { rgba, width, height }
}

/**
 * Replaces ground/overhead tiles and levels terrainHeights under a building footprint
 * without touching blocked[] or warps[].
 */
export function clearBuildingFootprint(
  groundGrid: number[],
  overheadGrid: number[],
  terrainHeights: number[],
  gridWidth: number,
  gridHeight: number,
  spec: BuildingManifestSpec,
  baseY: number,
  terrainKinds?: number[],
): void {
  if (spec.clearGround === false) return

  const sampleIdx = spec.floorFillSample.y * gridWidth + spec.floorFillSample.x
  const fillSlot = groundGrid[sampleIdx] ?? 0
  const fillKind = terrainKinds ? terrainKinds[sampleIdx] : undefined

  for (let ty = spec.y; ty < spec.y + spec.h; ty++) {
    if (ty < 0 || ty >= gridHeight) continue
    for (let tx = spec.x; tx < spec.x + spec.w; tx++) {
      if (tx < 0 || tx >= gridWidth) continue
      const idx = ty * gridWidth + tx
      groundGrid[idx] = fillSlot
      overheadGrid[idx] = 0
      terrainHeights[idx] = baseY
      if (terrainKinds && fillKind !== undefined) {
        terrainKinds[idx] = fillKind
      }
    }
  }
}

export type ExtractBuildingAssetsOptions = {
  specs: BuildingManifestSpec[]
  groundAtlas: AtlasImage
  overheadAtlas: AtlasImage
  groundGrid: number[]
  overheadGrid: number[]
  terrainHeights: number[]
  terrainKinds: number[]
  gridWidth: number
  gridHeight: number
  outTexturesDir: string
  publicTexturesBaseUrl: string
  modelsDir: string
  publicModelsBaseUrl: string
}

export function extractAllBuildingAssets(
  opts: ExtractBuildingAssetsOptions,
): BuildingPlacement[] {
  mkdirSync(opts.outTexturesDir, { recursive: true })

  // Step 1: crop all original building textures & sample heights BEFORE clearing any footprints
  const prepared = opts.specs.map((spec) => {
    const facadeCrop = cropCompositeRegionRgba(
      opts.groundAtlas,
      opts.overheadAtlas,
      opts.groundGrid,
      opts.overheadGrid,
      opts.gridWidth,
      spec.facadeRect,
    )
    const doorCrop = cropCompositeRegionRgba(
      opts.groundAtlas,
      opts.overheadAtlas,
      opts.groundGrid,
      opts.overheadGrid,
      opts.gridWidth,
      spec.doorRect,
    )
    const signCrop = spec.signRect
      ? cropCompositeRegionRgba(
          opts.groundAtlas,
          opts.overheadAtlas,
          opts.groundGrid,
          opts.overheadGrid,
          opts.gridWidth,
          spec.signRect,
        )
      : null

    const palette = extractDominantPalette(
      facadeCrop.rgba,
      facadeCrop.width,
      facadeCrop.height,
      spec.fallbackPalette,
    )

    const hx = spec.heightSample?.x ?? spec.doorX
    const hy = spec.heightSample?.y ?? Math.min(opts.gridHeight - 1, spec.doorY + 1)
    let baseY = opts.terrainHeights[hy * opts.gridWidth + hx] ?? 0
    // Safety fallback in case a sampled tile is still water-depth
    if (baseY <= -1.0) {
      baseY = opts.terrainHeights[Math.min(opts.gridHeight - 1, hy + 1) * opts.gridWidth + hx] ?? 0
    }
    if (baseY <= -1.0) baseY = 0

    return { spec, facadeCrop, doorCrop, signCrop, palette, baseY }
  })

  // Step 2: write cropped PNGs, clear footprints & emit BuildingPlacement[]
  const placements: BuildingPlacement[] = []
  for (const item of prepared) {
    const { spec, facadeCrop, doorCrop, signCrop, palette, baseY } = item

    const facadeFile = `${spec.id}-facade.png`
    const doorFile = `${spec.id}-door.png`
    writeFileSync(
      resolve(opts.outTexturesDir, facadeFile),
      encode({
        width: facadeCrop.width,
        height: facadeCrop.height,
        data: facadeCrop.rgba,
        channels: 4,
        depth: 8,
      }),
    )
    writeFileSync(
      resolve(opts.outTexturesDir, doorFile),
      encode({
        width: doorCrop.width,
        height: doorCrop.height,
        data: doorCrop.rgba,
        channels: 4,
        depth: 8,
      }),
    )

    let signUrl: string | undefined
    if (signCrop) {
      const signFile = `${spec.id}-sign.png`
      writeFileSync(
        resolve(opts.outTexturesDir, signFile),
        encode({
          width: signCrop.width,
          height: signCrop.height,
          data: signCrop.rgba,
          channels: 4,
          depth: 8,
        }),
      )
      signUrl = `${opts.publicTexturesBaseUrl}/${signFile}`
    }

    clearBuildingFootprint(
      opts.groundGrid,
      opts.overheadGrid,
      opts.terrainHeights,
      opts.gridWidth,
      opts.gridHeight,
      spec,
      baseY,
      opts.terrainKinds,
    )

    const glbPath = resolve(opts.modelsDir, `${spec.id}.glb`)
    const glbUrl = existsSync(glbPath) ? `${opts.publicModelsBaseUrl}/${spec.id}.glb` : undefined

    placements.push({
      id: spec.id,
      kind: spec.kind,
      variant: spec.variant,
      x: spec.x,
      y: spec.y,
      w: spec.w,
      h: spec.h,
      doorX: spec.doorX,
      doorY: spec.doorY,
      baseY: Number(baseY.toFixed(3)),
      palette,
      textures: {
        facadeUrl: `${opts.publicTexturesBaseUrl}/${facadeFile}`,
        doorUrl: `${opts.publicTexturesBaseUrl}/${doorFile}`,
        signUrl,
      },
      glbUrl,
    })
  }

  return placements
}
