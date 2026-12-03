import { describe, expect, it } from 'vitest'
import type { BuildingManifestSpec } from '../../src/logic/buildingManifest'
import {
  clearBuildingFootprint,
  cropCompositeRegionRgba,
  extractDominantPalette,
} from './extractBuildingTextures'

function makeSolidAtlas(slotColors: [number, number, number, number][], tilePx = 16, paddingPx = 1) {
  const cols = slotColors.length
  const stride = tilePx + paddingPx * 2
  const width = cols * stride
  const height = stride
  const data = new Uint8Array(width * height * 4)

  for (let s = 0; s < slotColors.length; s++) {
    const [r, g, b, a] = slotColors[s]
    for (let y = 0; y < stride; y++) {
      for (let x = 0; x < stride; x++) {
        const px = s * stride + x
        const idx = (y * width + px) * 4
        data[idx] = r
        data[idx + 1] = g
        data[idx + 2] = b
        data[idx + 3] = a
      }
    }
  }
  return { data, width, height, cols, tilePx, paddingPx }
}

describe('extractBuildingTextures', () => {
  it('extracts dominant roof, wall, and dark palette colors ignoring transparent pixels', () => {
    const w = 16
    const h = 16
    const rgba = new Uint8Array(w * h * 4)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4
        if (y < 2) {
          // Transparent border
          rgba[i + 3] = 0
        } else if (y < 8) {
          // Saturated red roof
          rgba[i] = 216
          rgba[i + 1] = 64
          rgba[i + 2] = 56
          rgba[i + 3] = 255
        } else if (y < 14) {
          // Bright warm wall
          rgba[i] = 238
          rgba[i + 1] = 232
          rgba[i + 2] = 220
          rgba[i + 3] = 255
        } else {
          // Dark trim/shadow
          rgba[i] = 36
          rgba[i + 1] = 32
          rgba[i + 2] = 44
          rgba[i + 3] = 255
        }
      }
    }

    const fallback = {
      roof: '#112233',
      roofLight: '#223344',
      roofDark: '#001122',
      wall: '#eeeeee',
      wallShade: '#cccccc',
      trim: '#aaaaaa',
      accent: '#ffaa00',
      dark: '#111111',
    }
    const palette = extractDominantPalette(rgba, w, h, fallback)

    expect(palette.roof.toLowerCase()).toMatch(/^#[0-9a-f]{6}$/)
    // Roof should pick up the saturated red (R > G + 80)
    const r = Number.parseInt(palette.roof.slice(1, 3), 16)
    const g = Number.parseInt(palette.roof.slice(3, 5), 16)
    expect(r).toBeGreaterThan(g + 80)
    // Wall should pick up the bright plaster
    const wr = Number.parseInt(palette.wall.slice(1, 3), 16)
    expect(wr).toBeGreaterThan(190)
  })

  it('crops a composite tile region (ground + overhead) to exact pixel dimensions', () => {
    const groundAtlas = makeSolidAtlas([
      [0, 0, 0, 0],
      [200, 180, 160, 255],
      [40, 80, 200, 255],
    ])
    const overheadAtlas = makeSolidAtlas([
      [0, 0, 0, 0],
      [220, 40, 40, 255],
    ])
    // 4x4 grid
    const groundGrid = new Array(16).fill(1)
    const overheadGrid = new Array(16).fill(0)
    groundGrid[1 * 4 + 2] = 2
    overheadGrid[1 * 4 + 1] = 1

    const cropped = cropCompositeRegionRgba(
      groundAtlas,
      overheadAtlas,
      groundGrid,
      overheadGrid,
      4,
      { x: 1, y: 1, w: 2, h: 1 },
    )

    expect(cropped.width).toBe(32)
    expect(cropped.height).toBe(16)
    // Tile (1,1) has overhead red on top
    expect(cropped.rgba[0]).toBe(220)
    expect(cropped.rgba[1]).toBe(40)
    // Tile (2,1) at x=16 has ground blue
    const idx2 = 16 * 4
    expect(cropped.rgba[idx2]).toBe(40)
    expect(cropped.rgba[idx2 + 2]).toBe(200)
  })

  it('clears ground/overhead and levels terrainHeights inside footprint while preserving outside cells', () => {
    const gridW = 10
    const gridH = 10
    const ground = new Array(gridW * gridH).fill(9)
    const overhead = new Array(gridW * gridH).fill(3)
    const terrainHeights = new Array(gridW * gridH).fill(-1.1)
    // Sample floor tile at (4, 6) has slot 5
    ground[6 * gridW + 4] = 5
    terrainHeights[6 * gridW + 4] = 0.85

    const spec: BuildingManifestSpec = {
      id: 'test-bldg',
      kind: 'pokemon-center',
      x: 2,
      y: 2,
      w: 4,
      h: 4,
      doorX: 4,
      doorY: 5,
      floorFillSample: { x: 4, y: 6 },
      facadeRect: { x: 2, y: 2, w: 4, h: 4 },
      doorRect: { x: 4, y: 4, w: 1, h: 2 },
      fallbackPalette: {
        roof: '#d9483b',
        roofLight: '#f26d5e',
        roofDark: '#9e2a22',
        wall: '#f2efe8',
        wallShade: '#cfd6dc',
        trim: '#8da0b0',
        accent: '#ffffff',
        dark: '#2d3742',
      },
    }

    clearBuildingFootprint(ground, overhead, terrainHeights, gridW, gridH, spec, 0.85)

    // Inside footprint (2..5, 2..5)
    expect(ground[3 * gridW + 3]).toBe(5)
    expect(overhead[3 * gridW + 3]).toBe(0)
    expect(terrainHeights[5 * gridW + 4]).toBeCloseTo(0.85, 4)

    // Outside footprint stays untouched
    expect(ground[1 * gridW + 1]).toBe(9)
    expect(overhead[1 * gridW + 1]).toBe(3)
    expect(terrainHeights[1 * gridW + 1]).toBeCloseTo(-1.1, 4)
  })

  it('respects clearGround: false for cliff-embedded cave entrances', () => {
    const gridW = 8
    const gridH = 8
    const ground = new Array(gridW * gridH).fill(7)
    const overhead = new Array(gridW * gridH).fill(2)
    const terrainHeights = new Array(gridW * gridH).fill(-0.24)

    const caveSpec: BuildingManifestSpec = {
      id: 'artisan-cave-west',
      kind: 'artisan-cave',
      x: 2,
      y: 2,
      w: 3,
      h: 2,
      doorX: 3,
      doorY: 3,
      floorFillSample: { x: 3, y: 3 },
      facadeRect: { x: 2, y: 2, w: 3, h: 2 },
      doorRect: { x: 3, y: 2, w: 1, h: 2 },
      clearGround: false,
      fallbackPalette: {
        roof: '#7a6450',
        roofLight: '#9c836c',
        roofDark: '#4f3f31',
        wall: '#6b5644',
        wallShade: '#4a3b2e',
        trim: '#52734d',
        accent: '#8c755e',
        dark: '#14110f',
      },
    }

    clearBuildingFootprint(ground, overhead, terrainHeights, gridW, gridH, caveSpec, -0.24)

    expect(ground[2 * gridW + 2]).toBe(7)
    expect(overhead[2 * gridW + 2]).toBe(2)
    expect(terrainHeights[2 * gridW + 2]).toBeCloseTo(-0.24, 4)
  })
})
