import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergePropGeometries } from './propGeometries'
import { attachWindSway, propHash } from './propMaterials'
import type { PropGroupProps } from './types'

function buildLeafTuftGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const offsets: [number, number][] = [
    [-0.22, -0.18],
    [0.24, -0.14],
    [-0.16, 0.22],
    [0.2, 0.2],
  ]
  for (const [ox, oz] of offsets) {
    const leafA = new THREE.BoxGeometry(0.24, 0.05, 0.1)
    leafA.rotateY(0.5)
    leafA.translate(ox, 0.06, oz)
    parts.push(leafA)

    const leafB = new THREE.BoxGeometry(0.24, 0.05, 0.1)
    leafB.rotateY(-0.5)
    leafB.translate(ox, 0.06, oz)
    parts.push(leafB)

    const stem = new THREE.CylinderGeometry(0.025, 0.03, 0.22, 4)
    stem.translate(ox, 0.15, oz)
    parts.push(stem)
  }
  return mergePropGeometries(parts)
}

function buildFlowerClusterBloomsGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const offsets: [number, number, number][] = [
    [-0.22, 0.28, -0.18],
    [0.24, 0.25, -0.14],
    [-0.16, 0.3, 0.22],
    [0.2, 0.26, 0.2],
  ]
  for (const [ox, oy, oz] of offsets) {
    const bloom = new THREE.DodecahedronGeometry(0.12, 0)
    bloom.scale(1.15, 0.65, 1.15)
    bloom.translate(ox, oy, oz)
    parts.push(bloom)
  }
  return mergePropGeometries(parts)
}

function buildFlowerCentersGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const offsets: [number, number, number][] = [
    [-0.22, 0.33, -0.18],
    [0.24, 0.3, -0.14],
    [-0.16, 0.35, 0.22],
    [0.2, 0.31, 0.2],
  ]
  for (const [ox, oy, oz] of offsets) {
    const center = new THREE.BoxGeometry(0.08, 0.05, 0.08)
    center.translate(ox, oy, oz)
    parts.push(center)
  }
  return mergePropGeometries(parts)
}

const BLOOM_COLORS = [
  new THREE.Color('#f06478'), // Emerald coral-pink
  new THREE.Color('#e6434b'), // vibrant crimson red
  new THREE.Color('#f58e5b'), // warm peach-coral
]

