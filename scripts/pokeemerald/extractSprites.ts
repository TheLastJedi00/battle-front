import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { encode } from 'fast-png'
import { decodeIndexedPng, type IndexedImage, type Palette16 } from '../../src/logic/pokeemerald/palette'
import type { Direction } from '../../src/logic/types'

export type ExtractedNpcSpriteMeta = {
  spriteKey: string
  widthTiles: number
  heightTiles: number
}

type GfxResolution = {
  pngPath: string
  frameWidth: number
  frameHeight: number
}

export function movementTypeToFacing(movementType: string): Direction {
  const upper = movementType.toUpperCase()
  if (upper.includes('FACE_UP') || upper.includes('UP_AND_DOWN')) return 'up'
  if (upper.includes('FACE_LEFT') || upper.includes('LEFT_AND_RIGHT')) return 'left'
  if (upper.includes('FACE_RIGHT') || upper.includes('RIGHT_AND_LEFT')) return 'right'
  return 'down'
}

export function graphicsIdToSpriteKey(graphicsId: string): string {
  return graphicsId
    .replace(/^OBJ_EVENT_GFX_/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
}

function buildGfxLookup(repoDir: string): Map<string, GfxResolution> {
  const dir = resolve(repoDir, 'src/data/object_events')
  const pointersText = readFileSync(resolve(dir, 'object_event_graphics_info_pointers.h'), 'utf8')
  const infoText = readFileSync(resolve(dir, 'object_event_graphics_info.h'), 'utf8')
  const picTablesText = readFileSync(resolve(dir, 'object_event_pic_tables.h'), 'utf8')
  const graphicsText = readFileSync(resolve(dir, 'object_event_graphics.h'), 'utf8')

  // 1. [OBJ_EVENT_GFX_X] = &gObjectEventGraphicsInfo_Y
  const gfxToInfo = new Map<string, string>()
  const ptrRegex = /\[(OBJ_EVENT_GFX_[A-Z0-9_]+)\]\s*=\s*&(gObjectEventGraphicsInfo_[A-Za-z0-9_]+)/g
  let m: RegExpExecArray | null
  while ((m = ptrRegex.exec(pointersText)) !== null) {
    gfxToInfo.set(m[1], m[2])
  }

  // 2. gObjectEventGraphicsInfo_Y -> { width, height, picTable }
  const infoToSpec = new Map<string, { width: number; height: number; picTable: string }>()
  const infoRegex =
    /const\s+struct\s+ObjectEventGraphicsInfo\s+(gObjectEventGraphicsInfo_[A-Za-z0-9_]+)\s*=\s*\{([\s\S]*?)\};/g
  while ((m = infoRegex.exec(infoText)) !== null) {
    const body = m[2]
    const wMatch = /\.width\s*=\s*(\d+)/.exec(body)
    const hMatch = /\.height\s*=\s*(\d+)/.exec(body)
    const imgMatch = /\.images\s*=\s*([A-Za-z0-9_]+)/.exec(body)
    if (imgMatch) {
      infoToSpec.set(m[1], {
        width: wMatch ? Number.parseInt(wMatch[1], 10) : 16,
        height: hMatch ? Number.parseInt(hMatch[1], 10) : 32,
        picTable: imgMatch[1],
      })
    }
  }

  // 3. sPicTable_Z -> first gObjectEventPic_W symbol
  const picTableToSym = new Map<string, string>()
  const tableRegex =
    /const\s+struct\s+SpriteFrameImage\s+([A-Za-z0-9_]+)\[\]\s*=\s*\{([\s\S]*?)\};/g
  while ((m = tableRegex.exec(picTablesText)) !== null) {
    const picMatch = /(gObjectEventPic_[A-Za-z0-9_]+)/.exec(m[2])
    if (picMatch) {
      picTableToSym.set(m[1], picMatch[1])
    }
  }

  // 4. gObjectEventPic_W -> first graphics/... path
  const symToPath = new Map<string, string>()
  const gfxRegex =
    /(gObjectEventPic_[A-Za-z0-9_]+)\[\]\s*=\s*INC(?:GFX|BIN)_U(?:16|32)\(\s*"([^"]+)"/g
  while ((m = gfxRegex.exec(graphicsText)) !== null) {
    const rawPath = m[2].replace(/\.4bpp$/, '.png')
    symToPath.set(m[1], rawPath)
  }

  const resolved = new Map<string, GfxResolution>()
  for (const [gfxId, infoName] of gfxToInfo.entries()) {
    const spec = infoToSpec.get(infoName)
    if (!spec) continue
    const sym = picTableToSym.get(spec.picTable)
    if (!sym) continue
    const relPath = symToPath.get(sym)
    if (!relPath) continue
    const fullPath = resolve(repoDir, relPath)
    if (existsSync(fullPath)) {
      resolved.set(gfxId, {
        pngPath: fullPath,
        frameWidth: spec.width,
        frameHeight: spec.height,
      })
    }
  }

  return resolved
}

