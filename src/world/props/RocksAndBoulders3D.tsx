import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { normalScaleVec } from '../buildings/buildingMaterials'
import { createFacetedBoulderGeometry, mergePropGeometries } from './propGeometries'
import { getPropSurfaceTextures, propHash } from './propMaterials'
import type { PropGroupProps } from './types'

function buildSmallRockGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const main = new THREE.DodecahedronGeometry(0.42, 0)
  main.scale(1.12, 0.78, 1.0)
  main.translate(0, 0.28, 0)
  parts.push(main)

  const sideA = new THREE.DodecahedronGeometry(0.22, 0)
  sideA.scale(1.0, 0.72, 0.9)
  sideA.translate(-0.28, 0.14, 0.22)
  parts.push(sideA)

  const sideB = new THREE.DodecahedronGeometry(0.18, 0)
  sideB.scale(1.1, 0.65, 1.0)
  sideB.translate(0.28, 0.12, -0.18)
  parts.push(sideB)

  return mergePropGeometries(parts)
}

/**
 * Large boulder cluster (e.g. in front of the Battle Pyramid): one faceted main boulder
 * flanked by two smaller ones, all low-poly with flat normals so they read as rock,
 * not as soft dirt mounds.
 */
function buildRockMoundGeometry(): THREE.BufferGeometry {
  const main = createFacetedBoulderGeometry(0.82, 1, 0.78)
  const flankA = createFacetedBoulderGeometry(0.44, 2, 0.7)
  flankA.translate(-0.62, 0, 0.36)
  const flankB = createFacetedBoulderGeometry(0.38, 3, 0.68)
  flankB.translate(0.6, 0, -0.3)
  return mergePropGeometries([main, flankA, flankB])
}

export function RocksAndBoulders3D({
  props,
  terrainRelief,
  normalStrength,
}: PropGroupProps) {
  const smallRocks = useMemo(() => props.filter((p) => p.kind === 'small-rock'), [props])
  const mounds = useMemo(() => props.filter((p) => p.kind === 'rock-mound'), [props])

  const smallRockGeo = useMemo(() => buildSmallRockGeometry(), [])
  const moundGeo = useMemo(() => buildRockMoundGeometry(), [])

  const coastalTex = useMemo(() => getPropSurfaceTextures('coastalRock', 'rock-cliff', 1.5, 1.5), [])
  const nScale = useMemo(() => normalScaleVec(normalStrength), [normalStrength])

  const smallRef = useRef<THREE.InstancedMesh>(null)
  const moundRef = useRef<THREE.InstancedMesh>(null)

  useEffect(() => {
    const dummy = new THREE.Object3D()

    if (smallRef.current) {
      smallRocks.forEach((r, i) => {
        const v = propHash(r.x, r.y)
        const s = 0.88 + v * 0.24
        dummy.position.set(r.x + 0.5, r.baseY * terrainRelief, r.y + 0.5)
        dummy.rotation.set(0, v * Math.PI * 2, 0)
        dummy.scale.set(s, s, s)
        dummy.updateMatrix()
        smallRef.current!.setMatrixAt(i, dummy.matrix)
      })
      smallRef.current.instanceMatrix.needsUpdate = true
    }

    if (moundRef.current) {
      mounds.forEach((m, i) => {
        const v = propHash(m.x, m.y)
        dummy.position.set(m.x + m.w / 2, m.baseY * terrainRelief, m.y + m.h / 2)
        dummy.rotation.set(0, v * Math.PI * 2, 0)
        dummy.scale.set(1, 0.96 + v * 0.12, 1)
        dummy.updateMatrix()
        moundRef.current!.setMatrixAt(i, dummy.matrix)
      })
      moundRef.current.instanceMatrix.needsUpdate = true
    }
  }, [smallRocks, mounds, terrainRelief])

  return (
    <group name="props-rocks-and-boulders">
      {smallRocks.length > 0 && (
        <instancedMesh
          ref={smallRef}
          args={[smallRockGeo, undefined, smallRocks.length]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            map={coastalTex.map}
            normalMap={coastalTex.normalMap}
            normalScale={nScale}
            roughness={0.92}
          />
        </instancedMesh>
      )}
      {mounds.length > 0 && (
        <instancedMesh
          ref={moundRef}
          args={[moundGeo, undefined, mounds.length]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#8f8273" roughness={0.93} flatShading />
        </instancedMesh>
      )}
    </group>
  )
}
