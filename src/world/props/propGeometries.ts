import * as THREE from 'three'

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
