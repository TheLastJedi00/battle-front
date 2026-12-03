import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { tileToWorld } from '../logic/coords'
import type { MapAtlasInfo, MapData } from '../logic/types'
import { loadSpriteTexture, type SpriteKey } from './assets'
import { buildAtlasLayerGeometry } from './atlasGeometry'
import { useAnimatedAtlasTexture } from './useAnimatedAtlasTexture'

type GroundLayerProps = {
  tileId: number
  positions: [number, number, number][]
  geometry: THREE.PlaneGeometry
}

function LegacyGroundLayer({ tileId, positions, geometry }: GroundLayerProps) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null)
  const texture = useMemo(() => loadSpriteTexture(`ground-${tileId}` as SpriteKey), [tileId])

  useEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    const dummy = new THREE.Object3D()
    positions.forEach(([x, y, z], i) => {
      dummy.position.set(x, y, z)
      dummy.rotation.set(-Math.PI / 2, 0, 0)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  }, [positions])

  return (
    <instancedMesh ref={meshRef} args={[geometry, undefined, positions.length]} receiveShadow>
      <meshStandardMaterial map={texture} roughness={0.9} metalness={0.0} />
    </instancedMesh>
  )
}

function AtlasGround({ map, atlas }: { map: MapData; atlas: MapAtlasInfo }) {
  const geometry = useMemo(
    () => buildAtlasLayerGeometry(map.ground, map.width, map.height, atlas, 0),
    [map.ground, map.width, map.height, atlas],
  )
  const texture = useAnimatedAtlasTexture(atlas.groundUrl, atlas, 'ground')

  useEffect(() => {
    return () => {
      geometry.dispose()
    }
  }, [geometry])

  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial map={texture} roughness={0.92} metalness={0.0} />
    </mesh>
  )
}

function LegacyGround({ map }: { map: MapData }) {
  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1), [])

  useEffect(() => {
    return () => {
      geometry.dispose()
    }
  }, [geometry])

  const groups = useMemo(() => {
    const byId = new Map<number, [number, number, number][]>()
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const id = map.ground[y * map.width + x]
        if (!id) continue
        let list = byId.get(id)
        if (!list) {
          list = []
          byId.set(id, list)
        }
        list.push(tileToWorld({ x, y }))
      }
    }
    return Array.from(byId.entries())
  }, [map])

  return (
    <group>
      {groups.map(([tileId, positions]) => (
        <LegacyGroundLayer key={tileId} tileId={tileId} positions={positions} geometry={geometry} />
      ))}
    </group>
  )
}

type GroundProps = {
  map: MapData
}

export function Ground({ map }: GroundProps) {
  if (map.atlas) {
    return <AtlasGround map={map} atlas={map.atlas} />
  }
  return <LegacyGround map={map} />
}
