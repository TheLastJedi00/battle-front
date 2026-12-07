import * as THREE from 'three'
import type { MapAtlasInfo } from '../logic/types'

export type SlotUv = { u0: number; u1: number; vTop: number; vBot: number }

/** UV rectangle of an atlas slot (inside its padding), V flipped for three.js. */
export function slotUv(slot: number, atlas: MapAtlasInfo): SlotUv {
  const stride = atlas.tilePx + atlas.paddingPx * 2
  const atlasW = atlas.cols * stride
  const atlasH = atlas.rows * stride
  const cx = slot % atlas.cols
  const cy = Math.floor(slot / atlas.cols)
  return {
    u0: (cx * stride + atlas.paddingPx) / atlasW,
    u1: (cx * stride + atlas.paddingPx + atlas.tilePx) / atlasW,
    vTop: 1 - (cy * stride + atlas.paddingPx) / atlasH,
    vBot: 1 - (cy * stride + atlas.paddingPx + atlas.tilePx) / atlasH,
  }
}

export function buildAtlasLayerGeometry(
  layer: number[],
  width: number,
  height: number,
  atlas: MapAtlasInfo,
  yOffset = 0,
  heightAt?: (x: number, y: number) => number,
): THREE.BufferGeometry {
  let tileCount = 0
  for (let i = 0; i < layer.length; i++) {
    if (layer[i] > 0) tileCount++
  }

  const positions = new Float32Array(tileCount * 4 * 3)
  const normals = new Float32Array(tileCount * 4 * 3)
  const uvs = new Float32Array(tileCount * 4 * 2)
  const indices = new Uint32Array(tileCount * 6)

  let quad = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const slot = layer[y * width + x]
      if (!slot || slot <= 0) continue

      const { u0, u1, vTop, vBot } = slotUv(slot, atlas)

      const vBase = quad * 4
      const pBase = vBase * 3
      const uvBase = vBase * 2
      const iBase = quad * 6

      const yHeight = (heightAt ? heightAt(x, y) : 0) + yOffset

      // v0: NW (x, yHeight, y)
      positions[pBase] = x
      positions[pBase + 1] = yHeight
      positions[pBase + 2] = y
      // v1: SW (x, yHeight, y + 1)
      positions[pBase + 3] = x
      positions[pBase + 4] = yHeight
      positions[pBase + 5] = y + 1
      // v2: SE (x + 1, yHeight, y + 1)
      positions[pBase + 6] = x + 1
      positions[pBase + 7] = yHeight
      positions[pBase + 8] = y + 1
      // v3: NE (x + 1, yHeight, y)
      positions[pBase + 9] = x + 1
      positions[pBase + 10] = yHeight
      positions[pBase + 11] = y

      for (let k = 0; k < 4; k++) {
        normals[pBase + k * 3] = 0
        normals[pBase + k * 3 + 1] = 1
        normals[pBase + k * 3 + 2] = 0
      }

      uvs[uvBase] = u0
      uvs[uvBase + 1] = vTop
      uvs[uvBase + 2] = u0
      uvs[uvBase + 3] = vBot
      uvs[uvBase + 4] = u1
      uvs[uvBase + 5] = vBot
      uvs[uvBase + 6] = u1
      uvs[uvBase + 7] = vTop

      indices[iBase] = vBase
      indices[iBase + 1] = vBase + 1
      indices[iBase + 2] = vBase + 2
      indices[iBase + 3] = vBase
      indices[iBase + 4] = vBase + 2
      indices[iBase + 5] = vBase + 3

      quad++
    }
  }

  const geom = new THREE.BufferGeometry()
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geom.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  geom.setIndex(new THREE.BufferAttribute(indices, 1))
  geom.computeBoundingSphere()
  return geom
}
