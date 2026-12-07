import * as THREE from 'three'
import type { InteriorStructure, MapAtlasInfo, TilePos } from '../../logic/types'
import { slotUv } from '../atlasGeometry'

/**
 * Flat ground layer for an interior with a classified structure: cells that are
 * rendered in 3D (wall/counter/furniture) get the dominant floor slot underneath,
 * and void cells are not drawn at all.
 */
export function buildInteriorFloorLayer(ground: number[], structure: InteriorStructure): number[] {
  return ground.map((slot, i) => {
    const kind = structure.cellKinds[i]
    if (kind === 'void') return 0
    if (kind === 'floor') return slot
    return structure.floorFillSlot
  })
}

/** Overhead art stays flat only on floor cells; the rest is drawn on 3D faces. */
export function buildInteriorOverheadLayer(
  overhead: number[],
  structure: InteriorStructure,
): number[] {
  return overhead.map((slot, i) => (structure.cellKinds[i] === 'floor' ? slot : 0))
}

export type WallFacade = {
  x: number
  /** World z of the facade plane (southern edge of the run). */
  baseZ: number
  /** Map rows of the run, from the base (south) to the top (north). */
  rows: number[]
}

/**
 * Every vertical run of wall cells becomes one facade standing on the southern
 * edge of the run, unless that edge faces another wall or void.
 */
export function findWallFacades(
  structure: InteriorStructure,
  width: number,
  height: number,
): WallFacade[] {
  const facades: WallFacade[] = []
  const kindAt = (x: number, y: number) => structure.cellKinds[y * width + x]
  for (let x = 0; x < width; x++) {
    let y = 0
    while (y < height) {
      if (kindAt(x, y) !== 'wall') {
        y++
        continue
      }
      let end = y
      while (end + 1 < height && kindAt(x, end + 1) === 'wall') end++
      const south = end + 1 < height ? kindAt(x, end + 1) : null
      if (south !== 'void') {
        const rows: number[] = []
        for (let r = end; r >= y; r--) rows.push(r)
        facades.push({ x, baseZ: end + 1, rows })
      }
      y = end + 1
    }
  }
  return facades
}

type QuadSink = {
  positions: number[]
  normals: number[]
  uvs: number[]
  indices: number[]
}

function newSink(): QuadSink {
  return { positions: [], normals: [], uvs: [], indices: [] }
}

function toGeometry(sink: QuadSink): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry()
  geom.setAttribute('position', new THREE.Float32BufferAttribute(sink.positions, 3))
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(sink.normals, 3))
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(sink.uvs, 2))
  geom.setIndex(sink.indices)
  geom.computeBoundingSphere()
  return geom
}

/**
 * Pushes a quad given 4 corners in CCW order seen from the normal side:
 * bottom-left, bottom-right, top-right, top-left.
 */
function pushQuad(
  sink: QuadSink,
  corners: [number, number, number][],
  normal: [number, number, number],
  uv: { u0: number; u1: number; vTop: number; vBot: number },
) {
  const base = sink.positions.length / 3
  for (const c of corners) sink.positions.push(...c)
  for (let k = 0; k < 4; k++) sink.normals.push(...normal)
  sink.uvs.push(uv.u0, uv.vBot, uv.u1, uv.vBot, uv.u1, uv.vTop, uv.u0, uv.vTop)
  sink.indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
}

/** Vertical facade quads (one per wall tile) textured with the original atlas slots. */
export function buildWallFacadeGeometry(
  layer: number[],
  width: number,
  facades: WallFacade[],
  atlas: MapAtlasInfo,
  zOffset = 0,
): THREE.BufferGeometry {
  const sink = newSink()
  for (const f of facades) {
    const z = f.baseZ + zOffset
    f.rows.forEach((row, level) => {
      const slot = layer[row * width + f.x]
      if (!slot || slot <= 0) return
      pushQuad(
        sink,
        [
          [f.x, level, z],
          [f.x + 1, level, z],
          [f.x + 1, level + 1, z],
          [f.x, level + 1, z],
        ],
        [0, 0, 1],
        slotUv(slot, atlas),
      )
    })
  }
  return toGeometry(sink)
}

/** Thin horizontal cap on top of each facade so the wall reads as a solid block. */
export function buildWallCapGeometry(facades: WallFacade[], depth = 0.3): THREE.BufferGeometry {
  const sink = newSink()
  const flat = { u0: 0, u1: 1, vTop: 1, vBot: 0 }
  for (const f of facades) {
    const h = f.rows.length
    pushQuad(
      sink,
      [
        [f.x, h, f.baseZ],
        [f.x + 1, h, f.baseZ],
        [f.x + 1, h, f.baseZ - depth],
        [f.x, h, f.baseZ - depth],
      ],
      [0, 1, 0],
      flat,
    )
  }
  return toGeometry(sink)
}

