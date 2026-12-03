import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergePropGeometries } from './propGeometries'
import { attachWindSway, getFrontierFlagTexture } from './propMaterials'
import type { PropGroupProps } from './types'

const FLAG_WIDTH = 1.14
const FLAG_HEIGHT = 0.72

function buildFlagpoleGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const base = new THREE.CylinderGeometry(0.11, 0.16, 0.14, 8)
  base.translate(0, 0.07, 0)
  parts.push(base)

  const pole = new THREE.CylinderGeometry(0.042, 0.048, 1.82, 8)
  pole.translate(0, 0.96, 0)
  parts.push(pole)

  return mergePropGeometries(parts)
}

function buildFinialGeometry(): THREE.BufferGeometry {
  const orb = new THREE.SphereGeometry(0.1, 10, 8)
  orb.translate(0, 1.9, 0)
  return orb
}

function buildFlagClothGeometry(): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(FLAG_WIDTH, FLAG_HEIGHT, 10, 4)
  // Anchor left edge at x = 0 (attached to flagpole) and raise near top of pole
  geo.translate(FLAG_WIDTH / 2 + 0.03, 1.46, 0)
  return geo
}

export function WavingFlags3D({ props, terrainRelief, windUniforms }: PropGroupProps) {
  const flags = useMemo(() => props.filter((p) => p.kind === 'flag'), [props])

  const poleGeo = useMemo(() => buildFlagpoleGeometry(), [])
  const finialGeo = useMemo(() => buildFinialGeometry(), [])
  const clothGeo = useMemo(() => buildFlagClothGeometry(), [])

  const clothMat = useMemo(() => {
    const tex = getFrontierFlagTexture()
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      side: THREE.DoubleSide,
      roughness: 0.62,
      metalness: 0.05,
    })
    attachWindSway(mat, windUniforms, {
      mode: 'flag',
      amplitude: 0.19,
      speed: 4.6,
      flagWidth: FLAG_WIDTH,
    })
    return mat
  }, [windUniforms])

  useEffect(() => {
    return () => {
      clothMat.dispose()
    }
  }, [clothMat])

  const poleRef = useRef<THREE.InstancedMesh>(null)
  const finialRef = useRef<THREE.InstancedMesh>(null)
  const clothRef = useRef<THREE.InstancedMesh>(null)

  useEffect(() => {
    const dummy = new THREE.Object3D()
    if (!poleRef.current || !finialRef.current || !clothRef.current) return

    flags.forEach((f, i) => {
      // Anchor pole on the left edge of the 2-tile flag span so cloth waves neatly across the span.
      // 'side' flags hang from the canal wall: pole on the wall's east edge, cloth over the plaza.
      // 'banner' flags (2x2): the pole foot is on the lower tile row.
      const ax = f.variant === 'side' ? 0.85 : 0.35
      const az = f.variant === 'banner' ? 1.3 : 0.5
      dummy.position.set(f.x + ax, f.baseY * terrainRelief, f.y + az)
      dummy.rotation.set(0, -0.12, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      poleRef.current!.setMatrixAt(i, dummy.matrix)
      finialRef.current!.setMatrixAt(i, dummy.matrix)
      clothRef.current!.setMatrixAt(i, dummy.matrix)
    })

    poleRef.current.instanceMatrix.needsUpdate = true
    finialRef.current.instanceMatrix.needsUpdate = true
    clothRef.current.instanceMatrix.needsUpdate = true
  }, [flags, terrainRelief])

  if (flags.length === 0) return null

  return (
    <group name="props-waving-flags">
      <instancedMesh
        ref={poleRef}
        args={[poleGeo, undefined, flags.length]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#4e5870" roughness={0.45} metalness={0.45} />
      </instancedMesh>
      <instancedMesh ref={finialRef} args={[finialGeo, undefined, flags.length]} castShadow>
        <meshStandardMaterial color="#f0c43e" roughness={0.32} metalness={0.55} />
      </instancedMesh>
      <instancedMesh
        ref={clothRef}
        args={[clothGeo, clothMat, flags.length]}
        castShadow
        receiveShadow
      />
    </group>
  )
}
