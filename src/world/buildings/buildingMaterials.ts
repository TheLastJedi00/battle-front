import * as THREE from 'three'
import type { BuildingPalette } from '../../logic/types'

export type BuildingSurfacePattern =
  | 'plaster'
  | 'stone-block'
  | 'shingles'
  | 'metal-ribbed'
  | 'scales'
  | 'wood-slat'
  | 'rock-cliff'

export type SurfaceTexturePair = {
  map: THREE.CanvasTexture
  normalMap: THREE.CanvasTexture
}

function hash2d(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123
  return n - Math.floor(n)
}

function buildSobelNormalCanvas(src: HTMLCanvasElement, strength = 2.4): HTMLCanvasElement {
  const w = src.width
  const h = src.height
  const sctx = src.getContext('2d')!
  const img = sctx.getImageData(0, 0, w, h).data

  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  const octx = out.getContext('2d')!
  const outImg = octx.createImageData(w, h)
  const dst = outImg.data

  const luma = (x: number, y: number) => {
    const wx = ((x % w) + w) % w
    const wy = ((y % h) + h) % h
    const i = (wy * w + wx) * 4
    return (0.299 * img[i] + 0.587 * img[i + 1] + 0.114 * img[i + 2]) / 255
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = luma(x - 1, y - 1)
      const t = luma(x, y - 1)
      const tr = luma(x + 1, y - 1)
      const l = luma(x - 1, y)
      const r = luma(x + 1, y)
      const bl = luma(x - 1, y + 1)
      const b = luma(x, y + 1)
      const br = luma(x + 1, y + 1)

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength
      const dz = 1.0
      const len = Math.hypot(dx, dy, dz) || 1

      const i = (y * w + x) * 4
      dst[i] = Math.round(((-dx / len) * 0.5 + 0.5) * 255)
      dst[i + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255)
      dst[i + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255)
      dst[i + 3] = 255
    }
  }

  octx.putImageData(outImg, 0, 0)
  return out
}

function drawPatternCanvas(
  pattern: BuildingSurfacePattern,
  palette: BuildingPalette,
  useRoofColors: boolean,
): HTMLCanvasElement {
  const size = 32
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  const base = useRoofColors ? palette.roof : palette.wall
  const light = useRoofColors ? palette.roofLight : palette.wall
  const shade = useRoofColors ? palette.roofDark : palette.wallShade
  const dark = palette.dark

  ctx.fillStyle = base
  ctx.fillRect(0, 0, size, size)

  if (pattern === 'plaster') {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const h = hash2d(x, y, 7)
        if (h < 0.14) {
          ctx.fillStyle = shade
          ctx.fillRect(x, y, 1, 1)
        } else if (h > 0.9) {
          ctx.fillStyle = '#ffffff'
          ctx.globalAlpha = 0.18
          ctx.fillRect(x, y, 1, 1)
          ctx.globalAlpha = 1
        }
      }
    }
    // Subtle architectural course lines every 8px
    ctx.fillStyle = shade
    for (let y = 7; y < size; y += 8) {
      ctx.fillRect(0, y, size, 1)
    }
    ctx.fillStyle = '#ffffff'
    ctx.globalAlpha = 0.22
    for (let y = 0; y < size; y += 8) {
      ctx.fillRect(0, y, size, 1)
    }
    ctx.globalAlpha = 1
  } else if (pattern === 'stone-block') {
    const rowH = 8
    const colW = 16
    for (let row = 0; row < size / rowH; row++) {
      const y0 = row * rowH
      const xOffset = (row % 2) * (colW / 2)
      for (let x = 0; x < size; x++) {
        const bx = (x + xOffset) % colW
        for (let dy = 0; dy < rowH; dy++) {
          const y = y0 + dy
          if (dy === rowH - 1 || bx === colW - 1) {
            ctx.fillStyle = dark
            ctx.globalAlpha = 0.42
            ctx.fillRect(x, y, 1, 1)
            ctx.globalAlpha = 1
          } else if (dy === 0 || bx === 0) {
            ctx.fillStyle = light
            ctx.fillRect(x, y, 1, 1)
          } else {
            const h = hash2d(x, y, 19)
            if (h < 0.2) {
              ctx.fillStyle = shade
              ctx.fillRect(x, y, 1, 1)
            } else if (h > 0.86) {
              ctx.fillStyle = light
              ctx.fillRect(x, y, 1, 1)
            }
          }
        }
      }
    }
  } else if (pattern === 'shingles') {
    const rowH = 8
    const tileW = 8
    for (let row = 0; row < size / rowH; row++) {
      const y0 = row * rowH
      const offset = (row % 2) * 4
      for (let y = 0; y < rowH; y++) {
        for (let x = 0; x < size; x++) {
          const tx = (x + offset) % tileW
          if (y === rowH - 1) {
            ctx.fillStyle = dark
            ctx.globalAlpha = 0.5
            ctx.fillRect(x, y0 + y, 1, 1)
            ctx.globalAlpha = 1
          } else if (y === rowH - 2 || tx === tileW - 1) {
            ctx.fillStyle = shade
            ctx.fillRect(x, y0 + y, 1, 1)
          } else if (y === 0 || (y === 1 && tx > 0 && tx < tileW - 1)) {
            ctx.fillStyle = light
            ctx.fillRect(x, y0 + y, 1, 1)
          }
        }
      }
    }
  } else if (pattern === 'metal-ribbed') {
    for (let x = 0; x < size; x++) {
      const rx = x % 8
      if (rx === 0) {
        ctx.fillStyle = light
        ctx.fillRect(x, 0, 1, size)
      } else if (rx === 1) {
        ctx.fillStyle = base
        ctx.fillRect(x, 0, 1, size)
      } else if (rx === 6) {
        ctx.fillStyle = shade
        ctx.fillRect(x, 0, 1, size)
      } else if (rx === 7) {
        ctx.fillStyle = dark
        ctx.globalAlpha = 0.45
        ctx.fillRect(x, 0, 1, size)
        ctx.globalAlpha = 1
      }
    }
    // Horizontal panel seam + rivets
    ctx.fillStyle = shade
    ctx.fillRect(0, 15, size, 1)
    ctx.fillRect(0, 31, size, 1)
    ctx.fillStyle = light
    for (let x = 3; x < size; x += 8) {
      ctx.fillRect(x, 2, 1, 1)
      ctx.fillRect(x, 18, 1, 1)
    }
  } else if (pattern === 'scales') {
    const cell = 8
    for (let y = 0; y < size; y++) {
      const row = Math.floor(y / cell)
      const ly = y % cell
      const shift = (row % 2) * (cell / 2)
      for (let x = 0; x < size; x++) {
        const lx = (x + shift) % cell
        const dist = Math.abs(lx - 3.5) + Math.abs(ly - 3.5)
        if (dist > 4.6) {
          ctx.fillStyle = dark
          ctx.fillRect(x, y, 1, 1)
        } else if (dist > 3.6) {
          ctx.fillStyle = shade
          ctx.fillRect(x, y, 1, 1)
        } else if (ly <= 2 && dist < 2.5) {
          ctx.fillStyle = light
          ctx.fillRect(x, y, 1, 1)
        }
      }
    }
  } else if (pattern === 'wood-slat') {
    for (let y = 0; y < size; y++) {
      const py = y % 8
      if (py === 7) {
        ctx.fillStyle = dark
        ctx.globalAlpha = 0.55
        ctx.fillRect(0, y, size, 1)
        ctx.globalAlpha = 1
      } else if (py === 0) {
        ctx.fillStyle = light
        ctx.fillRect(0, y, size, 1)
      } else {
        for (let x = 0; x < size; x++) {
          const h = hash2d(x, Math.floor(y / 2), 41)
          if (h < 0.25) {
            ctx.fillStyle = shade
            ctx.fillRect(x, y, 1, 1)
          }
        }
      }
    }
  } else if (pattern === 'rock-cliff') {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const band = Math.floor(y / 6) % 2
        const h = hash2d(x, y, 67 + band * 13)
        if (h < 0.22) {
          ctx.fillStyle = dark
          ctx.globalAlpha = 0.5
          ctx.fillRect(x, y, 1, 1)
          ctx.globalAlpha = 1
        } else if (h < 0.45) {
          ctx.fillStyle = shade
          ctx.fillRect(x, y, 1, 1)
        } else if (h > 0.82) {
          ctx.fillStyle = light
          ctx.fillRect(x, y, 1, 1)
        }
      }
    }
  }

  return canvas
}

