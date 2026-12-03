import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { loadBuildingCutoutTexture } from '../buildings/buildingMaterials'
import { mergePropGeometries } from './propGeometries'
import type { PropGroupProps } from './types'

function buildSignFrameGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  // Twin dark metal legs
  for (const ox of [-0.26, 0.26]) {
    const leg = new THREE.BoxGeometry(0.1, 0.44, 0.1)
    leg.translate(ox, 0.22, 0)
    parts.push(leg)
  }
  // Angled metal plaque housing
  const casing = new THREE.BoxGeometry(0.78, 0.62, 0.14)
  casing.rotateX(-0.18)
  casing.translate(0, 0.66, 0.02)
  parts.push(casing)

  return mergePropGeometries(parts)
}

function buildSignFaceGeometry(): THREE.PlaneGeometry {
  const face = new THREE.PlaneGeometry(0.68, 0.52)
  face.rotateX(-0.18)
  face.translate(0, 0.66, 0.1)
  return face
}

function buildBenchLegsGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  for (const ox of [-0.36, 0.36]) {
    const leg = new THREE.BoxGeometry(0.12, 0.34, 0.46)
    leg.translate(ox, 0.17, 0)
    parts.push(leg)
  }
  return mergePropGeometries(parts)
}

function buildBenchSeatGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const seat = new THREE.BoxGeometry(0.92, 0.12, 0.52)
  seat.translate(0, 0.36, 0)
  parts.push(seat)

  const back = new THREE.BoxGeometry(0.92, 0.24, 0.1)
  back.translate(0, 0.52, -0.21)
  parts.push(back)

  return mergePropGeometries(parts)
}

export function UrbanFurniture3D({ props, terrainRelief }: PropGroupProps) {
  const signs = useMemo(() => props.filter((p) => p.kind === 'signpost'), [props])
  const benches = useMemo(() => props.filter((p) => p.kind === 'bench'), [props])

  const signFrameGeo = useMemo(() => buildSignFrameGeometry(), [])
  const signFaceGeo = useMemo(() => buildSignFaceGeometry(), [])
  const benchLegsGeo = useMemo(() => buildBenchLegsGeometry(), [])
  const benchSeatGeo = useMemo(() => buildBenchSeatGeometry(), [])

  const signUrl = signs[0]?.textureUrl ?? '/sprites/pokeemerald/props/frontier-sign.png'
  const signTex = useMemo(() => loadBuildingCutoutTexture(signUrl), [signUrl])

  const signFrameRef = useRef<THREE.InstancedMesh>(null)
  const signFaceRef = useRef<THREE.InstancedMesh>(null)
  const benchLegsRef = useRef<THREE.InstancedMesh>(null)
  const benchSeatRef = useRef<THREE.InstancedMesh>(null)

  useEffect(() => {
    const dummy = new THREE.Object3D()
    if (signFrameRef.current && signFaceRef.current) {
      signs.forEach((s, i) => {
        dummy.position.set(s.x + 0.5, s.baseY * terrainRelief, s.y + 0.5)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        signFrameRef.current!.setMatrixAt(i, dummy.matrix)
        signFaceRef.current!.setMatrixAt(i, dummy.matrix)
      })
      signFrameRef.current.instanceMatrix.needsUpdate = true
      signFaceRef.current.instanceMatrix.needsUpdate = true
    }

    if (benchLegsRef.current && benchSeatRef.current) {
      benches.forEach((b, i) => {
        dummy.position.set(b.x + 0.5, b.baseY * terrainRelief, b.y + 0.5)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        benchLegsRef.current!.setMatrixAt(i, dummy.matrix)
        benchSeatRef.current!.setMatrixAt(i, dummy.matrix)
      })
      benchLegsRef.current.instanceMatrix.needsUpdate = true
      benchSeatRef.current.instanceMatrix.needsUpdate = true
    }
  }, [signs, benches, terrainRelief])

  return (
    <group name="props-urban-furniture">
      {signs.length > 0 && (
        <>
          <instancedMesh
            ref={signFrameRef}
            args={[signFrameGeo, undefined, signs.length]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color="#455068" roughness={0.5} metalness={0.35} />
          </instancedMesh>
          <instancedMesh ref={signFaceRef} args={[signFaceGeo, undefined, signs.length]}>
            <meshStandardMaterial map={signTex} roughness={0.45} />
          </instancedMesh>
        </>
      )}

      {benches.length > 0 && (
        <>
          <instancedMesh
            ref={benchLegsRef}
            args={[benchLegsGeo, undefined, benches.length]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color="#596378" roughness={0.75} />
          </instancedMesh>
          <instancedMesh
            ref={benchSeatRef}
            args={[benchSeatGeo, undefined, benches.length]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color="#eef2f8" roughness={0.72} />
          </instancedMesh>
        </>
      )}
    </group>
  )
}
