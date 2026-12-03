import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import {
  getEffectiveTileHeight,
  TERRAIN_KIND_ID,
} from '../logic/terrainRelief'
import type { MapData } from '../logic/types'
import { createGrassTuftTexture } from './terrainTextures'

function hash(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 91.7 + y * 213.3 + seed * 47.1) * 43758.5453
  return n - Math.floor(n)
}

type GrassTuftsProps = {
  map: MapData
  terrainRelief: number
  buildingRelief: number
  enabled: boolean
}

export function GrassTufts({ map, terrainRelief, buildingRelief, enabled }: GrassTuftsProps) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null)
  const texture = useMemo(() => createGrassTuftTexture(), [])
  const geometry = useMemo(() => {
    const geom = new THREE.PlaneGeometry(0.45, 0.32)
    geom.translate(0, 0.16, 0)
    return geom
  }, [])

  const placements = useMemo(() => {
    if (!enabled || !map.terrainKinds || !map.terrainHeights) return []
    const list: { x: number; y: number; z: number; scale: number }[] = []

    for (let ty = 0; ty < map.height; ty++) {
      for (let tx = 0; tx < map.width; tx++) {
        const idx = ty * map.width + tx
        if (map.terrainKinds[idx] !== TERRAIN_KIND_ID.grass || map.blocked[idx]) continue
        if (hash(tx, ty, 1) < 0.62) continue

        const baseH = getEffectiveTileHeight(
          map.terrainHeights,
          map.terrainKinds,
          map.width,
          tx,
          ty,
          terrainRelief,
          buildingRelief,
        )
        const ox = 0.22 + hash(tx, ty, 2) * 0.56
        const oz = 0.22 + hash(tx, ty, 3) * 0.56
        const scale = 0.8 + hash(tx, ty, 4) * 0.45
        list.push({ x: tx + ox, y: baseH, z: ty + oz, scale })
      }
    }
    return list
  }, [enabled, map, terrainRelief, buildingRelief])

  useEffect(() => {
    const mesh = meshRef.current
    if (!mesh || placements.length === 0) return
    const dummy = new THREE.Object3D()
    for (let i = 0; i < placements.length; i++) {
      const p = placements[i]
      dummy.position.set(p.x, p.y, p.z)
      dummy.scale.set(p.scale, p.scale, 1)
      dummy.rotation.set(0, 0, 0)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }, [placements])

  useEffect(() => {
    return () => {
      geometry.dispose()
      texture.dispose()
    }
  }, [geometry, texture])

  if (!enabled || placements.length === 0) return null

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, undefined, placements.length]}
      receiveShadow
    >
      <meshStandardMaterial
        map={texture}
        alphaTest={0.5}
        transparent={false}
        roughness={0.95}
        metalness={0.0}
      />
    </instancedMesh>
  )
}
