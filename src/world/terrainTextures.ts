import * as THREE from 'three'
import type { TerrainKind } from '../logic/terrainRelief'

export type TextureMode = 'blended' | 'recreated' | 'original'

export const SIDE_WALL_SLOTS: Record<TerrainKind, number> = {
  grass: 0,
  soil: 1,
  plaza: 2,
  stairs: 3,
  cliff: 4,
  water: 4,
  building: 5,
}

export const SIDE_WALL_SLOT_COUNT = 6

function hash2d(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123
  return n - Math.floor(n)
}

function setPx(ctx: CanvasRenderingContext2D, ox: number, oy: number, x: number, y: number, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(ox + x, oy + y, 1, 1)
}

/**
 * Draws a recreated 16x16 Emerald-style pixel-art top tile for a semantic terrain kind.
 */
export function drawRecreatedTopTile(
  ctx: CanvasRenderingContext2D,
  kind: TerrainKind,
  ox: number,
  oy: number,
  variantSeed = 0,
): void {
  if (kind === 'grass') {
    ctx.fillStyle = '#74c5a5'
    ctx.fillRect(ox, oy, 16, 16)

    // Subtle organic turf variation
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const h = hash2d(x, y, 11 + variantSeed)
        if (h > 0.82) setPx(ctx, ox, oy, x, y, '#86d3b4')
        else if (h < 0.14) setPx(ctx, ox, oy, x, y, '#5eb190')
      }
    }

    // Classic Emerald V-shaped pixel grass blades with highlight + ground shadow
    const tufts = [
      [2, 3],
      [10, 2],
      [6, 8],
      [13, 10],
      [2, 13],
      [9, 14],
    ]
    for (const [tx, ty] of tufts) {
      setPx(ctx, ox, oy, tx, ty, '#448e72')
      setPx(ctx, ox, oy, (tx + 1) % 16, ty, '#448e72')
      setPx(ctx, ox, oy, tx, (ty + 15) % 16, '#8ee0be')
      setPx(ctx, ox, oy, (tx + 2) % 16, (ty + 15) % 16, '#56a687')
    }
    return
  }

  if (kind === 'soil') {
    ctx.fillStyle = '#d4bc80'
    ctx.fillRect(ox, oy, 16, 16)

    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const h = hash2d(x, y, 23 + variantSeed)
        if (h > 0.84) setPx(ctx, ox, oy, x, y, '#e6d39c')
        else if (h < 0.18) setPx(ctx, ox, oy, x, y, '#b89b63')
        else if (h < 0.06) setPx(ctx, ox, oy, x, y, '#967948')
      }
    }

    // Packed earth pebbles with 1px light top / dark bottom
    const pebbles = [
      [3, 4],
      [11, 3],
      [7, 10],
      [13, 13],
      [2, 12],
    ]
    for (const [px, py] of pebbles) {
      setPx(ctx, ox, oy, px, py, '#eeddb0')
      setPx(ctx, ox, oy, (px + 1) % 16, py, '#c5aa70')
      setPx(ctx, ox, oy, px, (py + 1) % 16, '#8e7144')
    }
    return
  }

  if (kind === 'plaza') {
    // Cool Frontier marble-stone 2x2 beveled slabs
    ctx.fillStyle = '#d7e1eb'
    ctx.fillRect(ox, oy, 16, 16)

    for (let sy = 0; sy < 2; sy++) {
      for (let sx = 0; sx < 2; sx++) {
        const bx = sx * 8
        const by = sy * 8
        // Top & left bevel highlight
        ctx.fillStyle = '#eef4fa'
        ctx.fillRect(ox + bx, oy + by, 8, 1)
        ctx.fillRect(ox + bx, oy + by, 1, 8)
        // Bottom & right mortar shadow
        ctx.fillStyle = '#a4b5c7'
        ctx.fillRect(ox + bx, oy + by + 7, 8, 1)
        ctx.fillRect(ox + bx + 7, oy + by, 1, 8)
        // Subtle stone speckle
        for (let y = 1; y < 7; y++) {
          for (let x = 1; x < 7; x++) {
            const h = hash2d(bx + x, by + y, 37 + variantSeed)
            if (h > 0.88) setPx(ctx, ox, oy, bx + x, by + y, '#e5edf5')
            else if (h < 0.1) setPx(ctx, ox, oy, bx + x, by + y, '#c3d0de')
          }
        }
      }
    }
    return
  }

  if (kind === 'stairs') {
    // 4 crisp stone steps (4px each: light tread edge, mid stone, dark riser shadow)
    for (let step = 0; step < 4; step++) {
      const sy = step * 4
      ctx.fillStyle = '#d8dce3'
      ctx.fillRect(ox, oy + sy, 16, 1)
      ctx.fillStyle = '#bcc1ca'
      ctx.fillRect(ox, oy + sy + 1, 16, 2)
      ctx.fillStyle = '#7c828f'
      ctx.fillRect(ox, oy + sy + 3, 16, 1)

      // Vertical stone slab joints staggered per step
      const jointX = step % 2 === 0 ? 7 : 12
      setPx(ctx, ox, oy, jointX, sy + 1, '#989eab')
      setPx(ctx, ox, oy, jointX, sy + 2, '#8b919e')
    }
    return
  }

  if (kind === 'cliff') {
    // Hoenn descending barranco / cliff face (horizontal stratified rock ledges going downward)
    ctx.fillStyle = '#8b6166'
    ctx.fillRect(ox, oy, 16, 16)

    // 3 descending horizontal rock strata bands (lighter at upper crest, deeper shadow toward base)
    const strata: [number, number, string, string, string][] = [
      [0, 5, '#b68c8a', '#996e72', '#6c484e'],
      [5, 6, '#9c7174', '#845b60', '#5b3c42'],
      [11, 5, '#825a5f', '#6d484e', '#492f35'],
    ]
    for (const [sy, sh, hi, mid, lo] of strata) {
      ctx.fillStyle = hi
      ctx.fillRect(ox, oy + sy, 16, 1)
      ctx.fillStyle = mid
      ctx.fillRect(ox, oy + sy + 1, 16, Math.max(1, sh - 2))
      ctx.fillStyle = lo
      ctx.fillRect(ox, oy + sy + sh - 1, 16, 1)
    }

    // Vertical chiseled rock fissures staggered across strata
    ctx.fillStyle = '#4e3339'
    ctx.fillRect(ox + 4, oy, 1, 5)
    ctx.fillRect(ox + 12, oy, 1, 5)
    ctx.fillRect(ox + 8, oy + 5, 1, 6)
    ctx.fillRect(ox + 2, oy + 11, 1, 5)
    ctx.fillRect(ox + 11, oy + 11, 1, 5)

    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const h = hash2d(x, y, 53 + variantSeed)
        if (h > 0.9) setPx(ctx, ox, oy, x, y, '#c49b98')
        else if (h < 0.08) setPx(ctx, ox, oy, x, y, '#4a3036')
      }
    }
    return
  }

  // Fallback for building/water if ever called directly
  ctx.fillStyle = kind === 'water' ? '#546cd5' : '#c6ced8'
  ctx.fillRect(ox, oy, 16, 16)
}

