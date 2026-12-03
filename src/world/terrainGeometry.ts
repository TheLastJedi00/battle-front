import * as THREE from 'three'
import {
  getEffectiveTileHeight,
  TERRAIN_ID_TO_KIND,
  TERRAIN_KIND_ID,
} from '../logic/terrainRelief'
import type { MapAtlasInfo } from '../logic/types'
import { SIDE_WALL_SLOT_COUNT, SIDE_WALL_SLOTS } from './terrainTextures'

type MeshBuilder = {
  positions: number[]
  normals: number[]
  uvs: number[]
  indices: number[]
}

function createBuilder(): MeshBuilder {
  return { positions: [], normals: [], uvs: [], indices: [] }
}

function pushQuad(
  b: MeshBuilder,
  p0: [number, number, number],
  p1: [number, number, number],
  p2: [number, number, number],
  p3: [number, number, number],
  n: [number, number, number],
  uv0: [number, number],
  uv1: [number, number],
  uv2: [number, number],
  uv3: [number, number],
): void {
  const base = b.positions.length / 3
  b.positions.push(...p0, ...p1, ...p2, ...p3)
  b.normals.push(...n, ...n, ...n, ...n)
  b.uvs.push(...uv0, ...uv1, ...uv2, ...uv3)
  b.indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
}

function finishGeometry(b: MeshBuilder): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry()
  geom.setAttribute('position', new THREE.Float32BufferAttribute(b.positions, 3))
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(b.normals, 3))
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(b.uvs, 2))
  geom.setIndex(b.indices)
  geom.computeBoundingSphere()
  return geom
}

export type TerrainReliefMeshes = {
  landGeometry: THREE.BufferGeometry
  waterGeometry: THREE.BufferGeometry
  wallsGeometry: THREE.BufferGeometry
}

