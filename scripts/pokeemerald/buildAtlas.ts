import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { encode } from 'fast-png'
import {
  parseMetatileAttributes,
  parseMetatiles,
  type MetatileAttribute,
  type MetatileDef,
  type SubTileEntry,
} from '../../src/logic/pokeemerald/metatiles'
import {
  blitSubTile8x8,
  decodeIndexedPng,
  parseJascPal,
  type IndexedImage,
  type Palette16,
} from '../../src/logic/pokeemerald/palette'
import {
  PRIMARY_METATILE_COUNT,
  SECONDARY_EAST_OFFSET,
  SECONDARY_WEST_OFFSET,
  type StitchedPokeMap,
} from '../../src/logic/pokeemerald/stitch'

export type LoadedTileset = {
  tiles: IndexedImage
  metatiles: MetatileDef[]
  attributes: MetatileAttribute[]
  palettes: Palette16[]
}

export type TileAnimSpec = {
  scope: 'primary' | 'west' | 'east'
  startTile: number
  tileCount: number
  intervalMs: number
  frames: IndexedImage[]
}

export type BuiltAtlasAnimation = {
  atlasIndex: number
  layer: 'ground' | 'overhead'
  frames: { x: number; y: number }[]
  intervalMs: number
}

export type BuiltAtlasResult = {
  groundGrid: number[]
  overheadGrid: number[]
  behaviors: number[]
  cols: number
  rows: number
  tilePx: number
  paddingPx: number
  animations: BuiltAtlasAnimation[]
  groundAtlasPath: string
  overheadAtlasPath: string
  animAtlasPath: string
  usedMetatileIds: number[]
}

export function loadTileset(repoDir: string, relDir: string): LoadedTileset {
  const dir = resolve(repoDir, relDir)
  const tiles = decodeIndexedPng(readFileSync(resolve(dir, 'tiles.png')))
  const mtBytes = readFileSync(resolve(dir, 'metatiles.bin'))
  const attrBytes = readFileSync(resolve(dir, 'metatile_attributes.bin'))
  const metatiles = parseMetatiles(mtBytes, 2)
  const attributes = parseMetatileAttributes(attrBytes, metatiles.length)

  const palettes: Palette16[] = []
  for (let i = 0; i < 16; i++) {
    const palFile = resolve(dir, 'palettes', `${String(i).padStart(2, '0')}.pal`)
    if (existsSync(palFile)) {
      palettes.push(parseJascPal(readFileSync(palFile, 'utf8')))
    } else {
      palettes.push(Array.from({ length: 16 }, () => [0, 0, 0] as [number, number, number]))
    }
  }

  return { tiles, metatiles, attributes, palettes }
}

export function loadFrontierAnimations(repoDir: string): TileAnimSpec[] {
  const loadFrames = (relDir: string, seq: number[]): IndexedImage[] => {
    const cache = new Map<number, IndexedImage>()
    return seq.map((n) => {
      let img = cache.get(n)
      if (!img) {
        const p = resolve(repoDir, relDir, `${n}.png`)
        img = decodeIndexedPng(readFileSync(p))
        cache.set(n, img)
      }
      return img
    })
  }

  // Exact VRAM tile indices and timings from src/tileset_anims.c
  return [
    {
      scope: 'primary',
      startTile: 508,
      tileCount: 4,
      intervalMs: 266,
      frames: loadFrames('data/tilesets/primary/general/anim/flower', [0, 1, 0, 2]),
    },
    {
      scope: 'primary',
      startTile: 432,
      tileCount: 30,
      intervalMs: 266,
      frames: loadFrames('data/tilesets/primary/general/anim/water', [0, 1, 2, 3, 4, 5, 6, 7]),
    },
    {
      scope: 'primary',
      startTile: 464,
      tileCount: 10,
      intervalMs: 266,
      frames: loadFrames('data/tilesets/primary/general/anim/sand_water_edge', [0, 1, 2, 3, 4, 5, 6, 0]),
    },
    {
      scope: 'primary',
      startTile: 480,
      tileCount: 10,
      intervalMs: 266,
      frames: loadFrames('data/tilesets/primary/general/anim/land_water_edge', [0, 1, 2, 3]),
    },
    {
      scope: 'primary',
      startTile: 496,
      tileCount: 6,
      intervalMs: 266,
      frames: loadFrames('data/tilesets/primary/general/anim/waterfall', [0, 1, 2, 3]),
    },
    {
      scope: 'west',
      startTile: 512 + 218,
      tileCount: 6,
      intervalMs: 133,
      frames: loadFrames(
        'data/tilesets/secondary/battle_frontier_outside_west/anim/flag',
        [0, 1, 2, 3],
      ),
    },
    {
      scope: 'east',
      startTile: 512 + 218,
      tileCount: 6,
      intervalMs: 133,
      frames: loadFrames(
        'data/tilesets/secondary/battle_frontier_outside_east/anim/flag',
        [0, 1, 2, 3],
      ),
    },
  ]
}

