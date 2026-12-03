import { describe, expect, it } from 'vitest'
import { blitSubTile8x8, parseJascPal, type IndexedImage, type Palette16 } from './palette'

const SAMPLE_PAL = [
  'JASC-PAL',
  '0100',
  '16',
  '0 0 0',
  '255 0 0',
  '0 255 0',
  '0 0 255',
  '255 255 0',
  '0 255 255',
  '255 0 255',
  '255 255 255',
  '16 16 16',
  '32 32 32',
  '48 48 48',
  '64 64 64',
  '80 80 80',
  '96 96 96',
  '112 112 112',
  '128 128 128',
].join('\n')

describe('parseJascPal', () => {
  it('lê 16 cores RGB válidas de um arquivo JASC-PAL', () => {
    const pal = parseJascPal(SAMPLE_PAL)
    expect(pal).toHaveLength(16)
    expect(pal[0]).toEqual([0, 0, 0])
    expect(pal[1]).toEqual([255, 0, 0])
    expect(pal[15]).toEqual([128, 128, 128])
  })

  it('lança erro quando cabeçalho é inválido ou faltam cores', () => {
    expect(() => parseJascPal('NOT-PAL\n0100\n16\n')).toThrow(/JASC-PAL/)
    expect(() => parseJascPal('JASC-PAL\n0100\n16\n0 0 0\n')).toThrow(/16/)
  })
})

describe('blitSubTile8x8', () => {
  const palette: Palette16 = parseJascPal(SAMPLE_PAL)

  function makeSingleTileSheet(): IndexedImage {
    // 16 tiles wide (128x8): tile 0 empty, tile 1 has pixel (0,0)=1 (red) and (7,7)=2 (green)
    const width = 128
    const height = 8
    const indices = new Uint8Array(width * height)
    // Tile 1 starts at x=8, y=0
    indices[0 * width + 8] = 1 // top-left of tile 1 -> red
    indices[7 * width + 15] = 2 // bottom-right of tile 1 -> green
    return { width, height, indices }
  }

  it('copia o sub-tile 8x8 correto com transparência no índice 0', () => {
    const sheet = makeSingleTileSheet()
    const dst = new Uint8ClampedArray(8 * 8 * 4)

    blitSubTile8x8(sheet, 1, palette, dst, 8, 0, 0, {
      flipH: false,
      flipV: false,
      transparentZero: true,
    })

    // (0,0) -> red opaque
    expect(Array.from(dst.slice(0, 4))).toEqual([255, 0, 0, 255])
    // (1,0) -> index 0 transparent (left untouched as 0,0,0,0)
    expect(Array.from(dst.slice(4, 8))).toEqual([0, 0, 0, 0])
    // (7,7) -> green opaque
    const br = (7 * 8 + 7) * 4
    expect(Array.from(dst.slice(br, br + 4))).toEqual([0, 255, 0, 255])
  })

  it('aplica flipH, flipV e transparentZero=false corretamente', () => {
    const sheet = makeSingleTileSheet()
    const dst = new Uint8ClampedArray(8 * 8 * 4)

    blitSubTile8x8(sheet, 1, palette, dst, 8, 0, 0, {
      flipH: true,
      flipV: true,
      transparentZero: false,
    })

    // Original (0,0) red flipped H+V lands at (7,7)
    const br = (7 * 8 + 7) * 4
    expect(Array.from(dst.slice(br, br + 4))).toEqual([255, 0, 0, 255])
    // Original (7,7) green flipped H+V lands at (0,0)
    expect(Array.from(dst.slice(0, 4))).toEqual([0, 255, 0, 255])
    // Index 0 becomes opaque palette[0]
    expect(Array.from(dst.slice(4, 8))).toEqual([0, 0, 0, 255])
  })
})
