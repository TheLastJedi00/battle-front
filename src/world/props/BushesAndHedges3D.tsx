import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { normalScaleVec } from '../buildings/buildingMaterials'
import { mergePropGeometries } from './propGeometries'
import { createPropWindMaterial, getPropSurfaceTextures, propHash } from './propMaterials'
import type { PropGroupProps } from './types'

/**
 * One hedge tile: a trimmed box body topped by four overlapping leafy tufts. Adjacent
 * tiles keep a continuous wall, but the top breaks into rounded lumps instead of a flat
 * slab (instances are also rotated in 90° steps so the lumps don't repeat in lockstep).
 */
function buildHedgeGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const base = new THREE.BoxGeometry(0.96, 0.66, 0.96)
  base.translate(0, 0.33, 0)
  parts.push(base)

  const tufts: [number, number, number, number][] = [
    [-0.24, 0.7, -0.22, 0.36],
    [0.25, 0.74, -0.2, 0.33],
    [-0.2, 0.72, 0.24, 0.34],
    [0.24, 0.68, 0.25, 0.37],
  ]
  for (const [x, y, z, r] of tufts) {
    const tuft = new THREE.IcosahedronGeometry(r, 1)
    tuft.scale(1.05, 0.72, 1.05)
    tuft.translate(x, y, z)
    parts.push(tuft)
  }

  return mergePropGeometries(parts)
}

function buildRoundBushGeometry(): THREE.BufferGeometry {
  const bush = new THREE.DodecahedronGeometry(0.46, 1)
  bush.scale(1.06, 0.82, 1.06)
  bush.translate(0, 0.36, 0)
  return bush
}

function buildWoodPotGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const body = new THREE.BoxGeometry(0.88, 0.32, 0.62)
  body.translate(0, 0.16, 0)
  parts.push(body)

  const rim = new THREE.BoxGeometry(0.94, 0.08, 0.68)
  rim.translate(0, 0.34, 0)
  parts.push(rim)

  return mergePropGeometries(parts)
}

function buildPottedTwinShrubsGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  for (const ox of [-0.22, 0.22]) {
    const s = new THREE.DodecahedronGeometry(0.24, 1)
    s.scale(1.0, 0.92, 1.0)
    s.translate(ox, 0.52, 0)
    parts.push(s)
  }
  return mergePropGeometries(parts)
}

export function BushesAndHedges3D({
  props,
  terrainRelief,
  normalStrength,
  windUniforms,
}: PropGroupProps) {
  const hedges = useMemo(() => props.filter((p) => p.kind === 'hedge'), [props])
  const roundBushes = useMemo(() => props.filter((p) => p.kind === 'round-bush'), [props])
  const potted = useMemo(() => props.filter((p) => p.kind === 'potted-shrub'), [props])

  const hedgeGeo = useMemo(() => buildHedgeGeometry(), [])
  const roundBushGeo = useMemo(() => buildRoundBushGeometry(), [])
  const potGeo = useMemo(() => buildWoodPotGeometry(), [])
  const twinShrubGeo = useMemo(() => buildPottedTwinShrubsGeometry(), [])

  const woodTex = useMemo(() => getPropSurfaceTextures('darkWood', 'wood-slat', 1, 1), [])
  const nScale = useMemo(() => normalScaleVec(normalStrength), [normalStrength])

  const hedgeMat = useMemo(
    () =>
      createPropWindMaterial('hedgeLeaf', 'scales', windUniforms, normalStrength, {
        amplitude: 0.025,
        roughness: 0.84,
        repeatX: 1.5,
        repeatY: 1.5,
      }),
    [windUniforms, normalStrength],
  )
  const bushMat = useMemo(
    () =>
      createPropWindMaterial('palmFrond', 'scales', windUniforms, normalStrength, {
        amplitude: 0.035,
        roughness: 0.8,
        repeatX: 1.5,
        repeatY: 1.5,
      }),
    [windUniforms, normalStrength],
  )

  useEffect(() => {
    return () => {
      hedgeMat.dispose()
      bushMat.dispose()
    }
  }, [hedgeMat, bushMat])

  const hedgeRef = useRef<THREE.InstancedMesh>(null)
  const roundRef = useRef<THREE.InstancedMesh>(null)
  const potRef = useRef<THREE.InstancedMesh>(null)
  const shrubRef = useRef<THREE.InstancedMesh>(null)

  useEffect(() => {
    const dummy = new THREE.Object3D()

    if (hedgeRef.current) {
      hedges.forEach((h, i) => {
        const v = propHash(h.x, h.y)
        const sy = 0.94 + v * 0.14
        dummy.position.set(h.x + 0.5, h.baseY * terrainRelief, h.y + 0.5)
        dummy.rotation.set(0, Math.floor(v * 4) * (Math.PI / 2), 0)
        dummy.scale.set(1, sy, 1)
        dummy.updateMatrix()
        hedgeRef.current!.setMatrixAt(i, dummy.matrix)
      })
      hedgeRef.current.instanceMatrix.needsUpdate = true
    }

    if (roundRef.current) {
      roundBushes.forEach((b, i) => {
        const v = propHash(b.x, b.y)
        const s = 0.9 + v * 0.2
        dummy.position.set(b.x + 0.5, b.baseY * terrainRelief, b.y + 0.5)
        dummy.rotation.set(0, v * Math.PI * 2, 0)
        dummy.scale.set(s, s, s)
        dummy.updateMatrix()
        roundRef.current!.setMatrixAt(i, dummy.matrix)
      })
      roundRef.current.instanceMatrix.needsUpdate = true
    }

    if (potRef.current && shrubRef.current) {
      potted.forEach((p, i) => {
        dummy.position.set(p.x + 0.5, p.baseY * terrainRelief, p.y + 0.5)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        potRef.current!.setMatrixAt(i, dummy.matrix)
        shrubRef.current!.setMatrixAt(i, dummy.matrix)
      })
      potRef.current.instanceMatrix.needsUpdate = true
      shrubRef.current.instanceMatrix.needsUpdate = true
    }
  }, [hedges, roundBushes, potted, terrainRelief])

  return (
    <group name="props-bushes-and-hedges">
      {hedges.length > 0 && (
        <instancedMesh
          ref={hedgeRef}
          args={[hedgeGeo, hedgeMat, hedges.length]}
          castShadow
          receiveShadow
        />
      )}
      {roundBushes.length > 0 && (
        <instancedMesh
          ref={roundRef}
          args={[roundBushGeo, bushMat, roundBushes.length]}
          castShadow
          receiveShadow
        />
      )}
      {potted.length > 0 && (
        <>
          <instancedMesh
            ref={potRef}
            args={[potGeo, undefined, potted.length]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              map={woodTex.map}
              normalMap={woodTex.normalMap}
              normalScale={nScale}
              roughness={0.86}
            />
          </instancedMesh>
          <instancedMesh
            ref={shrubRef}
            args={[twinShrubGeo, bushMat, potted.length]}
            castShadow
            receiveShadow
          />
        </>
      )}
    </group>
  )
}