export function resolveMetatileContext(
  globalMetatileId: number,
  primary: LoadedTileset,
  west: LoadedTileset,
  east: LoadedTileset,
): {
  def: MetatileDef | undefined
  attr: MetatileAttribute
  secondary: LoadedTileset
  scope: 'primary' | 'west' | 'east'
} {
  if (globalMetatileId < PRIMARY_METATILE_COUNT) {
    return {
      def: primary.metatiles[globalMetatileId],
      attr: primary.attributes[globalMetatileId] ?? { behavior: 0, layerType: 0 },
      secondary: west,
      scope: 'primary',
    }
  }
  if (globalMetatileId < SECONDARY_EAST_OFFSET) {
    const local = globalMetatileId - SECONDARY_WEST_OFFSET
    return {
      def: west.metatiles[local],
      attr: west.attributes[local] ?? { behavior: 0, layerType: 0 },
      secondary: west,
      scope: 'west',
    }
  }
  const local = globalMetatileId - SECONDARY_EAST_OFFSET
  return {
    def: east.metatiles[local],
    attr: east.attributes[local] ?? { behavior: 0, layerType: 0 },
    secondary: east,
    scope: 'east',
  }
}

export function renderMetatileToRgba(
  def: MetatileDef,
  attr: MetatileAttribute,
  primary: LoadedTileset,
  secondary: LoadedTileset,
  secondaryScope: 'west' | 'east',
  animOverride?: { spec: TileAnimSpec; frameIndex: number },
): { ground: Uint8ClampedArray; overhead: Uint8ClampedArray; hasOverhead: boolean } {
  const ground = new Uint8ClampedArray(16 * 16 * 4)
  const overhead = new Uint8ClampedArray(16 * 16 * 4)

  const pickPalette = (palId: number): Palette16 => {
    if (palId < 6) return primary.palettes[palId]
    return secondary.palettes[palId] ?? primary.palettes[0]
  }

  const blitEntry = (
    entry: SubTileEntry,
    quadIdx: number,
    dst: Uint8ClampedArray,
    transparentZero: boolean,
  ) => {
    const dx = (quadIdx % 2) * 8
    const dy = Math.floor(quadIdx / 2) * 8
    const palette = pickPalette(entry.paletteId)

    let sheet: IndexedImage
    let localTileIdx: number

    if (
      animOverride &&
      ((animOverride.spec.scope === 'primary' && entry.tileIndex < PRIMARY_METATILE_COUNT) ||
        (animOverride.spec.scope === secondaryScope && entry.tileIndex >= PRIMARY_METATILE_COUNT)) &&
      entry.tileIndex >= animOverride.spec.startTile &&
      entry.tileIndex < animOverride.spec.startTile + animOverride.spec.tileCount
    ) {
      sheet = animOverride.spec.frames[animOverride.frameIndex]
      localTileIdx = entry.tileIndex - animOverride.spec.startTile
    } else if (entry.tileIndex < PRIMARY_METATILE_COUNT) {
      sheet = primary.tiles
      localTileIdx = entry.tileIndex
    } else {
      sheet = secondary.tiles
      localTileIdx = entry.tileIndex - PRIMARY_METATILE_COUNT
    }

    blitSubTile8x8(sheet, localTileIdx, palette, dst, 16, dx, dy, {
      flipH: entry.flipH,
      flipV: entry.flipV,
      transparentZero,
    })
  }

  // Bottom layer always goes to ground
  for (let q = 0; q < 4; q++) {
    blitEntry(def.bottom[q], q, ground, false)
  }

  // Top layer: Covered (1) draws onto ground; Normal (0) and Split (2) draw onto overhead
  const topTarget = attr.layerType === 1 ? ground : overhead
  for (let q = 0; q < 4; q++) {
    blitEntry(def.top[q], q, topTarget, true)
  }

  let hasOverhead = false
  for (let i = 3; i < overhead.length; i += 4) {
    if (overhead[i] > 0) {
      hasOverhead = true
      break
    }
  }

  return { ground, overhead, hasOverhead }
}