function blitSpriteFrame(
  src: IndexedImage,
  palette: Palette16,
  frameIndex: number,
  frameW: number,
  frameH: number,
  dst: Uint8ClampedArray,
  dstW: number,
  dstCol: number,
  dstRow: number,
  flipH: boolean,
): void {
  const framesPerRow = Math.max(1, Math.floor(src.width / frameW))
  const totalFrames = framesPerRow * Math.max(1, Math.floor(src.height / frameH))
  const safeFrame = Math.min(frameIndex, Math.max(0, totalFrames - 1))
  const srcOx = (safeFrame % framesPerRow) * frameW
  const srcOy = Math.floor(safeFrame / framesPerRow) * frameH

  const dstOx = dstCol * frameW
  const dstOy = dstRow * frameH

  for (let y = 0; y < frameH; y++) {
    const sy = srcOy + y
    if (sy >= src.height) continue
    for (let x = 0; x < frameW; x++) {
      const sx = srcOx + (flipH ? frameW - 1 - x : x)
      if (sx >= src.width) continue
      const colorIdx = src.indices[sy * src.width + sx] & 0x0f
      if (colorIdx === 0) continue
      const [r, g, b] = palette[colorIdx] ?? [0, 0, 0]
      const out = ((dstOy + y) * dstW + (dstOx + x)) * 4
      dst[out] = r
      dst[out + 1] = g
      dst[out + 2] = b
      dst[out + 3] = 255
    }
  }
}

function convertGbaSpriteTo3x4Sheet(
  src: IndexedImage,
  frameW: number,
  frameH: number,
  gfxId?: string,
): { width: number; height: number; rgba: Uint8ClampedArray } {
  const palette: Palette16 =
    src.embeddedPalette ?? Array.from({ length: 16 }, () => [255, 0, 255] as [number, number, number])

  const framesPerRow = Math.max(1, Math.floor(src.width / frameW))
  const totalFrames = framesPerRow * Math.max(1, Math.floor(src.height / frameH))

  const outW = frameW * 3
  const outH = frameH * 4
  const rgba = new Uint8ClampedArray(outW * outH * 4)

  // Standard 9-frame GBA character layout:
  // 0=down idle, 1=up idle, 2=left idle, 3/4=down walk, 5/6=up walk, 7/8=left walk
  const hasFullWalk = totalFrames >= 9
  const has3Dirs = totalFrames >= 3

  // Special case: Sudowoodo tree pic table maps down=0, up=0, left=1, right=1(mirrored)
  const isSudowoodoTree = gfxId === 'OBJ_EVENT_GFX_SUDOWOODO' && totalFrames >= 2

  const rows: { frames: [number, number, number]; flipH: boolean }[] = isSudowoodoTree
    ? [
        { frames: [0, 0, 0], flipH: false },
        { frames: [1, 1, 1], flipH: false },
        { frames: [1, 1, 1], flipH: true },
        { frames: [0, 0, 0], flipH: false },
      ]
    : [
        // row 0: down
        { frames: hasFullWalk ? [0, 3, 4] : [0, 0, 0], flipH: false },
        // row 1: left
        { frames: hasFullWalk ? [2, 7, 8] : has3Dirs ? [2, 2, 2] : [0, 0, 0], flipH: false },
        // row 2: right (mirrored left)
        { frames: hasFullWalk ? [2, 7, 8] : has3Dirs ? [2, 2, 2] : [0, 0, 0], flipH: true },
        // row 3: up
        { frames: hasFullWalk ? [1, 5, 6] : has3Dirs ? [1, 1, 1] : [0, 0, 0], flipH: false },
      ]

  for (let row = 0; row < 4; row++) {
    const spec = rows[row]
    for (let col = 0; col < 3; col++) {
      blitSpriteFrame(
        src,
        palette,
        spec.frames[col],
        frameW,
        frameH,
        rgba,
        outW,
        col,
        row,
        spec.flipH,
      )
    }
  }

  return { width: outW, height: outH, rgba }
}

export function extractFrontierSprites(
  repoDir: string,
  graphicsIds: string[],
  outDir: string,
): Map<string, ExtractedNpcSpriteMeta> {
  mkdirSync(outDir, { recursive: true })
  const lookup = buildGfxLookup(repoDir)
  const result = new Map<string, ExtractedNpcSpriteMeta>()

  // Always extract Brendan and May protagonist sprites
  const protagonists: { key: string; gfxId: string }[] = [
    { key: 'brendan', gfxId: 'OBJ_EVENT_GFX_BRENDAN_NORMAL' },
    { key: 'may', gfxId: 'OBJ_EVENT_GFX_MAY_NORMAL' },
  ]

  for (const p of protagonists) {
    const res = lookup.get(p.gfxId)
    if (res) {
      const src = decodeIndexedPng(readFileSync(res.pngPath))
      const sheet = convertGbaSpriteTo3x4Sheet(src, res.frameWidth, res.frameHeight)
      writeFileSync(
        resolve(outDir, `${p.key}.png`),
        encode({ width: sheet.width, height: sheet.height, data: sheet.rgba, depth: 8, channels: 4 }),
      )
    }
  }

  const uniqueIds = Array.from(new Set(graphicsIds))
  for (const gfxId of uniqueIds) {
    const res = lookup.get(gfxId)
    if (!res) continue

    const spriteKey = graphicsIdToSpriteKey(gfxId)
    const src = decodeIndexedPng(readFileSync(res.pngPath))
    const sheet = convertGbaSpriteTo3x4Sheet(src, res.frameWidth, res.frameHeight, gfxId)
    writeFileSync(
      resolve(outDir, `${spriteKey}.png`),
      encode({ width: sheet.width, height: sheet.height, data: sheet.rgba, depth: 8, channels: 4 }),
    )

    result.set(gfxId, {
      spriteKey,
      widthTiles: Math.max(1, Math.round(res.frameWidth / 16)),
      heightTiles: Math.max(1, Math.round(res.frameHeight / 16)),
    })
  }

  return result
}
