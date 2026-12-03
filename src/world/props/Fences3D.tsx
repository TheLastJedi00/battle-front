import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergePropGeometries } from './propGeometries'
import type { PropGroupProps } from './types'

/** Rotation (Y) that points a rail built along +X toward each connected side. */
const SIDE_YAW: Record<string, number> = {
  e: 0,
  n: Math.PI / 2,
  w: Math.PI,
  s: -Math.PI / 2,
}

function buildPostGeometry(): THREE.BufferGeometry {
  const post = new THREE.BoxGeometry(0.12, 0.52, 0.12)
  post.translate(0, 0.26, 0)
  const cap = new THREE.BoxGeometry(0.16, 0.05, 0.16)
  cap.translate(0, 0.545, 0)
  return mergePropGeometries([post, cap])
}

/** Two rails covering half a tile, from the post (x = 0) to the tile edge (x = 0.5). */
function buildHalfRailGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  for (const y of [0.2, 0.4]) {
    const rail = new THREE.BoxGeometry(0.5, 0.06, 0.05)
    rail.translate(0.25, y, 0)
    parts.push(rail)
  }
  return mergePropGeometries(parts)
}

/** Garden / cliff-top fences: one post per tile plus half-rails toward each fence neighbour. */
export function Fences3D({ props, terrainRelief }: PropGroupProps) {
  const fences = useMemo(() => props.filter((p) => p.kind === 'fence'), [props])
  const rails = useMemo(
    () =>
      fences.flatMap((f) =>
        [...(f.variant ?? '')].map((side) => ({ x: f.x, y: f.y, baseY: f.baseY, yaw: SIDE_YAW[side] ?? 0 })),
      ),
    [fences],
  )

  const postGeo = useMemo(() => buildPostGeometry(), [])
  const railGeo = useMemo(() => buildHalfRailGeometry(), [])
  const postRef = useRef<THREE.InstancedMesh>(null)
  const railRef = useRef<THREE.InstancedMesh>(null)

  useEffect(() => {
    const dummy = new THREE.Object3D()
    if (postRef.current) {
      fences.forEach((f, i) => {
        dummy.position.set(f.x + 0.5, f.baseY * terrainRelief, f.y + 0.5)
        dummy.rotation.set(0, 0, 0)
        dummy.updateMatrix()
        postRef.current!.setMatrixAt(i, dummy.matrix)
      })
      postRef.current.instanceMatrix.needsUpdate = true
    }
    if (railRef.current) {
      rails.forEach((r, i) => {
        dummy.position.set(r.x + 0.5, r.baseY * terrainRelief, r.y + 0.5)
        dummy.rotation.set(0, r.yaw, 0)
        dummy.updateMatrix()
        railRef.current!.setMatrixAt(i, dummy.matrix)
      })
      railRef.current.instanceMatrix.needsUpdate = true
    }
  }, [fences, rails, terrainRelief])

  if (fences.length === 0) return null

  return (
    <group name="props-fences">
      <instancedMesh ref={postRef} args={[postGeo, undefined, fences.length]} castShadow receiveShadow>
        <meshStandardMaterial color="#7d8699" roughness={0.55} metalness={0.3} />
      </instancedMesh>
      {rails.length > 0 && (
        <instancedMesh ref={railRef} args={[railGeo, undefined, rails.length]} castShadow receiveShadow>
          <meshStandardMaterial color="#c3cad8" roughness={0.5} metalness={0.25} />
        </instancedMesh>
      )}
    </group>
  )
}