function blitPaddedTile(
  src16: Uint8ClampedArray,
  dst: Uint8ClampedArray,
  dstWidth: number,
  cellX: number,
  cellY: number,
  paddingPx: number,
): void {
  const tilePx = 16
  const stride = tilePx + paddingPx * 2
  const ox = cellX * stride + paddingPx
  const oy = cellY * stride + paddingPx

  const copyPixel = (sx: number, sy: number, dx: number, dy: number) => {
    const si = (sy * tilePx + sx) * 4
    const di = (dy * dstWidth + dx) * 4
    dst[di] = src16[si]
    dst[di + 1] = src16[si + 1]
    dst[di + 2] = src16[si + 2]
    dst[di + 3] = src16[si + 3]
  }

  for (let y = 0; y < tilePx; y++) {
    for (let x = 0; x < tilePx; x++) {
      copyPixel(x, y, ox + x, oy + y)
    }
  }

  // Extrude 1px padding border to prevent WebGL texture bleeding
  if (paddingPx > 0) {
    for (let x = 0; x < tilePx; x++) {
      copyPixel(x, 0, ox + x, oy - 1)
      copyPixel(x, tilePx - 1, ox + x, oy + tilePx)
    }
    for (let y = 0; y < tilePx; y++) {
      copyPixel(0, y, ox - 1, oy + y)
      copyPixel(tilePx - 1, y, ox + tilePx, oy + y)
    }
    copyPixel(0, 0, ox - 1, oy - 1)
    copyPixel(tilePx - 1, 0, ox + tilePx, oy - 1)
    copyPixel(0, tilePx - 1, ox - 1, oy + tilePx)
    copyPixel(tilePx - 1, tilePx - 1, ox + tilePx, oy + tilePx)
  }
}

