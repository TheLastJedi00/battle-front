import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { MapData } from '../../logic/types'

type Props = {
  map: MapData
}

export function ArtisanCaveProps3D({ map }: Props) {
  const stalagRef = useRef<THREE.InstancedMesh>(null)

  const rockSpirePositions = useMemo(() => {
    const positions: [number, number, number, number][] = []
    for (let y = 1; y < map.height - 1; y += 3) {
      for (let x = 1; x < map.width - 1; x += 3) {
        if (!map.blocked[y * map.width + x]) continue
        // Only place stalagmites near walkable borders so cave passages feel organic
        const hasOpenNeighbor =
          !map.blocked[y * map.width + (x - 1)] ||
          !map.blocked[y * map.width + (x + 1)] ||
          !map.blocked[(y - 1) * map.width + x] ||
          !map.blocked[(y + 1) * map.width + x]
        if (!hasOpenNeighbor) continue
        const hash = ((x * 73 + y * 137) % 100) / 100
        positions.push([x + 0.5, 0, y + 0.5, 0.75 + hash * 0.95])
      }
    }
    return positions
  }, [map.blocked, map.height, map.width])

  useEffect(() => {
    const mesh = stalagRef.current
    if (!mesh) return
    const dummy = new THREE.Object3D()
    rockSpirePositions.forEach(([x, y, z, scaleY], idx) => {
      dummy.position.set(x, y + scaleY * 0.65, z)
      dummy.scale.set(0.42, scaleY, 0.42)
      dummy.rotation.y = (idx * 1.1) % (Math.PI * 2)
      dummy.updateMatrix()
      mesh.setMatrixAt(idx, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  }, [rockSpirePositions])

  return (
    <group>
      {/* Cool cavern ambient & subtle warm shafts at warps (entrances & ladders) */}
      <fogExp2 attach="fog" args={['#12151f', 0.018]} />

      {rockSpirePositions.length > 0 && (
        <instancedMesh
          ref={stalagRef}
          args={[undefined, undefined, rockSpirePositions.length]}
          castShadow
          receiveShadow
        >
          <coneGeometry args={[0.75, 1.35, 6]} />
          <meshStandardMaterial color="#5c5147" roughness={0.92} flatShading />
        </instancedMesh>
      )}

      {(map.warps ?? []).map((warp, idx) => (
        <group key={idx} position={[warp.x + 0.5, 0, warp.y + 0.5]}>
          <pointLight
            position={[0, 2.4, 0]}
            intensity={4.2}
            distance={10}
            decay={1.5}
            color={idx === 0 ? '#ffe7b8' : '#b8dcff'}
          />
          <mesh position={[0, 1.2, 0]}>
            <cylinderGeometry args={[0.45, 0.72, 2.4, 12, 1, true]} />
            <meshBasicMaterial
              color={idx === 0 ? '#ffe7b8' : '#a8d5ff'}
              transparent
              opacity={0.14}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}
    </group>
  )
}