const surfaceCache = new Map<string, SurfaceTexturePair>()

function configurePixelTexture(tex: THREE.CanvasTexture, repeatX: number, repeatY: number, srgb: boolean) {
  tex.magFilter = THREE.NearestFilter
  tex.minFilter = THREE.NearestFilter
  tex.generateMipmaps = false
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(repeatX, repeatY)
  if (srgb) {
    tex.colorSpace = THREE.SRGBColorSpace
  }
  tex.needsUpdate = true
}

/**
 * Returns a cached pixel-art color + Sobel normal CanvasTexture pair for a building surface.
 */
export function getBuildingSurfaceTextures(
  pattern: BuildingSurfacePattern,
  palette: BuildingPalette,
  useRoofColors: boolean,
  repeatX = 1,
  repeatY = 1,
): SurfaceTexturePair {
  const key = [
    pattern,
    useRoofColors ? 'R' : 'W',
    palette.roof,
    palette.wall,
    palette.dark,
    repeatX.toFixed(2),
    repeatY.toFixed(2),
  ].join('|')

  const cached = surfaceCache.get(key)
  if (cached) return cached

  const colorCanvas = drawPatternCanvas(pattern, palette, useRoofColors)
  const normalCanvas = buildSobelNormalCanvas(colorCanvas, pattern === 'plaster' ? 1.8 : 2.8)

  const map = new THREE.CanvasTexture(colorCanvas)
  configurePixelTexture(map, repeatX, repeatY, true)

  const normalMap = new THREE.CanvasTexture(normalCanvas)
  configurePixelTexture(normalMap, repeatX, repeatY, false)

  const pair = { map, normalMap }
  surfaceCache.set(key, pair)
  return pair
}

const cutoutCache = new Map<string, THREE.Texture<TexImageSource>>()

/**
 * Loads an original pokeemerald building cutout PNG (door, facade, sign) with crisp pixel filtering.
 */
export function loadBuildingCutoutTexture(url: string): THREE.Texture<TexImageSource> {
  const cached = cutoutCache.get(url)
  if (cached) return cached

  const fallbackCanvas = document.createElement('canvas')
  fallbackCanvas.width = 16
  fallbackCanvas.height = 16
  const ctx = fallbackCanvas.getContext('2d')!
  ctx.fillStyle = '#252b36'
  ctx.fillRect(0, 0, 16, 16)

  const tex = new THREE.Texture<TexImageSource>(fallbackCanvas)
  tex.magFilter = THREE.NearestFilter
  tex.minFilter = THREE.NearestFilter
  tex.generateMipmaps = false
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.ClampToEdgeWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  tex.needsUpdate = true

  if (typeof Image !== 'undefined') {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      tex.image = img
      tex.needsUpdate = true
    }
    img.src = url
  }

  cutoutCache.set(url, tex)
  return tex
}

export function normalScaleVec(strength: number): THREE.Vector2 {
  const s = Math.max(0, strength) * 0.65
  return new THREE.Vector2(s, s)
}