export function FlowerBeds3D({ props, terrainRelief, windUniforms }: PropGroupProps) {
  const patches = useMemo(() => props.filter((p) => p.kind === 'flower-patch'), [props])
  const planters = useMemo(() => props.filter((p) => p.kind === 'flower-planter'), [props])

  // Expand raised flower planters into dense interior bloom positions too
  const allFlowerSpots = useMemo(() => {
    const spots: { x: number; y: number; z: number; seed: number; scale: number }[] = []
    for (const p of patches) {
      spots.push({
        x: p.x + 0.5,
        y: p.baseY * terrainRelief,
        z: p.y + 0.5,
        seed: propHash(p.x, p.y),
        scale: 1.0,
      })
    }
    for (const pl of planters) {
      const innerW = Math.max(1, pl.w - 0.5)
      const innerH = Math.max(1, pl.h - 0.5)
      const cols = Math.max(1, Math.round(innerW * 1.4))
      const rows = Math.max(1, Math.round(innerH * 1.4))
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const fx = pl.x + 0.35 + ((c + 0.5) / cols) * (pl.w - 0.7)
          const fz = pl.y + 0.35 + ((r + 0.5) / rows) * (pl.h - 0.7)
          spots.push({
            x: fx,
            y: pl.baseY * terrainRelief + 0.25,
            z: fz,
            seed: propHash(fx * 3.1, fz * 2.7),
            scale: 0.92,
          })
        }
      }
    }
    return spots
  }, [patches, planters, terrainRelief])

  const leafGeo = useMemo(() => buildLeafTuftGeometry(), [])
  const bloomGeo = useMemo(() => buildFlowerClusterBloomsGeometry(), [])
  const centerGeo = useMemo(() => buildFlowerCentersGeometry(), [])

  const leafMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: '#3f994d', roughness: 0.85 })
    attachWindSway(m, windUniforms, { mode: 'foliage', amplitude: 0.045, speed: 2.6 })
    return m
  }, [windUniforms])

  const bloomMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.65 })
    attachWindSway(m, windUniforms, { mode: 'foliage', amplitude: 0.06, speed: 2.6 })
    return m
  }, [windUniforms])

  const centerMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      color: '#ffe266',
      emissive: '#f5b82e',
      emissiveIntensity: 0.25,
      roughness: 0.5,
    })
    attachWindSway(m, windUniforms, { mode: 'foliage', amplitude: 0.06, speed: 2.6 })
    return m
  }, [windUniforms])

  useEffect(() => {
    return () => {
      leafMat.dispose()
      bloomMat.dispose()
      centerMat.dispose()
    }
  }, [leafMat, bloomMat, centerMat])

  const leafRef = useRef<THREE.InstancedMesh>(null)
  const bloomRef = useRef<THREE.InstancedMesh>(null)
  const centerRef = useRef<THREE.InstancedMesh>(null)

  useEffect(() => {
    const dummy = new THREE.Object3D()
    if (!leafRef.current || !bloomRef.current || !centerRef.current) return

    allFlowerSpots.forEach((s, i) => {
      dummy.position.set(s.x, s.y, s.z)
      dummy.rotation.set(0, s.seed * Math.PI * 2, 0)
      dummy.scale.setScalar(s.scale)
      dummy.updateMatrix()
      leafRef.current!.setMatrixAt(i, dummy.matrix)
      bloomRef.current!.setMatrixAt(i, dummy.matrix)
      centerRef.current!.setMatrixAt(i, dummy.matrix)

      const colorIdx = Math.floor(s.seed * BLOOM_COLORS.length) % BLOOM_COLORS.length
      bloomRef.current!.setColorAt(i, BLOOM_COLORS[colorIdx])
    })

    leafRef.current.instanceMatrix.needsUpdate = true
    bloomRef.current.instanceMatrix.needsUpdate = true
    centerRef.current.instanceMatrix.needsUpdate = true
    if (bloomRef.current.instanceColor) bloomRef.current.instanceColor.needsUpdate = true
  }, [allFlowerSpots])

  const peach = '#f5b878'
  const crimson = '#c84242'

  return (
    <group name="props-flower-beds">
      {/* Raised rectangular peach-and-crimson plaza flower planters (Battle Factory plaza, etc.) */}
      {planters.map((pl) => {
        const cx = pl.x + pl.w / 2
        const cz = pl.y + pl.h / 2
        const py = pl.baseY * terrainRelief
        const curbH = 0.36
        const thick = 0.24
        return (
          <group key={pl.id} position={[cx, py, cz]}>
            {/* Lush green turf bed inside planter */}
            <mesh position={[0, curbH * 0.68, 0]} receiveShadow>
              <boxGeometry args={[pl.w - thick * 1.4, curbH * 0.45, pl.h - thick * 1.4]} />
              <meshStandardMaterial color="#469959" roughness={0.9} />
            </mesh>
            {/* 4 peach-stone perimeter curbs */}
            <mesh position={[0, curbH / 2, pl.h / 2 - thick / 2]} castShadow receiveShadow>
              <boxGeometry args={[pl.w - 0.1, curbH, thick]} />
              <meshStandardMaterial color={peach} roughness={0.76} />
            </mesh>
            <mesh position={[0, curbH / 2, -pl.h / 2 + thick / 2]} castShadow receiveShadow>
              <boxGeometry args={[pl.w - 0.1, curbH, thick]} />
              <meshStandardMaterial color={peach} roughness={0.76} />
            </mesh>
            <mesh position={[-pl.w / 2 + thick / 2, curbH / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[thick, curbH, pl.h - 0.1]} />
              <meshStandardMaterial color={peach} roughness={0.76} />
            </mesh>
            <mesh position={[pl.w / 2 - thick / 2, curbH / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[thick, curbH, pl.h - 0.1]} />
              <meshStandardMaterial color={peach} roughness={0.76} />
            </mesh>
            {/* Crimson accent stripe along front & sides */}
            <mesh position={[0, curbH * 0.42, pl.h / 2 + 0.01]}>
              <boxGeometry args={[pl.w - 0.2, 0.1, 0.04]} />
              <meshStandardMaterial color={crimson} roughness={0.68} />
            </mesh>
          </group>
        )
      })}

      {/* Instanced 3D swaying flower tufts (both ground patches and inside raised planters) */}
      {allFlowerSpots.length > 0 && (
        <>
          <instancedMesh
            ref={leafRef}
            args={[leafGeo, leafMat, allFlowerSpots.length]}
            receiveShadow
          />
          <instancedMesh
            ref={bloomRef}
            args={[bloomGeo, bloomMat, allFlowerSpots.length]}
            castShadow
            receiveShadow
          />
          <instancedMesh
            ref={centerRef}
            args={[centerGeo, centerMat, allFlowerSpots.length]}
          />
        </>
      )}
    </group>
  )
}
