import * as THREE from 'three'
import type { SpriteKey, SpriteMeta } from './assets'

const TILE_PX = 32

function hashPixel(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453
  return n - Math.floor(n)
}

function drawGround(ctx: CanvasRenderingContext2D, w: number, h: number, key: SpriteKey) {
  const palette: Record<string, [string, string, number]> = {
    'ground-1': ['#3f6a47', '#355c3c', 1],
    'ground-2': ['#a9936d', '#98815c', 2],
    'ground-3': ['#7a8291', '#6b7382', 3],
  }
  const [base, alt, seed] = palette[key] ?? ['#4a6b4e', '#3c5a40', 1]
  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)

  ctx.fillStyle = alt
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      if (hashPixel(x, y, seed) > 0.72) {
        ctx.fillRect(x, y, 2, 2)
      }
    }
  }
}

function drawBuilding(ctx: CanvasRenderingContext2D, w: number, h: number, key: SpriteKey) {
  const roofColors: Record<string, string> = {
    'building-facility-a': '#b54949',
    'building-facility-b': '#4973b5',
    'building-facility-c': '#4a9e6d',
    'building-facility-d': '#9b64b5',
  }
  const roof = roofColors[key] ?? '#b54949'

  // Roof
  ctx.fillStyle = roof
  ctx.fillRect(4, 6, w - 8, Math.floor(h * 0.34))
  ctx.fillStyle = '#252932'
  ctx.fillRect(2, Math.floor(h * 0.36), w - 4, 4)

  // Walls
  ctx.fillStyle = '#d6d2c4'
  ctx.fillRect(6, Math.floor(h * 0.38), w - 12, Math.floor(h * 0.62))
  ctx.fillStyle = '#9e998b'
  ctx.fillRect(6, h - 8, w - 12, 8)

  // Door
  const doorW = Math.floor(w * 0.2)
  const doorH = Math.floor(h * 0.25)
  ctx.fillStyle = '#3b2b22'
  ctx.fillRect(Math.floor((w - doorW) / 2), h - doorH, doorW, doorH)

  // Windows
  ctx.fillStyle = '#ffe599'
  const winY = Math.floor(h * 0.52)
  const winW = Math.floor(w * 0.16)
  const winH = Math.floor(h * 0.14)
  ctx.fillRect(Math.floor(w * 0.16), winY, winW, winH)
  ctx.fillRect(Math.floor(w * 0.68), winY, winW, winH)
}

function drawTree(ctx: CanvasRenderingContext2D, w: number, h: number, key: SpriteKey) {
  // Trunk
  ctx.fillStyle = '#5c3c24'
  ctx.fillRect(Math.floor(w * 0.38), Math.floor(h * 0.56), Math.floor(w * 0.24), Math.floor(h * 0.44))

  if (key === 'tree-pine') {
    ctx.fillStyle = '#1f5438'
    ctx.beginPath()
    ctx.moveTo(w / 2, 4)
    ctx.lineTo(w - 2, Math.floor(h * 0.68))
    ctx.lineTo(2, Math.floor(h * 0.68))
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = '#2c704b'
    ctx.beginPath()
    ctx.moveTo(w / 2, 2)
    ctx.lineTo(w - 5, Math.floor(h * 0.44))
    ctx.lineTo(5, Math.floor(h * 0.44))
    ctx.closePath()
    ctx.fill()
  } else {
    ctx.fillStyle = '#2c6e3b'
    ctx.beginPath()
    ctx.arc(w / 2, Math.floor(h * 0.36), Math.floor(w * 0.44), 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#3d8c4d'
    ctx.beginPath()
    ctx.arc(w / 2 - 2, Math.floor(h * 0.3), Math.floor(w * 0.3), 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawPlayerSheet(ctx: CanvasRenderingContext2D) {
  // 3 cols x 4 rows (down=0, left=1, right=2, up=3), each frame 32x32
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      const ox = col * TILE_PX
      const oy = row * TILE_PX

      // Head
      ctx.fillStyle = '#f2c9a0'
      ctx.fillRect(ox + 10, oy + 4, 12, 10)
      // Cap
      ctx.fillStyle = '#d93b3b'
      ctx.fillRect(ox + 9, oy + 2, 14, 5)

      // Direction indicator (eyes/visor)
      ctx.fillStyle = '#1d1d1d'
      if (row === 0) {
        ctx.fillRect(ox + 12, oy + 9, 2, 2)
        ctx.fillRect(ox + 18, oy + 9, 2, 2)
      } else if (row === 1) {
        ctx.fillRect(ox + 10, oy + 9, 2, 2)
      } else if (row === 2) {
        ctx.fillRect(ox + 20, oy + 9, 2, 2)
      } else {
        ctx.fillStyle = '#b52b2b'
        ctx.fillRect(ox + 10, oy + 6, 12, 5)
      }

      // Torso
      ctx.fillStyle = '#2d5da1'
      ctx.fillRect(ox + 10, oy + 14, 12, 10)

      // Legs with walk cycle offsets for cols 1 and 2
      ctx.fillStyle = '#262b36'
      const leftOffset = col === 1 ? -2 : col === 2 ? 2 : 0
      const rightOffset = -leftOffset
      ctx.fillRect(ox + 11, oy + 24 + Math.max(0, leftOffset), 4, 6 - Math.abs(leftOffset) / 2)
      ctx.fillRect(ox + 17, oy + 24 + Math.max(0, rightOffset), 4, 6 - Math.abs(rightOffset) / 2)
    }
  }
}

export function createPlaceholder(key: SpriteKey, meta: SpriteMeta): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  const cols = meta.frames?.cols ?? 1
  const rows = meta.frames?.rows ?? 1
  canvas.width = meta.widthTiles * TILE_PX * cols
  canvas.height = meta.heightTiles * TILE_PX * rows

  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (key.startsWith('ground-')) {
      drawGround(ctx, canvas.width, canvas.height, key)
    } else if (key.startsWith('building-')) {
      drawBuilding(ctx, canvas.width, canvas.height, key)
    } else if (key.startsWith('tree-')) {
      drawTree(ctx, canvas.width, canvas.height, key)
    } else if (key === 'player') {
      drawPlayerSheet(ctx)
    }
  }

  return new THREE.CanvasTexture(canvas)
}
