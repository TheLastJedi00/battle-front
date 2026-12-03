import * as THREE from 'three'
import type { BuildingPalette } from '../../logic/types'
import {
  getBuildingSurfaceTextures,
  normalScaleVec,
  type BuildingSurfacePattern,
} from '../buildings/buildingMaterials'
import type { WindUniforms } from './types'

export const sharedWindUniforms: WindUniforms = {
  uTime: { value: 0 },
  uWindStrength: { value: 1.0 },
}

const PROP_PALETTES: Record<string, BuildingPalette> = {
  palmBark: {
    roof: '#8f5d38',
    roofLight: '#b87d50',
    roofDark: '#5e391f',
    wall: '#8f5d38',
    wallShade: '#694124',
    trim: '#b87d50',
    accent: '#4a2b14',
    dark: '#3b2110',
  },
  palmFrond: {
    roof: '#52b358',
    roofLight: '#85db72',
    roofDark: '#2f7a3d',
    wall: '#52b358',
    wallShade: '#348743',
    trim: '#85db72',
    accent: '#a4eb7c',
    dark: '#1d4d27',
  },
  hoennLeaf: {
    roof: '#469e54',
    roofLight: '#7bd16b',
    roofDark: '#2a6b38',
    wall: '#469e54',
    wallShade: '#2e753d',
    trim: '#7bd16b',
    accent: '#9be876',
    dark: '#194524',
  },
  hedgeLeaf: {
    roof: '#54ad5c',
    roofLight: '#86d975',
    roofDark: '#31733c',
    wall: '#54ad5c',
    wallShade: '#378243',
    trim: '#86d975',
    accent: '#a3eb84',
    dark: '#1f4f28',
  },
  coastalRock: {
    roof: '#85705e',
    roofLight: '#a8927e',
    roofDark: '#57473a',
    wall: '#85705e',
    wallShade: '#615042',
    trim: '#a8927e',
    accent: '#baa591',
    dark: '#332820',
  },
  desertMound: {
    roof: '#9c6c56',
    roofLight: '#d9ba98',
    roofDark: '#694435',
    wall: '#9c6c56',
    wallShade: '#754d3c',
    trim: '#d9ba98',
    accent: '#e8cfa9',
    dark: '#3d251b',
  },
  archStone: {
    roof: '#b6c5db',
    roofLight: '#dce6f5',
    roofDark: '#7b8da8',
    wall: '#c2d0e3',
    wallShade: '#8c9eb8',
    trim: '#dce6f5',
    accent: '#489ce8',
    dark: '#3d4c66',
  },
  darkWood: {
    roof: '#6e4a35',
    roofLight: '#91644a',
    roofDark: '#472e20',
    wall: '#6e4a35',
    wallShade: '#523626',
    trim: '#91644a',
    accent: '#b08062',
    dark: '#2b1b12',
  },
}

export function getPropSurfaceTextures(
  paletteKey: keyof typeof PROP_PALETTES,
  pattern: BuildingSurfacePattern,
  repeatX = 1,
  repeatY = 1,
) {
  return getBuildingSurfaceTextures(pattern, PROP_PALETTES[paletteKey], true, repeatX, repeatY)
}

/**
 * Attaches lightweight GPU vertex wind sway to a MeshStandardMaterial while preserving
 * Three.js InstancedMesh transforms, directional lighting, and shadows.
 */