/**
 * Draws the 6x1 vertical side-wall texture strip (96x16 px) matching Hoenn's Emerald palette:
 * [0]=grass+soil edge, [1]=soil, [2]=plaza curb, [3]=stair riser, [4]=Hoenn cliff rock wall, [5]=building stone wall
 */
function drawSideWallStrip(ctx: CanvasRenderingContext2D): void {
  // Slot 0: Grass lip overhanging stratified earth/soil (x: 0..15)
  ctx.fillStyle = '#9a7452'
  ctx.fillRect(0, 0, 16, 16)
  for (let y = 3; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const h = hash2d(x, y, 101)
      if (y > 11) setPx(ctx, 0, 0, x, y, h > 0.5 ? '#6e4e38' : '#5e422f')
      else if (h > 0.78) setPx(ctx, 0, 0, x, y, '#b58d66')
      else if (h < 0.22) setPx(ctx, 0, 0, x, y, '#7d5a3f')
    }
  }
  // Overhanging emerald grass crest
  for (let x = 0; x < 16; x++) {
    const overhang = 2 + ((x * 3 + 1) % 3)
    ctx.fillStyle = '#74c5a5'
    ctx.fillRect(x, 0, 1, overhang - 1)
    ctx.fillStyle = '#479476'
    ctx.fillRect(x, overhang - 1, 1, 1)
    ctx.fillStyle = '#533928'
    ctx.fillRect(x, overhang, 1, 1)
  }

  // Slot 1: Soil / packed earth cross-section (x: 16..31)
  ctx.fillStyle = '#b69760'
  ctx.fillRect(16, 0, 16, 16)
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const h = hash2d(x, y, 202)
      if (y === 0) setPx(ctx, 16, 0, x, y, '#d8c084')
      else if (y > 12) setPx(ctx, 16, 0, x, y, '#7c613b')
      else if (h > 0.8) setPx(ctx, 16, 0, x, y, '#cbb075')
      else if (h < 0.2) setPx(ctx, 16, 0, x, y, '#937447')
    }
  }

  // Slot 2: Plaza stone curb / marble retaining wall (x: 32..47)
  ctx.fillStyle = '#b4c3d4'
  ctx.fillRect(32, 0, 16, 16)
  ctx.fillStyle = '#e4edf6'
  ctx.fillRect(32, 0, 16, 2)
  ctx.fillStyle = '#8b9db2'
  ctx.fillRect(32, 2, 16, 1)
  ctx.fillStyle = '#6c7e94'
  ctx.fillRect(32, 14, 16, 2)
  // Stone block seams
  ctx.fillStyle = '#8496ab'
  ctx.fillRect(32 + 7, 3, 1, 11)
  ctx.fillRect(32 + 15, 3, 1, 11)
  ctx.fillRect(32, 8, 16, 1)

  // Slot 3: Stair riser (x: 48..63) — stretched over each short riser: bright stone nosing
  // on top, then a dark shadowed face, so steps contrast with the light treads.
  ctx.fillStyle = '#5f6674'
  ctx.fillRect(48, 0, 16, 16)
  ctx.fillStyle = '#e6eaf0'
  ctx.fillRect(48, 0, 16, 3)
  ctx.fillStyle = '#9aa1ad'
  ctx.fillRect(48, 3, 16, 2)
  ctx.fillStyle = '#464c58'
  ctx.fillRect(48, 12, 16, 4)
  ctx.fillStyle = '#545b68'
  ctx.fillRect(48 + 5, 5, 1, 7)
  ctx.fillRect(48 + 12, 5, 1, 7)

  // Slot 4: Hoenn cliff vertical rock wall (x: 64..79)
  ctx.fillStyle = '#845b60'
  ctx.fillRect(64, 0, 16, 16)
  // Horizontal rock strata with vertical cracks (classic Emerald cliff face)
  const bands: [number, number, string, string][] = [
    [0, 5, '#ab8081', '#754e54'],
    [5, 6, '#906569', '#644248'],
    [11, 5, '#764f55', '#4c3137'],
  ]
  for (const [by, bh, hi, lo] of bands) {
    ctx.fillStyle = hi
    ctx.fillRect(64, by, 16, 1)
    ctx.fillStyle = lo
    ctx.fillRect(64, by + bh - 1, 16, 1)
  }
  // Vertical rock fissures
  ctx.fillStyle = '#4e3339'
  ctx.fillRect(64 + 4, 0, 1, 5)
  ctx.fillRect(64 + 12, 0, 1, 5)
  ctx.fillRect(64 + 8, 5, 1, 6)
  ctx.fillRect(64 + 2, 11, 1, 5)
  ctx.fillRect(64 + 11, 11, 1, 5)
  // Rock grain & edge highlights
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const h = hash2d(x, y, 404)
      if (h > 0.87) setPx(ctx, 64, 0, x, y, '#c09693')
      else if (h < 0.1) setPx(ctx, 64, 0, x, y, '#53373d')
    }
  }

  // Slot 5: Building stone/plaster lower wall (x: 80..95)
  ctx.fillStyle = '#c5ceda'
  ctx.fillRect(80, 0, 16, 16)
  ctx.fillStyle = '#e2e8f0'
  ctx.fillRect(80, 0, 16, 2)
  ctx.fillStyle = '#9aa6b8'
  ctx.fillRect(80, 2, 16, 1)
  ctx.fillStyle = '#7a8799'
  ctx.fillRect(80, 11, 16, 5)
  ctx.fillStyle = '#5a6678'
  ctx.fillRect(80, 14, 16, 2)
  ctx.fillStyle = '#93a0b2'
  ctx.fillRect(80 + 4, 3, 1, 8)
  ctx.fillRect(80 + 11, 3, 1, 8)
}

