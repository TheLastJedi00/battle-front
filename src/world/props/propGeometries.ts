import * as THREE from 'three'

function hash3(x: number, y: number, z: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 19.19) * 43758.5453123
  return n - Math.floor(n)
}

/**
 * Low-poly faceted boulder: an icosahedron whose vertices are pushed in/out by a
 * deterministic hash of their *position* (so coincident vertices of adjacent faces move
 * together and the mesh stays closed), squashed vertically, resting on y = 0, with
 * per-face (flat) normals.
 */
export function createFacetedBoulderGeometry(
  radius: number,
  seed: number,
  squashY = 0.72,
  jitter = 0.22,
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, 1)
  const pos = geo.getAttribute('position')
  const v = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const k = 1 + (hash3(+v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4), seed) - 0.5) * 2 * jitter
    pos.setXYZ(i, v.x * k, v.y * k * squashY, v.z * k)
  }
  geo.computeBoundingBox()
  geo.translate(0, -geo.boundingBox!.min.y, 0)
  geo.computeVertexNormals() // non-indexed polyhedron → one normal per face (faceted)
  return geo
}

/**
 * Merges multiple BufferGeometries (converted to non-indexed) into a single BufferGeometry
 * preserving position, normal, and uv attributes for clean InstancedMesh rendering.
 */
export function mergePropGeometries(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const expanded = geometries.map((g) => {
    const nonIdx = g.index ? g.toNonIndexed() : g.clone()
    if (!nonIdx.getAttribute('normal')) nonIdx.computeVertexNormals()
    return nonIdx
  })

  let totalVerts = 0
  for (const g of expanded) {
    totalVerts += g.getAttribute('position').count
  }

  const positions = new Float32Array(totalVerts * 3)
  const normals = new Float32Array(totalVerts * 3)
  const uvs = new Float32Array(totalVerts * 2)

  let offset = 0
  for (const g of expanded) {
    const pos = g.getAttribute('position')
    const norm = g.getAttribute('normal')
    const uv = g.getAttribute('uv')
    const count = pos.count

    for (let i = 0; i < count; i++) {
      const vi = offset + i
      positions[vi * 3] = pos.getX(i)
      positions[vi * 3 + 1] = pos.getY(i)
      positions[vi * 3 + 2] = pos.getZ(i)

      normals[vi * 3] = norm.getX(i)
      normals[vi * 3 + 1] = norm.getY(i)
      normals[vi * 3 + 2] = norm.getZ(i)

      if (uv) {
        uvs[vi * 2] = uv.getX(i)
        uvs[vi * 2 + 1] = uv.getY(i)
      }
    }
    offset += count
    g.dispose()
  }

  const merged = new THREE.BufferGeometry()
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  return merged
}
