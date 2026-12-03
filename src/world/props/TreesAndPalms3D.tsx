import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { normalScaleVec } from '../buildings/buildingMaterials'
import { mergePropGeometries } from './propGeometries'
import { createPropWindMaterial, getPropSurfaceTextures, propHash } from './propMaterials'
import type { PropGroupProps } from './types'

function buildPalmTrunkGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const segs = [
    { y: 0.34, rB: 0.22, rT: 0.17, h: 0.68, ox: 0 },
    { y: 0.98, rB: 0.17, rT: 0.15, h: 0.66, ox: 0.04 },
    { y: 1.62, rB: 0.15, rT: 0.12, h: 0.68, ox: 0.06 },
  ]
  for (const s of segs) {
    const c = new THREE.CylinderGeometry(s.rT, s.rB, s.h, 7)
    c.translate(s.ox, s.y, 0)
    parts.push(c)
  }
  return mergePropGeometries(parts)
}

function buildPalmCrownGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  // 6 broad arching coastal palm fronds radiating in a star
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + 0.25
    // Inner rising frond segment
    const inner = new THREE.BoxGeometry(0.36, 0.1, 0.64)
    inner.rotateX(-0.28)
    inner.translate(0, 2.08, 0.36)
    inner.rotateY(angle)
    parts.push(inner)

    // Outer drooping frond tip
    const outer = new THREE.ConeGeometry(0.24, 0.62, 4)
    outer.rotateX(Math.PI / 2 + 0.42)
    outer.scale(1.15, 0.48, 1)
    outer.translate(0, 1.98, 0.84)
    outer.rotateY(angle)
    parts.push(outer)
  }

  // 4 lush upper starburst shoots (recreating Emerald's iconic layered palm top)
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + Math.PI / 4
    const shoot = new THREE.ConeGeometry(0.22, 0.66, 4)
    shoot.rotateX(0.62)
    shoot.scale(1.1, 0.65, 1)
    shoot.translate(0, 2.38, 0.32)
    shoot.rotateY(angle)
    parts.push(shoot)
  }

  // Central green crown cap
  const cap = new THREE.DodecahedronGeometry(0.32, 0)
  cap.scale(1.1, 0.72, 1.1)
  cap.translate(0.06, 2.15, 0)
  parts.push(cap)

  return mergePropGeometries(parts)
}

function buildRoundTreeTrunkGeometry(): THREE.BufferGeometry {
  const trunk = new THREE.CylinderGeometry(0.24, 0.36, 1.05, 8)
  trunk.translate(0, 0.52, 0)
  return trunk
}

function buildRoundTreeCanopyGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const tiers = [
    { y: 1.25, r: 1.05, sy: 0.72 },
    { y: 1.88, r: 0.86, sy: 0.74 },
    { y: 2.42, r: 0.56, sy: 0.78 },
  ]
  for (const t of tiers) {
    const tier = new THREE.DodecahedronGeometry(t.r, 1)
    tier.scale(1, t.sy, 1)
    tier.translate(0, t.y, 0)
    parts.push(tier)
  }
  return mergePropGeometries(parts)
}