/**
 * Computes a tangent-space normal map canvas from a pixel-art diffuse canvas using a clamped Sobel filter.
 */
export function buildNormalMapCanvas(
  srcCanvas: HTMLCanvasElement,
  cellW: number,
  cellH: number,
  paddingPx = 0,
  strength = 2.0,
): HTMLCanvasElement {
  const w = srcCanvas.width
  const h = srcCanvas.height
  const srcCtx = srcCanvas.getContext('2d')
  const outCanvas = document.createElement('canvas')
  outCanvas.width = w
  outCanvas.height = h
  const outCtx = outCanvas.getContext('2d')
  if (!srcCtx || !outCtx) return outCanvas

  const srcData = srcCtx.getImageData(0, 0, w, h).data
  const outImage = outCtx.createImageData(w, h)
  const dst = outImage.data

  const strideX = cellW + paddingPx * 2
  const strideY = cellH + paddingPx * 2

  const lumaAt = (x: number, y: number, minX: number, maxX: number, minY: number, maxY: number) => {
    const cx = Math.max(minX, Math.min(maxX, x))
    const cy = Math.max(minY, Math.min(maxY, y))
    const p = (cy * w + cx) * 4
    return (0.299 * srcData[p] + 0.587 * srcData[p + 1] + 0.114 * srcData[p + 2]) / 255
  }

  for (let y = 0; y < h; y++) {
    const cellRow = Math.floor(y / strideY)
    const minY = cellRow * strideY + paddingPx
    const maxY = Math.min(h - 1, minY + cellH - 1)

    for (let x = 0; x < w; x++) {
      const cellCol = Math.floor(x / strideX)
      const minX = cellCol * strideX + paddingPx
      const maxX = Math.min(w - 1, minX + cellW - 1)

      const tl = lumaAt(x - 1, y - 1, minX, maxX, minY, maxY)
      const tc = lumaAt(x, y - 1, minX, maxX, minY, maxY)
      const tr = lumaAt(x + 1, y - 1, minX, maxX, minY, maxY)
      const ml = lumaAt(x - 1, y, minX, maxX, minY, maxY)
      const mr = lumaAt(x + 1, y, minX, maxX, minY, maxY)
      const bl = lumaAt(x - 1, y + 1, minX, maxX, minY, maxY)
      const bc = lumaAt(x, y + 1, minX, maxX, minY, maxY)
      const br = lumaAt(x + 1, y + 1, minX, maxX, minY, maxY)

      const dx = (tr + 2 * mr + br - (tl + 2 * ml + bl)) * strength
      const dy = (bl + 2 * bc + br - (tl + 2 * tc + tr)) * strength
      const dz = 1.0

      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz)
      const nx = -dx * invLen
      const ny = dy * invLen
      const nz = dz * invLen

      const out = (y * w + x) * 4
      dst[out] = Math.round((nx * 0.5 + 0.5) * 255)
      dst[out + 1] = Math.round((ny * 0.5 + 0.5) * 255)
      dst[out + 2] = Math.round((nz * 0.5 + 0.5) * 255)
      dst[out + 3] = 255
    }
  }

  outCtx.putImageData(outImage, 0, 0)
  return outCanvas
}