export type BlockSegment = { cells: TilePos[]; height: number }

/**
 * Extruded blocks (counters, furniture). Material group 0 holds the textured top
 * and south faces (original atlas slot of each cell); group 1 holds the untextured
 * west/east/north sides. With `offset > 0` the call builds an overlay (overhead art):
 * only textured faces, pushed outwards by `offset`, and empty slots are skipped.
 */
export function buildBlockGeometry(
  layer: number[],
  width: number,
  segments: BlockSegment[],
  atlas: MapAtlasInfo,
  offset = 0,
): THREE.BufferGeometry {
  const textured = newSink()
  const sides = newSink()
  const isOverlay = offset > 0
  const flat = { u0: 0, u1: 1, vTop: 1, vBot: 0 }

  for (const seg of segments) {
    const members = new Set(seg.cells.map((c) => `${c.x},${c.y}`))
    const has = (x: number, y: number) => members.has(`${x},${y}`)
    const h = seg.height + offset
    const tops: { x: number; y: number; slot: number }[] = []
    const fronts: { x: number; y: number; slot: number }[] = []
    for (const c of seg.cells) {
      const slot = layer[c.y * width + c.x]
      const hasArt = Boolean(slot && slot > 0)
      if (hasArt || !isOverlay) tops.push({ ...c, slot: hasArt ? slot : 0 })
      if (!has(c.x, c.y + 1) && (hasArt || !isOverlay))
        fronts.push({ ...c, slot: hasArt ? slot : 0 })
    }
    for (const t of tops) {
      pushQuad(
        textured,
        [
          [t.x, h, t.y + 1],
          [t.x + 1, h, t.y + 1],
          [t.x + 1, h, t.y],
          [t.x, h, t.y],
        ],
        [0, 1, 0],
        t.slot ? slotUv(t.slot, atlas) : flat,
      )
    }
    for (const f of fronts) {
      const z = f.y + 1 + offset
      pushQuad(
        textured,
        [
          [f.x, 0, z],
          [f.x + 1, 0, z],
          [f.x + 1, h, z],
          [f.x, h, z],
        ],
        [0, 0, 1],
        f.slot ? slotUv(f.slot, atlas) : flat,
      )
    }
    if (isOverlay) continue
    for (const c of seg.cells) {
      if (!has(c.x - 1, c.y)) {
        pushQuad(
          sides,
          [
            [c.x, 0, c.y],
            [c.x, 0, c.y + 1],
            [c.x, h, c.y + 1],
            [c.x, h, c.y],
          ],
          [-1, 0, 0],
          flat,
        )
      }
      if (!has(c.x + 1, c.y)) {
        pushQuad(
          sides,
          [
            [c.x + 1, 0, c.y + 1],
            [c.x + 1, 0, c.y],
            [c.x + 1, h, c.y],
            [c.x + 1, h, c.y + 1],
          ],
          [1, 0, 0],
          flat,
        )
      }
      if (!has(c.x, c.y - 1)) {
        pushQuad(
          sides,
          [
            [c.x + 1, 0, c.y],
            [c.x, 0, c.y],
            [c.x, h, c.y],
            [c.x + 1, h, c.y],
          ],
          [0, 0, -1],
          flat,
        )
      }
    }
  }

  // Merge both sinks into one geometry with two material groups
  const texturedVerts = textured.positions.length / 3
  const merged: QuadSink = {
    positions: [...textured.positions, ...sides.positions],
    normals: [...textured.normals, ...sides.normals],
    uvs: [...textured.uvs, ...sides.uvs],
    indices: [...textured.indices, ...sides.indices.map((i) => i + texturedVerts)],
  }
  const geom = toGeometry(merged)
  geom.addGroup(0, textured.indices.length, 0)
  geom.addGroup(textured.indices.length, sides.indices.length, 1)
  return geom
}

/**
 * Tallest a block may be when a floor cell lies right north of it: the 3/4 camera looks
 * from the south, so a tall block would hide a sprite standing behind it.
 */
export const MAX_OCCLUDING_HEIGHT = 1.2

/** Furniture segments with heights clamped so they never hide a sprite standing north of them. */
export function clampOccludingHeight(
  structure: InteriorStructure,
  width: number,
  height: number,
): BlockSegment[] {
  return structure.furniture.map((f) => {
    const occludes = f.cells.some(
      (c) =>
        c.y > 0 && c.y - 1 < height && structure.cellKinds[(c.y - 1) * width + c.x] === 'floor',
    )
    return {
      cells: f.cells,
      height: occludes ? Math.min(f.height, MAX_OCCLUDING_HEIGHT) : f.height,
    }
  })
}