export function buildFrontierAtlases(
  stitched: StitchedPokeMap,
  primary: LoadedTileset,
  west: LoadedTileset,
  east: LoadedTileset,
  animSpecs: TileAnimSpec[],
  outDir: string,
): BuiltAtlasResult {
  mkdirSync(outDir, { recursive: true })

  // Deduplicate metatile IDs present in stitched map
  const metatileToAtlas = new Map<number, number>()
  const usedMetatileIds: number[] = []
  for (const cell of stitched.cells) {
    if (!metatileToAtlas.has(cell.metatileId)) {
      usedMetatileIds.push(cell.metatileId)
      metatileToAtlas.set(cell.metatileId, usedMetatileIds.length) // 1-based; 0 = empty
    }
  }

  const tilePx = 16
  const paddingPx = 1
  const cellStride = tilePx + paddingPx * 2
  const totalSlots = usedMetatileIds.length + 1 // slot 0 left blank
  const cols = 32
  const rows = Math.ceil(totalSlots / cols)
  const atlasWidth = cols * cellStride
  const atlasHeight = rows * cellStride

  const groundRgba = new Uint8ClampedArray(atlasWidth * atlasHeight * 4)
  const overheadRgba = new Uint8ClampedArray(atlasWidth * atlasHeight * 4)
  const hasOverheadBySlot = new Array<boolean>(totalSlots).fill(false)

  // Track animated metatile frames to pack into anim-atlas.png
  type PendingAnim = {
    atlasIndex: number
    layer: 'ground' | 'overhead'
    intervalMs: number
    frameRgbas: Uint8ClampedArray[]
  }
  const pendingAnims: PendingAnim[] = []

  for (let i = 0; i < usedMetatileIds.length; i++) {
    const globalId = usedMetatileIds[i]
    const atlasIndex = i + 1
    const cellX = atlasIndex % cols
    const cellY = Math.floor(atlasIndex / cols)

    const ctx = resolveMetatileContext(globalId, primary, west, east)
    if (!ctx.def) continue

    const secondaryScope: 'west' | 'east' = ctx.scope === 'east' ? 'east' : 'west'
    const rendered = renderMetatileToRgba(
      ctx.def,
      ctx.attr,
      primary,
      ctx.secondary,
      secondaryScope,
    )

    blitPaddedTile(rendered.ground, groundRgba, atlasWidth, cellX, cellY, paddingPx)
    if (rendered.hasOverhead) {
      hasOverheadBySlot[atlasIndex] = true
      blitPaddedTile(rendered.overhead, overheadRgba, atlasWidth, cellX, cellY, paddingPx)
    }

    // Check if any sub-tile in this metatile matches an animation spec
    const subTiles = [...ctx.def.bottom, ...ctx.def.top]
    const matchedSpec = animSpecs.find((spec) =>
      subTiles.some(
        (st) =>
          ((spec.scope === 'primary' && st.tileIndex < PRIMARY_METATILE_COUNT) ||
            (spec.scope === secondaryScope && st.tileIndex >= PRIMARY_METATILE_COUNT)) &&
          st.tileIndex >= spec.startTile &&
          st.tileIndex < spec.startTile + spec.tileCount,
      ),
    )

    if (matchedSpec) {
      const groundFrames: Uint8ClampedArray[] = []
      const overheadFrames: Uint8ClampedArray[] = []
      let overheadAnimDiffers = false

      for (let f = 0; f < matchedSpec.frames.length; f++) {
        const fr = renderMetatileToRgba(ctx.def, ctx.attr, primary, ctx.secondary, secondaryScope, {
          spec: matchedSpec,
          frameIndex: f,
        })
        groundFrames.push(fr.ground)
        overheadFrames.push(fr.overhead)
        if (fr.hasOverhead && f > 0) {
          for (let p = 0; p < fr.overhead.length; p++) {
            if (fr.overhead[p] !== overheadFrames[0][p]) {
              overheadAnimDiffers = true
              break
            }
          }
        }
      }

      // Check if ground actually changes across frames
      let groundAnimDiffers = false
      for (let f = 1; f < groundFrames.length && !groundAnimDiffers; f++) {
        for (let p = 0; p < groundFrames[f].length; p++) {
          if (groundFrames[f][p] !== groundFrames[0][p]) {
            groundAnimDiffers = true
            break
          }
        }
      }

      if (groundAnimDiffers) {
        pendingAnims.push({
          atlasIndex,
          layer: 'ground',
          intervalMs: matchedSpec.intervalMs,
          frameRgbas: groundFrames,
        })
      }
      if (overheadAnimDiffers) {
        pendingAnims.push({
          atlasIndex,
          layer: 'overhead',
          intervalMs: matchedSpec.intervalMs,
          frameRgbas: overheadFrames,
        })
      }
    }
  }

  // Pack all animated frames into anim-atlas.png
  const totalAnimFrames = pendingAnims.reduce((acc, a) => acc + a.frameRgbas.length, 0)
  const animCols = 32
  const animRows = Math.max(1, Math.ceil(totalAnimFrames / animCols))
  const animWidth = animCols * cellStride
  const animHeight = animRows * cellStride
  const animRgba = new Uint8ClampedArray(animWidth * animHeight * 4)
  const animations: BuiltAtlasAnimation[] = []

  let animSlot = 0
  for (const pa of pendingAnims) {
    const frames: { x: number; y: number }[] = []
    for (const frRgba of pa.frameRgbas) {
      const cx = animSlot % animCols
      const cy = Math.floor(animSlot / animCols)
      blitPaddedTile(frRgba, animRgba, animWidth, cx, cy, paddingPx)
      frames.push({ x: cx * cellStride, y: cy * cellStride })
      animSlot++
    }
    animations.push({
      atlasIndex: pa.atlasIndex,
      layer: pa.layer,
      frames,
      intervalMs: pa.intervalMs,
    })
  }

  // Build final grids & behaviors
  const groundGrid: number[] = new Array(stitched.cells.length)
  const overheadGrid: number[] = new Array(stitched.cells.length)
  const behaviors: number[] = new Array(stitched.cells.length)

  for (let i = 0; i < stitched.cells.length; i++) {
    const cell = stitched.cells[i]
    const atlasIndex = metatileToAtlas.get(cell.metatileId) ?? 0
    groundGrid[i] = atlasIndex
    overheadGrid[i] = hasOverheadBySlot[atlasIndex] ? atlasIndex : 0
    const ctx = resolveMetatileContext(cell.metatileId, primary, west, east)
    behaviors[i] = ctx.attr.behavior
  }

  const groundAtlasPath = resolve(outDir, 'ground-atlas.png')
  const overheadAtlasPath = resolve(outDir, 'overhead-atlas.png')
  const animAtlasPath = resolve(outDir, 'anim-atlas.png')

  writeFileSync(
    groundAtlasPath,
    encode({ width: atlasWidth, height: atlasHeight, data: groundRgba, depth: 8, channels: 4 }),
  )
  writeFileSync(
    overheadAtlasPath,
    encode({ width: atlasWidth, height: atlasHeight, data: overheadRgba, depth: 8, channels: 4 }),
  )
  writeFileSync(
    animAtlasPath,
    encode({ width: animWidth, height: animHeight, data: animRgba, depth: 8, channels: 4 }),
  )

  return {
    groundGrid,
    overheadGrid,
    behaviors,
    cols,
    rows,
    tilePx,
    paddingPx,
    animations,
    groundAtlasPath,
    overheadAtlasPath,
    animAtlasPath,
    usedMetatileIds,
    voidSlots: computeInteriorVoidSlots(groundRgba, overheadRgba, hasOverheadBySlot, {
      cols,
      rows,
      tilePx,
      paddingPx,
    }).filter((slot) => slot > 0 && slot <= usedMetatileIds.length),
  }
}