export function createSideWallMaterialTextures(): {
  diffuse: THREE.CanvasTexture
  normal: THREE.CanvasTexture
} {
  const canvas = document.createElement('canvas')
  canvas.width = SIDE_WALL_SLOT_COUNT * 16
  canvas.height = 16
  const ctx = canvas.getContext('2d')
  if (ctx) {
    drawSideWallStrip(ctx)
  }

  const normalCanvas = buildNormalMapCanvas(canvas, 16, 16, 0, 2.4)

  const diffuse = new THREE.CanvasTexture(canvas)
  diffuse.magFilter = THREE.NearestFilter
  diffuse.minFilter = THREE.NearestFilter
  diffuse.generateMipmaps = false
  diffuse.colorSpace = THREE.SRGBColorSpace
  diffuse.wrapS = THREE.ClampToEdgeWrapping
  diffuse.wrapT = THREE.RepeatWrapping
  diffuse.needsUpdate = true

  const normal = new THREE.CanvasTexture(normalCanvas)
  normal.magFilter = THREE.NearestFilter
  normal.minFilter = THREE.NearestFilter
  normal.generateMipmaps = false
  normal.wrapS = THREE.ClampToEdgeWrapping
  normal.wrapT = THREE.RepeatWrapping
  normal.needsUpdate = true

  return { diffuse, normal }
}

/**
 * Creates a tiny pixel-art grass tuft sprite texture (16x16 RGBA) for instanced 3D grass blades.
 */
export function createGrassTuftTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 16
  canvas.height = 16
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.clearRect(0, 0, 16, 16)
    // Cluster of 4 crisp pixel-art Emerald grass blades
    const blades: [number, number, number, string, string][] = [
      [3, 15, 7, '#438f72', '#7fd4b3'],
      [6, 15, 10, '#3a8066', '#8be0be'],
      [9, 15, 9, '#449476', '#7bd1b0'],
      [12, 15, 6, '#397b62', '#6ec4a3'],
    ]
    for (const [bx, by, h, dark, light] of blades) {
      for (let i = 0; i < h; i++) {
        const lean = i > h * 0.6 ? (bx < 8 ? -1 : 1) : 0
        ctx.fillStyle = i > h * 0.55 ? light : dark
        ctx.fillRect(bx + lean, by - i, 2, 1)
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.magFilter = THREE.NearestFilter
  tex.minFilter = THREE.NearestFilter
  tex.generateMipmaps = false
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}
