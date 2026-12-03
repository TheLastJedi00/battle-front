import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { normalScaleVec } from '../buildings/buildingMaterials'
import { mergePropGeometries } from './propGeometries'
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

function buildRockMoundBaseGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const base = new THREE.CylinderGeometry(0.74, 0.96, 0.72, 8)
  base.scale(1.04, 1, 0.96)
  base.translate(0, 0.36, 0)
  parts.push(base)

  const flank1 = new THREE.DodecahedronGeometry(0.44, 0)
  flank1.scale(1.1, 0.72, 1.0)
  flank1.translate(-0.56, 0.26, 0.34)
  parts.push(flank1)

  const flank2 = new THREE.DodecahedronGeometry(0.42, 0)
  flank2.scale(1.0, 0.68, 1.1)
  flank2.translate(0.56, 0.24, -0.26)
  parts.push(flank2)

  return mergePropGeometries(parts)
}

function buildRockMoundCapGeometry(): THREE.BufferGeometry {
  const cap = new THREE.DodecahedronGeometry(0.68, 1)
  cap.scale(1.06, 0.64, 1.0)
  cap.translate(0, 0.78, 0)
  return cap
}

export function RocksAndBoulders3D({
  props,
  terrainRelief,
  normalStrength,
}: PropGroupProps) {
  const smallRocks = useMemo(() => props.filter((p) => p.kind === 'small-rock'), [props])
  const mounds = useMemo(() => props.filter((p) => p.kind === 'rock-mound'), [props])

  const smallRockGeo = useMemo(() => buildSmallRockGeometry(), [])
  const moundBaseGeo = useMemo(() => buildRockMoundBaseGeometry(), [])
  const moundCapGeo = useMemo(() => buildRockMoundCapGeometry(), [])

  const coastalTex = useMemo(() => getPropSurfaceTextures('coastalRock', 'rock-cliff', 1.5, 1.5), [])
  const desertTex = useMemo(() => getPropSurfaceTextures('desertMound', 'rock-cliff', 2, 1.5), [])
  const nScale = useMemo(() => normalScaleVec(normalStrength), [normalStrength])

  const smallRef = useRef<THREE.InstancedMesh>(null)
  const moundBaseRef = useRef<THREE.InstancedMesh>(null)
  const moundCapRef = useRef<THREE.InstancedMesh>(null)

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

    if (moundBaseRef.current && moundCapRef.current) {
      mounds.forEach((m, i) => {
        const v = propHash(m.x, m.y)
        dummy.position.set(m.x + m.w / 2, m.baseY * terrainRelief, m.y + m.h / 2)
        dummy.rotation.set(0, v * Math.PI * 0.5, 0)
        dummy.scale.set(1, 0.96 + v * 0.12, 1)
        dummy.updateMatrix()
        moundBaseRef.current!.setMatrixAt(i, dummy.matrix)
        moundCapRef.current!.setMatrixAt(i, dummy.matrix)
      })
      moundBaseRef.current.instanceMatrix.needsUpdate = true
      moundCapRef.current.instanceMatrix.needsUpdate = true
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
        <>
          <instancedMesh
            ref={moundBaseRef}
            args={[moundBaseGeo, undefined, mounds.length]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              map={desertTex.map}
              normalMap={desertTex.normalMap}
              normalScale={nScale}
              roughness={0.92}
            />
          </instancedMesh>
          <instancedMesh
            ref={moundCapRef}
            args={[moundCapGeo, undefined, mounds.length]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              map={desertTex.map}
              normalMap={desertTex.normalMap}
              normalScale={nScale}
              color="#d8be9c"
              roughness={0.9}
            />
          </instancedMesh>
        </>
      )}
    </group>
  )
}