export function buildTerrainReliefGeometries(
  ground: number[],
  width: number,
  height: number,
  atlas: MapAtlasInfo,
  terrainKinds: number[],
  terrainHeights: number[],
  terrainRelief = 1.0,
  buildingRelief = 0.35,
): TerrainReliefMeshes {
  const land = createBuilder()
  const water = createBuilder()
  const walls = createBuilder()

  const stride = atlas.tilePx + atlas.paddingPx * 2
  const atlasW = atlas.cols * stride
  const atlasH = atlas.rows * stride
  const waterFloor = -0.55 * terrainRelief

  const hAt = (tx: number, ty: number): number => {
    if (tx < 0 || tx >= width || ty < 0 || ty >= height) {
      return waterFloor
    }
    return getEffectiveTileHeight(
      terrainHeights,
      terrainKinds,
      width,
      tx,
      ty,
      terrainRelief,
      buildingRelief,
    )
  }

  const slotUv = (slot: number) => {
    const cx = slot % atlas.cols
    const cy = Math.floor(slot / atlas.cols)
    return {
      u0: (cx * stride + atlas.paddingPx) / atlasW,
      u1: (cx * stride + atlas.paddingPx + atlas.tilePx) / atlasW,
      vTop: 1 - (cy * stride + atlas.paddingPx) / atlasH,
      vBot: 1 - (cy * stride + atlas.paddingPx + atlas.tilePx) / atlasH,
    }
  }

  const wallUv = (wallSlot: number, wallHeight: number) => {
    const eps = 0.002
    const u0 = wallSlot / SIDE_WALL_SLOT_COUNT + eps
    const u1 = (wallSlot + 1) / SIDE_WALL_SLOT_COUNT - eps
    const vRepeat = Math.max(0.25, wallHeight / 0.65)
    return { u0, u1, vTop: vRepeat, vBot: 0 }
  }

  const pushSideWall = (
    dir: 'north' | 'south' | 'west' | 'east',
    x: number,
    z: number,
    yLow: number,
    yHigh: number,
    wallSlot: number,
  ) => {
    const { u0, u1, vTop, vBot } = wallUv(wallSlot, yHigh - yLow)
    if (dir === 'south') {
      // Faces +Z at z + 1
      pushQuad(
        walls,
        [x, yHigh, z + 1],
        [x, yLow, z + 1],
        [x + 1, yLow, z + 1],
        [x + 1, yHigh, z + 1],
        [0, 0, 1],
        [u0, vTop],
        [u0, vBot],
        [u1, vBot],
        [u1, vTop],
      )
    } else if (dir === 'north') {
      // Faces -Z at z
      pushQuad(
        walls,
        [x + 1, yHigh, z],
        [x + 1, yLow, z],
        [x, yLow, z],
        [x, yHigh, z],
        [0, 0, -1],
        [u0, vTop],
        [u0, vBot],
        [u1, vBot],
        [u1, vTop],
      )
    } else if (dir === 'east') {
      // Faces +X at x + 1
      pushQuad(
        walls,
        [x + 1, yHigh, z + 1],
        [x + 1, yLow, z + 1],
        [x + 1, yLow, z],
        [x + 1, yHigh, z],
        [1, 0, 0],
        [u0, vTop],
        [u0, vBot],
        [u1, vBot],
        [u1, vTop],
      )
    } else {
      // Faces -X at x
      pushQuad(
        walls,
        [x, yHigh, z],
        [x, yLow, z],
        [x, yLow, z + 1],
        [x, yHigh, z + 1],
        [-1, 0, 0],
        [u0, vTop],
        [u0, vBot],
        [u1, vBot],
        [u1, vTop],
      )
    }
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x
      const slot = ground[idx]
      if (!slot || slot <= 0) continue

      const kindId = terrainKinds[idx] ?? TERRAIN_KIND_ID.grass
      const kind = TERRAIN_ID_TO_KIND[kindId] ?? 'grass'
      const yH = hAt(x, y)
      const uv = slotUv(slot)

      if (kind === 'water') {
        pushQuad(
          water,
          [x, yH, y],
          [x, yH, y + 1],
          [x + 1, yH, y + 1],
          [x + 1, yH, y],
          [0, 1, 0],
          [uv.u0, uv.vTop],
          [uv.u0, uv.vBot],
          [uv.u1, uv.vBot],
          [uv.u1, uv.vTop],
        )
        continue
      }

      if (kind === 'stairs' && terrainRelief > 0.05) {
        // Build 4 individual 3D stone steps across the tile
        const steps = 4
        const stepDepth = 1 / steps
        const stepRise = 0.045 * terrainRelief
        const baseStepY = yH - stepRise * 1.5
        const riserSlot = SIDE_WALL_SLOTS.stairs

        for (let s = 0; s < steps; s++) {
          // Steps ascend toward -Z (north, classic front-facing RPG stairs)
          const z0 = y + s * stepDepth
          const z1 = z0 + stepDepth
          const treadY = baseStepY + (steps - 1 - s) * stepRise
          const prevY = s === steps - 1 ? Math.min(treadY - stepRise, hAt(x, y + 1)) : treadY - stepRise

          const v0 = uv.vTop + (uv.vBot - uv.vTop) * (s / steps)
          const v1 = uv.vTop + (uv.vBot - uv.vTop) * ((s + 1) / steps)

          pushQuad(
            land,
            [x, treadY, z0],
            [x, treadY, z1],
            [x + 1, treadY, z1],
            [x + 1, treadY, z0],
            [0, 1, 0],
            [uv.u0, v0],
            [uv.u0, v1],
            [uv.u1, v1],
            [uv.u1, v0],
          )

          if (treadY - prevY > 0.002) {
            const ruv = wallUv(riserSlot, treadY - prevY)
            pushQuad(
              walls,
              [x, treadY, z1],
              [x, prevY, z1],
              [x + 1, prevY, z1],
              [x + 1, treadY, z1],
              [0, 0, 1],
              [ruv.u0, ruv.vTop],
              [ruv.u0, ruv.vBot],
              [ruv.u1, ruv.vBot],
              [ruv.u1, ruv.vTop],
            )
          }
        }
      } else {
        // Regular elevated top face
        pushQuad(
          land,
          [x, yH, y],
          [x, yH, y + 1],
          [x + 1, yH, y + 1],
          [x + 1, yH, y],
          [0, 1, 0],
          [uv.u0, uv.vTop],
          [uv.u0, uv.vBot],
          [uv.u1, uv.vBot],
          [uv.u1, uv.vTop],
        )
      }

      // Generate vertical 3D side skirts wherever a cardinal neighbor is lower
      const wallSlot = SIDE_WALL_SLOTS[kind]
      const nNorth = hAt(x, y - 1)
      const nSouth = hAt(x, y + 1)
      const nWest = hAt(x - 1, y)
      const nEast = hAt(x + 1, y)

      if (yH - nSouth > 0.005) pushSideWall('south', x, y, nSouth, yH, wallSlot)
      if (yH - nNorth > 0.005) pushSideWall('north', x, y, nNorth, yH, wallSlot)
      if (yH - nWest > 0.005) pushSideWall('west', x, y, nWest, yH, wallSlot)
      if (yH - nEast > 0.005) pushSideWall('east', x, y, nEast, yH, wallSlot)
    }
  }

  return {
    landGeometry: finishGeometry(land),
    waterGeometry: finishGeometry(water),
    wallsGeometry: finishGeometry(walls),
  }
}
