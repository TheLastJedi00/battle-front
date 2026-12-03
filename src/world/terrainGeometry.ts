import * as THREE from 'three'
import {
  getEffectiveTileHeight,
  TERRAIN_ID_TO_KIND,
  TERRAIN_KIND_ID,
  WATER_LEVEL,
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

function computeQuadNormal(
  p0: [number, number, number],
  p1: [number, number, number],
  p2: [number, number, number],
): [number, number, number] {
  const ax = p1[0] - p0[0]
  const ay = p1[1] - p0[1]
  const az = p1[2] - p0[2]
  const bx = p2[0] - p0[0]
  const by = p2[1] - p0[1]
  const bz = p2[2] - p0[2]
  const nx = ay * bz - az * by
  const ny = az * bx - ax * bz
  const nz = ax * by - ay * bx
  const len = Math.hypot(nx, ny, nz) || 1
  return [nx / len, ny / len, nz / len]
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
  buildingRelief = 0.0,
): TerrainReliefMeshes {
  const land = createBuilder()
  const water = createBuilder()
  const walls = createBuilder()

  const stride = atlas.tilePx + atlas.paddingPx * 2
  const atlasW = atlas.cols * stride
  const atlasH = atlas.rows * stride
  const waterFloor = WATER_LEVEL * terrainRelief

  const kindAt = (tx: number, ty: number): number => {
    if (tx < 0 || tx >= width || ty < 0 || ty >= height) return TERRAIN_KIND_ID.water
    return terrainKinds[ty * width + tx] ?? TERRAIN_KIND_ID.grass
  }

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

  const isPlateauKind = (k: number) =>
    k === TERRAIN_KIND_ID.grass ||
    k === TERRAIN_KIND_ID.soil ||
    k === TERRAIN_KIND_ID.plaza ||
    k === TERRAIN_KIND_ID.building

  /**
   * Computes a smooth shared corner height at grid vertex (vx, vz) for sloped cliff (barranco) quads:
   * - If the corner touches a flat plateau tile, snaps cleanly to that plateau height (zero seam/lip!)
   * - Else if it touches water, snaps cleanly to WATER_LEVEL (plunges straight into the ocean!)
   * - Otherwise averages incident cliff/stair tile heights for a continuous descending slope.
   */
  const cliffCornerY = (vx: number, vz: number): number => {
    let plateauSum = 0
    let plateauCnt = 0
    let touchesWater = false
    let allSum = 0
    let allCnt = 0

    for (let dy = -1; dy <= 0; dy++) {
      for (let dx = -1; dx <= 0; dx++) {
        const tx = vx + dx
        const ty = vz + dy
        const k = kindAt(tx, ty)
        const h = hAt(tx, ty)
        if (isPlateauKind(k)) {
          plateauSum += h
          plateauCnt++
        } else if (k === TERRAIN_KIND_ID.water) {
          touchesWater = true
        }
        allSum += h
        allCnt++
      }
    }

    if (plateauCnt > 0) return plateauSum / plateauCnt
    if (touchesWater) return waterFloor
    return allCnt > 0 ? allSum / allCnt : waterFloor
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

      if (kind === 'cliff') {
        // Render barranco as a continuous 3D descending slope connecting upper plateau -> ocean/lower plateau!
        const yNW = cliffCornerY(x, y)
        const ySW = cliffCornerY(x, y + 1)
        const ySE = cliffCornerY(x + 1, y + 1)
        const yNE = cliffCornerY(x + 1, y)

        const p0: [number, number, number] = [x, yNW, y]
        const p1: [number, number, number] = [x, ySW, y + 1]
        const p2: [number, number, number] = [x + 1, ySE, y + 1]
        const p3: [number, number, number] = [x + 1, yNE, y]
        const n = computeQuadNormal(p0, p1, p2)

        pushQuad(
          land,
          p0,
          p1,
          p2,
          p3,
          n,
          [uv.u0, uv.vTop],
          [uv.u0, uv.vBot],
          [uv.u1, uv.vBot],
          [uv.u1, uv.vTop],
        )
        continue
      }

      if (kind === 'stairs' && terrainRelief > 0.05) {
        // Compute exact top (north) and bottom (south) edge heights so multi-tile staircases align seamlessly
        const kNorth = kindAt(x, y - 1)
        const kSouth = kindAt(x, y + 1)
        const hNorth = hAt(x, y - 1)
        const hSouth = hAt(x, y + 1)
        const northEdgeY = isPlateauKind(kNorth) ? hNorth : (yH + hNorth) * 0.5
        const southEdgeY = isPlateauKind(kSouth) ? hSouth : (yH + hSouth) * 0.5

        const steps = 4
        const stepDepth = 1 / steps
        const riserSlot = SIDE_WALL_SLOTS.stairs

        for (let s = 0; s < steps; s++) {
          const z0 = y + s * stepDepth
          const z1 = z0 + stepDepth
          const tTop = 1 - s / steps
          const tBot = 1 - (s + 1) / steps
          const treadY = southEdgeY + (northEdgeY - southEdgeY) * tTop
          const nextY = southEdgeY + (northEdgeY - southEdgeY) * tBot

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

          if (treadY - nextY > 0.002) {
            // Risers are only a few cm tall: map the whole riser profile (light nosing on top,
            // dark shadowed face below) onto each one so every step edge reads in the 3/4 view.
            const ruv = { ...wallUv(riserSlot, 0.65), vTop: 1, vBot: 0 }
            pushQuad(
              walls,
              [x, treadY, z1],
              [x, nextY, z1],
              [x + 1, nextY, z1],
              [x + 1, treadY, z1],
              [0, 0, 1],
              [ruv.u0, ruv.vTop],
              [ruv.u0, ruv.vBot],
              [ruv.u1, ruv.vBot],
              [ruv.u1, ruv.vTop],
            )
          }
        }
        continue
      }

      // Flat plateau tile (grass, soil, plaza, building)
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

      // Only emit vertical skirts against LOWER non-cliff neighbors (cliffs already connect cleanly via shared corners!)
      const wallSlot = SIDE_WALL_SLOTS[kind]
      const checkWall = (dir: 'north' | 'south' | 'west' | 'east', nx: number, ny: number) => {
        const nk = kindAt(nx, ny)
        if (nk === TERRAIN_KIND_ID.cliff) return
        const nh = hAt(nx, ny)
        if (yH - nh > 0.005) {
          pushSideWall(dir, x, y, nh, yH, wallSlot)
        }
      }

      checkWall('south', x, y + 1)
      checkWall('north', x, y - 1)
      checkWall('west', x - 1, y)
      checkWall('east', x + 1, y)
    }
  }

  return {
    landGeometry: finishGeometry(land),
    waterGeometry: finishGeometry(water),
    wallsGeometry: finishGeometry(walls),
  }
}
