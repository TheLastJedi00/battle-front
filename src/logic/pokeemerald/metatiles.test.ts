import { describe, expect, it } from 'vitest'
import {
  parseBehaviorsHeader,
  parseMapBin,
  parseMetatileAttributes,
  parseMetatiles,
} from './metatiles'

function u16le(values: number[]): Uint8Array {
  const buf = new Uint8Array(values.length * 2)
  const view = new DataView(buf.buffer)
  values.forEach((v, i) => view.setUint16(i * 2, v, true))
  return buf
}

function u32le(values: number[]): Uint8Array {
  const buf = new Uint8Array(values.length * 4)
  const view = new DataView(buf.buffer)
  values.forEach((v, i) => view.setUint32(i * 4, v, true))
  return buf
}

describe('parseMetatiles', () => {
  it('decodifica dual-layer (8 sub-tiles) com tileIndex, flipH, flipV e paletteId', () => {
    // sub-tile 0: tileIndex=513, flipH=true (0x0400), flipV=false, paletteId=6 (6 << 12 = 0x6000)
    const entry0 = 513 | 0x0400 | (6 << 12)
    // sub-tile 4 (top layer): tileIndex=42, flipH=false, flipV=true (0x0800), paletteId=2 (0x2000)
    const entry4 = 42 | 0x0800 | (2 << 12)
    const raw = u16le([entry0, 0, 0, 0, entry4, 0, 0, 0])

    const metatiles = parseMetatiles(raw, 2)
    expect(metatiles).toHaveLength(1)
    expect(metatiles[0].bottom[0]).toEqual({
      tileIndex: 513,
      flipH: true,
      flipV: false,
      paletteId: 6,
    })
    expect(metatiles[0].top[0]).toEqual({
      tileIndex: 42,
      flipH: false,
      flipV: true,
      paletteId: 2,
    })
    expect(metatiles[0].middle).toBeUndefined()
  })

  it('decodifica triple-layer (12 sub-tiles)', () => {
    const raw = u16le([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    const metatiles = parseMetatiles(raw, 3)
    expect(metatiles).toHaveLength(1)
    expect(metatiles[0].bottom.map((s) => s.tileIndex)).toEqual([1, 2, 3, 4])
    expect(metatiles[0].middle?.map((s) => s.tileIndex)).toEqual([5, 6, 7, 8])
    expect(metatiles[0].top.map((s) => s.tileIndex)).toEqual([9, 10, 11, 12])
  })
})

describe('parseMetatileAttributes', () => {
  it('detecta e decodifica atributos de 16 bits (behavior + layerType)', () => {
    // Metatile 0: behavior = 0x3B (MB_JUMP_SOUTH), layerType = 1 (Covered) -> (1 << 12) | 0x3B
    // Metatile 1: behavior = 0x02, layerType = 2 (Split) -> (2 << 12) | 0x02
    const raw = u16le([(1 << 12) | 0x3b, (2 << 12) | 0x02])
    const attrs = parseMetatileAttributes(raw, 2)
    expect(attrs).toEqual([
      { behavior: 0x3b, layerType: 1 },
      { behavior: 0x02, layerType: 2 },
    ])
  })

  it('detecta e decodifica atributos de 32 bits', () => {
    // 32-bit FRLG/expansion style: behavior bits 0..8 (0x1FF), layerType bits 29..31
    const raw = u32le([(1 << 29) | 0x3b, (2 << 29) | 0x02])
    const attrs = parseMetatileAttributes(raw, 2)
    expect(attrs).toEqual([
      { behavior: 0x3b, layerType: 1 },
      { behavior: 0x02, layerType: 2 },
    ])
  })
})

describe('parseMapBin', () => {
  it('decodifica metatileId, collision e elevation de cada célula', () => {
    // Cell 0: metatileId = 0x205 (517), collision = 1 (1 << 10), elevation = 3 (3 << 12)
    const c0 = 0x205 | (1 << 10) | (3 << 12)
    // Cell 1: metatileId = 0x001, collision = 0, elevation = 15 (15 << 12)
    const c1 = 0x001 | (15 << 12)
    const cells = parseMapBin(u16le([c0, c1]), 2, 1)

    expect(cells).toEqual([
      { metatileId: 0x205, collision: 1, elevation: 3 },
      { metatileId: 0x001, collision: 0, elevation: 15 },
    ])
  })

  it('lança erro quando o tamanho do buffer não bate com width * height * 2', () => {
    expect(() => parseMapBin(u16le([0, 0]), 2, 2)).toThrow(/size|bytes|expected/i)
  })
})

describe('parseBehaviorsHeader', () => {
  it('extrai #define MB_* hexadecimais e decimais de metatile_behaviors.h', () => {
    const header = `
      #define MB_NORMAL 0x00
      #define MB_JUMP_EAST 0x38
      #define MB_JUMP_WEST 0x39
      #define MB_JUMP_NORTH 0x3A
      #define MB_JUMP_SOUTH 0x3B
      #define MB_CUSTOM 120
    `
    const map = parseBehaviorsHeader(header)
    expect(map.MB_NORMAL).toBe(0)
    expect(map.MB_JUMP_EAST).toBe(0x38)
    expect(map.MB_JUMP_SOUTH).toBe(0x3b)
    expect(map.MB_CUSTOM).toBe(120)
  })
})