export function TreesAndPalms3D({
  props,
  terrainRelief,
  normalStrength,
  windUniforms,
}: PropGroupProps) {
  const palms = useMemo(() => props.filter((p) => p.kind === 'palm-tree'), [props])
  const roundTrees = useMemo(() => props.filter((p) => p.kind === 'round-tree'), [props])

  const palmTrunkGeo = useMemo(() => buildPalmTrunkGeometry(), [])
  const palmCrownGeo = useMemo(() => buildPalmCrownGeometry(), [])
  const roundTrunkGeo = useMemo(() => buildRoundTreeTrunkGeometry(), [])
  const roundCanopyGeo = useMemo(() => buildRoundTreeCanopyGeometry(), [])

  const barkTex = useMemo(() => getPropSurfaceTextures('palmBark', 'wood-slat', 1, 2), [])
  const nScale = useMemo(() => normalScaleVec(normalStrength), [normalStrength])

  const palmFrondMat = useMemo(
    () =>
      createPropWindMaterial('palmFrond', 'scales', windUniforms, normalStrength, {
        amplitude: 0.085,
        roughness: 0.78,
        repeatX: 2,
        repeatY: 2,
      }),
    [windUniforms, normalStrength],
  )
  const roundCanopyMat = useMemo(
    () =>
      createPropWindMaterial('hoennLeaf', 'scales', windUniforms, normalStrength, {
        amplitude: 0.055,
        roughness: 0.8,
        repeatX: 2,
        repeatY: 2,
      }),
    [windUniforms, normalStrength],
  )

  useEffect(() => {
    return () => {
      palmFrondMat.dispose()
      roundCanopyMat.dispose()
    }
  }, [palmFrondMat, roundCanopyMat])

  const palmTrunkRef = useRef<THREE.InstancedMesh>(null)
  const palmCrownRef = useRef<THREE.InstancedMesh>(null)
  const roundTrunkRef = useRef<THREE.InstancedMesh>(null)
  const roundCanopyRef = useRef<THREE.InstancedMesh>(null)

  useEffect(() => {
    const dummy = new THREE.Object3D()
    if (palmTrunkRef.current && palmCrownRef.current) {
      palms.forEach((p, i) => {
        const h = propHash(p.x, p.y)
        const scale = 0.94 + h * 0.14
        dummy.position.set(p.x + 0.5, p.baseY * terrainRelief, p.y + 0.5)
        dummy.rotation.set(0, h * Math.PI * 2, 0)
        dummy.scale.set(scale, scale, scale)
        dummy.updateMatrix()
        palmTrunkRef.current!.setMatrixAt(i, dummy.matrix)
        palmCrownRef.current!.setMatrixAt(i, dummy.matrix)
      })
      palmTrunkRef.current.instanceMatrix.needsUpdate = true
      palmCrownRef.current.instanceMatrix.needsUpdate = true
    }

    if (roundTrunkRef.current && roundCanopyRef.current) {
      roundTrees.forEach((t, i) => {
        const h = propHash(t.x, t.y)
        const scale = 0.94 + h * 0.12
        dummy.position.set(t.x + t.w / 2, t.baseY * terrainRelief, t.y + t.h / 2)
        dummy.rotation.set(0, h * Math.PI * 2, 0)
        dummy.scale.set(scale, scale, scale)
        dummy.updateMatrix()
        roundTrunkRef.current!.setMatrixAt(i, dummy.matrix)
        roundCanopyRef.current!.setMatrixAt(i, dummy.matrix)
      })
      roundTrunkRef.current.instanceMatrix.needsUpdate = true
      roundCanopyRef.current.instanceMatrix.needsUpdate = true
    }
  }, [palms, roundTrees, terrainRelief])

  return (
    <group name="props-trees-and-palms">
      {palms.length > 0 && (
        <>
          <instancedMesh
            ref={palmTrunkRef}
            args={[palmTrunkGeo, undefined, palms.length]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              map={barkTex.map}
              normalMap={barkTex.normalMap}
              normalScale={nScale}
              roughness={0.88}
            />
          </instancedMesh>
          <instancedMesh
            ref={palmCrownRef}
            args={[palmCrownGeo, palmFrondMat, palms.length]}
            castShadow
            receiveShadow
          />
        </>
      )}

      {roundTrees.length > 0 && (
        <>
          <instancedMesh
            ref={roundTrunkRef}
            args={[roundTrunkGeo, undefined, roundTrees.length]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              map={barkTex.map}
              normalMap={barkTex.normalMap}
              normalScale={nScale}
              color="#75492c"
              roughness={0.9}
            />
          </instancedMesh>
          <instancedMesh
            ref={roundCanopyRef}
            args={[roundCanopyGeo, roundCanopyMat, roundTrees.length]}
            castShadow
            receiveShadow
          />
        </>
      )}
    </group>
  )
}