export type SingleMapAtlasResult = {
  groundGrid: number[]
  overheadGrid: number[]
  behaviors: number[]
  cols: number
  rows: number
  tilePx: number
  paddingPx: number
  groundUrl: string
  overheadUrl: string
  usedMetatileIds: number[]
  /** Atlas slots whose ground pixels are fully black/transparent (outside the room). */
  voidSlots: number[]
}

/**
 * Returns atlas slots whose inner tile pixels are all transparent (alpha 0) or all
 * near-black (r,g,b <= 8). Used to mark cells outside interior rooms as `void`.
 */
export function detectVoidSlots(
  rgba: Uint8Array | Uint8ClampedArray,
  atlas: { cols: number; rows: number; tilePx: number; paddingPx: number },
): number[] {
  const stride = atlas.tilePx + atlas.paddingPx * 2
  const width = atlas.cols * stride
  const result: number[] = []
  for (let slot = 0; slot < atlas.cols * atlas.rows; slot++) {
    const cx = slot % atlas.cols
    const cy = Math.floor(slot / atlas.cols)
    let isVoid = true
    for (let y = 0; y < atlas.tilePx && isVoid; y++) {
      for (let x = 0; x < atlas.tilePx; x++) {
        const px = cx * stride + atlas.paddingPx + x
        const py = cy * stride + atlas.paddingPx + y
        const o = (py * width + px) * 4
        const transparent = rgba[o + 3] === 0
        const black = rgba[o] <= 8 && rgba[o + 1] <= 8 && rgba[o + 2] <= 8
        if (!transparent && !black) {
          isVoid = false
          break
        }
      }
    }
    if (isVoid) result.push(slot)
  }
  return result
}

/**
 * A slot is void only when its ground art is empty/black AND it has no visible
 * overhead art (some interiors draw their walls/bricks entirely on the overhead layer).
 */
