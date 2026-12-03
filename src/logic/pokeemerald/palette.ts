import { decode } from 'fast-png'

export type RgbColor = [number, number, number]
export type Palette16 = RgbColor[]

export type IndexedImage = {
  width: number
  height: number
  indices: Uint8Array
  embeddedPalette?: Palette16
}

export type BlitSubTileOptions = {
  flipH: boolean
  flipV: boolean
  transparentZero: boolean
}

export function parseJascPal(text: string): Palette16 {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)

  if (lines[0] !== 'JASC-PAL') {
    throw new Error(`Invalid JASC-PAL header: "${lines[0] ?? ''}"`)
  }

  const count = Number.parseInt(lines[2] ?? '', 10)
  if (!Number.isFinite(count) || count < 16 || lines.length < 3 + 16) {
    throw new Error(`Expected at least 16 palette colors in JASC-PAL, found ${lines.length - 3}`)
  }

  const palette: Palette16 = []
  for (let i = 0; i < 16; i++) {
    const parts = lines[3 + i].split(/\s+/).map((n) => Number.parseInt(n, 10))
    if (parts.length < 3 || parts.some((n) => !Number.isFinite(n))) {
      throw new Error(`Invalid RGB line at palette index ${i}: "${lines[3 + i]}"`)
    }
    palette.push([parts[0], parts[1], parts[2]])
  }

  return palette
}

export function decodeIndexedPng(bytes: Uint8Array): IndexedImage {
  const png = decode(bytes)
  const { width, height, data, depth, channels, palette } = png
  const totalPixels = width * height
  const indices = new Uint8Array(totalPixels)

  let embeddedPalette: Palette16 | undefined
  if (palette && palette.length > 0) {
    embeddedPalette = palette.slice(0, 16).map((c) => [c[0] ?? 0, c[1] ?? 0, c[2] ?? 0])
    while (embeddedPalette.length < 16) {
      embeddedPalette.push([0, 0, 0])
    }
  }

  if (channels === 1) {
    if (depth === 4 && data.length < totalPixels) {
      const rowBytes = Math.ceil(width / 2)
      for (let y = 0; y < height; y++) {
        const rowStart = y * rowBytes
        for (let x = 0; x < width; x++) {
          const byte = data[rowStart + (x >> 1)]
          const nibble = x % 2 === 0 ? (byte >> 4) & 0x0f : byte & 0x0f
          indices[y * width + x] = nibble
        }
      }
    } else if (depth === 8 || data.length >= totalPixels) {
      for (let i = 0; i < totalPixels; i++) {
        indices[i] = data[i] & 0x0f
      }
    } else {
      throw new Error(`Unsupported indexed PNG depth: ${depth}`)
    }
  } else if (channels === 3 || channels === 4) {
    // Fallback for RGB/RGBA PNGs: map unique colors (up to 16)
    const colorMap = new Map<string, number>()
    const builtPalette: Palette16 = []
    for (let i = 0; i < totalPixels; i++) {
      const r = data[i * channels]
      const g = data[i * channels + 1]
      const b = data[i * channels + 2]
      const a = channels === 4 ? data[i * channels + 3] : 255
      if (a === 0) {
        indices[i] = 0
        continue
      }
      const key = `${r},${g},${b}`
      let idx = colorMap.get(key)
      if (idx === undefined) {
        idx = Math.min(15, builtPalette.length)
        colorMap.set(key, idx)
        if (builtPalette.length < 16) {
          builtPalette.push([r, g, b])
        }
      }
      indices[i] = idx
    }
    while (builtPalette.length < 16) builtPalette.push([0, 0, 0])
    embeddedPalette = builtPalette
  } else {
    throw new Error(`Unsupported PNG channel count: ${channels}`)
  }

  return { width, height, indices, embeddedPalette }
}

export function blitSubTile8x8(
  src: IndexedImage,
  tileIndex: number,
  palette: Palette16,
  dstRgba: Uint8ClampedArray,
  dstWidth: number,
  dstX: number,
  dstY: number,
  opts: BlitSubTileOptions,
): void {
  const tilesPerRow = Math.floor(src.width / 8)
  if (tilesPerRow <= 0 || tileIndex < 0) return

  const tileCol = tileIndex % tilesPerRow
  const tileRow = Math.floor(tileIndex / tilesPerRow)
  const srcBaseX = tileCol * 8
  const srcBaseY = tileRow * 8
  if (srcBaseY + 8 > src.height) return

  for (let py = 0; py < 8; py++) {
    const sy = srcBaseY + (opts.flipV ? 7 - py : py)
    const dy = dstY + py
    for (let px = 0; px < 8; px++) {
      const sx = srcBaseX + (opts.flipH ? 7 - px : px)
      const dx = dstX + px
      const colorIdx = src.indices[sy * src.width + sx] & 0x0f
      if (colorIdx === 0 && opts.transparentZero) {
        continue
      }
      const [r, g, b] = palette[colorIdx] ?? [0, 0, 0]
      const outOffset = (dy * dstWidth + dx) * 4
      dstRgba[outOffset] = r
      dstRgba[outOffset + 1] = g
      dstRgba[outOffset + 2] = b
      dstRgba[outOffset + 3] = 255
    }
  }
}
