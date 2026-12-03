import * as THREE from 'three'

/**
 * Builds an axis-aligned 4-sided hipped/frustum roof BufferGeometry with zero shear
 * and proper per-face outward normals & planar UVs.
 */
export function createHippedRoofGeometry(
  bottomW: number,
  bottomD: number,
  topW: number,
  topD: number,
  height: number,
): THREE.BufferGeometry {
  const bw = bottomW / 2
  const bd = bottomD / 2
  const tw = topW / 2
  const td = topD / 2

  const bFL: [number, number, number] = [-bw, 0, bd]
  const bFR: [number, number, number] = [bw, 0, bd]
  const bBR: [number, number, number] = [bw, 0, -bd]
  const bBL: [number, number, number] = [-bw, 0, -bd]

  const tFL: [number, number, number] = [-tw, height, td]
  const tFR: [number, number, number] = [tw, height, td]
  const tBR: [number, number, number] = [tw, height, -td]
  const tBL: [number, number, number] = [-tw, height, -td]

  const positions: number[] = []
  const uvs: number[] = []

  const pushQuad = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
    uScale: number,
    vScale: number,
  ) => {
    positions.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3)
    uvs.push(0, 0, uScale, 0, uScale, vScale, 0, 0, uScale, vScale, 0, vScale)
  }

  const slopeH = Math.hypot(height, Math.max(0.1, bd - td))
  const sideSlopeH = Math.hypot(height, Math.max(0.1, bw - tw))

  // Front (+Z)
  pushQuad(bFL, bFR, tFR, tFL, bottomW * 0.5, slopeH * 0.5)
  // Back (-Z)
  pushQuad(bBR, bBL, tBL, tBR, bottomW * 0.5, slopeH * 0.5)
  // Right (+X)
  pushQuad(bFR, bBR, tBR, tFR, bottomD * 0.5, sideSlopeH * 0.5)
  // Left (-X)
  pushQuad(bBL, bFL, tFL, tBL, bottomD * 0.5, sideSlopeH * 0.5)
  // Top (+Y)
  if (topW > 0.01 && topD > 0.01) {
    pushQuad(tFL, tFR, tBR, tBL, topW * 0.5, topD * 0.5)
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.computeVertexNormals()
  return geo
}

/**
 * Builds an axis-aligned gable (two-slope pitched) roof extruded along X.
 */
export function createGableRoofGeometry(
  width: number,
  depth: number,
  height: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape()
  shape.moveTo(-depth / 2, 0)
  shape.lineTo(depth / 2, 0)
  shape.lineTo(0, height)
  shape.closePath()

  const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false })
  geo.rotateY(Math.PI / 2)
  geo.translate(-width / 2, 0, 0)
  geo.computeVertexNormals()
  return geo
}

/**
 * Builds a smooth curved barrel-vault roof profile (used for Pokemon Center & Poke Mart)
 * extruded along X with a flat/sloped front fascia.
 */
export function createBarrelRoofGeometry(
  width: number,
  depth: number,
  height: number,
  segments = 10,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape()
  const halfD = depth / 2
  shape.moveTo(-halfD, 0)
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const angle = Math.PI * (1 - t)
    const z = Math.cos(angle) * halfD
    const y = Math.pow(Math.sin(angle), 0.72) * height
    shape.lineTo(z, y)
  }
  shape.lineTo(halfD, 0)
  shape.closePath()

  const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false })
  geo.rotateY(Math.PI / 2)
  geo.translate(-width / 2, 0, 0)
  geo.computeVertexNormals()
  return geo
}

/**
 * Builds an extruded chamfered/rounded rectangle prism (great for Frontier pavilions & PokeCenter walls).
 */
export function createChamferedBoxGeometry(
  width: number,
  height: number,
  depth: number,
  chamfer = 0.35,
): THREE.ExtrudeGeometry {
  const hw = width / 2
  const hd = depth / 2
  const c = Math.min(chamfer, hw * 0.45, hd * 0.45)

  const shape = new THREE.Shape()
  shape.moveTo(-hw + c, -hd)
  shape.lineTo(hw - c, -hd)
  shape.lineTo(hw, -hd + c)
  shape.lineTo(hw, hd - c)
  shape.lineTo(hw - c, hd)
  shape.lineTo(-hw + c, hd)
  shape.lineTo(-hw, hd - c)
  shape.lineTo(-hw, -hd + c)
  shape.closePath()

  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false })
  geo.rotateX(-Math.PI / 2)
  geo.computeVertexNormals()
  return geo
}