export function computeInteriorVoidSlots(
  groundRgba: Uint8Array | Uint8ClampedArray,
  overheadRgba: Uint8Array | Uint8ClampedArray,
  hasOverheadBySlot: boolean[],
  atlas: { cols: number; rows: number; tilePx: number; paddingPx: number },
): number[] {
  const overheadVoid = new Set(detectVoidSlots(overheadRgba, atlas))
  return detectVoidSlots(groundRgba, atlas).filter(
    (slot) => !hasOverheadBySlot[slot] || overheadVoid.has(slot),
  )
}

/**
 * Builds padded ground + overhead PNG atlases for a single GBA map (typically an interior)
 * using its primary + secondary tilesets.
 */
export function buildSingleMapAtlas(
  cells: { metatileId: number; collision: number; elevation: number }[],
  primary: LoadedTileset,
  secondary: LoadedTileset,
  outDir: string,
  filePrefix: string,
  publicBaseUrl: string,
): SingleMapAtlasResult {
  mkdirSync(outDir, { recursive: true })

  const usedSet = new Set<number>()
  for (const c of cells) {
    usedSet.add(c.metatileId)
  }
  const usedMetatileIds = Array.from(usedSet).sort((a, b) => a - b)

  const tilePx = 16
  const paddingPx = 1
  const cellStride = tilePx + paddingPx * 2
  const totalSlots = usedMetatileIds.length + 1
  const cols = Math.min(32, Math.max(1, totalSlots))
  const rows = Math.max(1, Math.ceil(totalSlots / cols))

  const atlasWidth = cols * cellStride
  const atlasHeight = rows * cellStride
  const groundRgba = new Uint8ClampedArray(atlasWidth * atlasHeight * 4)
  const overheadRgba = new Uint8ClampedArray(atlasWidth * atlasHeight * 4)

  const metatileToAtlas = new Map<number, number>()
  const hasOverheadBySlot: boolean[] = new Array(totalSlots).fill(false)

  for (let i = 0; i < usedMetatileIds.length; i++) {
    const mtId = usedMetatileIds[i]
    const atlasIndex = i + 1
    metatileToAtlas.set(mtId, atlasIndex)

    const cellX = atlasIndex % cols
    const cellY = Math.floor(atlasIndex / cols)
    const ctx = resolveMetatileContext(mtId, primary, secondary, secondary)
    if (!ctx.def) continue

    const rendered = renderMetatileToRgba(ctx.def, ctx.attr, primary, secondary, 'west')
    blitPaddedTile(rendered.ground, groundRgba, atlasWidth, cellX, cellY, paddingPx)
    if (rendered.hasOverhead) {
      hasOverheadBySlot[atlasIndex] = true
      blitPaddedTile(rendered.overhead, overheadRgba, atlasWidth, cellX, cellY, paddingPx)
    }
  }

  const groundGrid = new Array<number>(cells.length)
  const overheadGrid = new Array<number>(cells.length)
  const behaviors = new Array<number>(cells.length)

  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i]
    const atlasIndex = metatileToAtlas.get(cell.metatileId) ?? 0
    groundGrid[i] = atlasIndex
    overheadGrid[i] = hasOverheadBySlot[atlasIndex] ? atlasIndex : 0
    const ctx = resolveMetatileContext(cell.metatileId, primary, secondary, secondary)
    behaviors[i] = ctx.attr.behavior
  }

  const groundFile = `${filePrefix}-ground-atlas.png`
  const overheadFile = `${filePrefix}-overhead-atlas.png`
  writeFileSync(
    resolve(outDir, groundFile),
    encode({ width: atlasWidth, height: atlasHeight, data: groundRgba, depth: 8, channels: 4 }),
  )
  writeFileSync(
    resolve(outDir, overheadFile),
    encode({ width: atlasWidth, height: atlasHeight, data: overheadRgba, depth: 8, channels: 4 }),
  )

  return {
    groundGrid,
    overheadGrid,
    behaviors,
    cols,
    rows,
    tilePx,
    paddingPx,
    groundUrl: `${publicBaseUrl}/${groundFile}`,
    overheadUrl: `${publicBaseUrl}/${overheadFile}`,
    usedMetatileIds,
  }
}