export function attachWindSway(
  material: THREE.MeshStandardMaterial,
  windUniforms: WindUniforms,
  opts: { mode: 'foliage' | 'flag'; amplitude: number; speed?: number; flagWidth?: number },
): void {
  const speed = opts.speed ?? (opts.mode === 'flag' ? 4.4 : 2.1)
  const flagWidth = opts.flagWidth ?? 0.95

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniforms.uTime
    shader.uniforms.uWindStrength = windUniforms.uWindStrength

    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>
      uniform float uWindTime;
      uniform float uWindStrength;`,
    )

    if (opts.mode === 'flag') {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float worldPhase = 0.0;
        #ifdef USE_INSTANCING
          worldPhase = instanceMatrix[3][0] * 0.67 + instanceMatrix[3][2] * 0.53;
        #endif
        float pin = clamp(transformed.x / ${flagWidth.toFixed(3)}, 0.0, 1.0);
        float wave = sin(uWindTime * ${speed.toFixed(2)} - transformed.x * 5.8 + worldPhase);
        float flutter = cos(uWindTime * ${(speed * 0.72).toFixed(2)} - transformed.x * 3.9 + worldPhase);
        transformed.z += wave * ${opts.amplitude.toFixed(4)} * uWindStrength * pin;
        transformed.y += flutter * ${(opts.amplitude * 0.28).toFixed(4)} * uWindStrength * pin;`,
      )
    } else {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float worldPhase = 0.0;
        #ifdef USE_INSTANCING
          worldPhase = instanceMatrix[3][0] * 0.57 + instanceMatrix[3][2] * 0.41;
        #endif
        float heightWeight = clamp(transformed.y * 0.45, 0.0, 1.0);
        float swayX = sin(uWindTime * ${speed.toFixed(2)} + worldPhase) * ${opts.amplitude.toFixed(4)} * uWindStrength * heightWeight;
        float swayZ = cos(uWindTime * ${(speed * 0.85).toFixed(2)} + worldPhase * 1.3) * ${(opts.amplitude * 0.6).toFixed(4)} * uWindStrength * heightWeight;
        transformed.x += swayX;
        transformed.z += swayZ;`,
      )
    }
  }
  material.customProgramCacheKey = () => `wind-${opts.mode}-${opts.amplitude}-${speed}`
  material.needsUpdate = true
}

let cachedFlagTex: THREE.CanvasTexture | null = null

/**
 * Crisp 32x22 pixel-art texture faithful to Pokemon Emerald's golden-yellow Battle Frontier
 * flag with the blue-and-white triple-ring emblem and gold hem border.
 */
export function getFrontierFlagTexture(): THREE.CanvasTexture {
  if (cachedFlagTex) return cachedFlagTex

  const w = 32
  const h = 22
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!

  // Vibrant Frontier yellow cloth
  ctx.fillStyle = '#f8d238'
  ctx.fillRect(0, 0, w, h)

  // Warm gold hem border (top, bottom, right)
  ctx.fillStyle = '#c4931d'
  ctx.fillRect(0, 0, w, 2)
  ctx.fillRect(0, h - 2, w, 2)
  ctx.fillRect(w - 2, 0, 2, h)
  // Pole sleeve left edge
  ctx.fillStyle = '#8c6918'
  ctx.fillRect(0, 0, 2, h)

  // Subtle diagonal cloth highlight
  ctx.fillStyle = '#ffe975'
  ctx.fillRect(3, 3, 25, 2)

  // Iconic White & Sky-Blue Triple-Ring Battle Frontier Emblem centered on the cloth
  const drawRing = (cx: number, cy: number, rOut: number, rIn: number) => {
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(cx, cy, rOut, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#4c94e0'
    ctx.beginPath()
    ctx.arc(cx, cy, rIn, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(cx, cy, Math.max(1, rIn - 2), 0, Math.PI * 2)
    ctx.fill()
  }

  drawRing(16, 7, 4.5, 3.0)
  drawRing(12, 13.5, 4.5, 3.0)
  drawRing(20, 13.5, 4.5, 3.0)

  // White core center triangle/circle
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(16, 11.5, 2.8, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#4c94e0'
  ctx.fillRect(15, 10, 2, 2)

  const tex = new THREE.CanvasTexture(canvas)
  tex.magFilter = THREE.NearestFilter
  tex.minFilter = THREE.NearestFilter
  tex.generateMipmaps = false
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true

  cachedFlagTex = tex
  return tex
}

export function createPropWindMaterial(
  paletteKey: keyof typeof PROP_PALETTES,
  pattern: BuildingSurfacePattern,
  windUniforms: WindUniforms,
  normalStrength: number,
  opts: { amplitude: number; roughness?: number; repeatX?: number; repeatY?: number },
): THREE.MeshStandardMaterial {
  const tex = getPropSurfaceTextures(paletteKey, pattern, opts.repeatX ?? 1, opts.repeatY ?? 1)
  const mat = new THREE.MeshStandardMaterial({
    map: tex.map,
    normalMap: tex.normalMap,
    normalScale: normalScaleVec(normalStrength),
    roughness: opts.roughness ?? 0.82,
  })
  attachWindSway(mat, windUniforms, { mode: 'foliage', amplitude: opts.amplitude })
  return mat
}

export function propHash(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return n - Math.floor(n)
}
