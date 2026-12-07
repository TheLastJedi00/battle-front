import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useVisualControls } from '../debug/visualControls'
import { tileToWorld } from '../logic/coords'
import { TERRAIN_ID_TO_KIND, type TerrainKind } from '../logic/terrainRelief'
import type { MapAtlasInfo, MapData } from '../logic/types'
import { loadSpriteTexture, type SpriteKey } from './assets'
import { buildAtlasLayerGeometry } from './atlasGeometry'
import { buildInteriorFloorLayer } from './interiors/interiorStructureGeometry'
import { GrassTufts } from './GrassTufts'
import { buildTerrainReliefGeometries } from './terrainGeometry'
import { createSideWallMaterialTextures, type TextureMode } from './terrainTextures'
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

function ReliefAtlasGround({ map, atlas }: { map: MapData; atlas: MapAtlasInfo }) {
  const { terrainRelief, buildingRelief, normalStrength, textureMode, grassTufts } =
    useVisualControls()

  const slotKinds = useMemo(() => {
    const result = new Map<number, TerrainKind>()
    if (!map.terrainKinds) return result
    // Determine dominant terrain kind per atlas slot
    const counts = new Map<number, Map<TerrainKind, number>>()
    for (let i = 0; i < map.ground.length; i++) {
      const slot = map.ground[i]
      if (slot <= 0) continue
      const kind = TERRAIN_ID_TO_KIND[map.terrainKinds[i]] ?? 'grass'
      let byKind = counts.get(slot)
      if (!byKind) {
        byKind = new Map()
        counts.set(slot, byKind)
      }
      byKind.set(kind, (byKind.get(kind) ?? 0) + 1)
    }
    for (const [slot, byKind] of counts.entries()) {
      let bestKind: TerrainKind = 'grass'
      let bestCount = -1
      for (const [k, c] of byKind.entries()) {
        if (c > bestCount) {
          bestCount = c
          bestKind = k
        }
      }
      result.set(slot, bestKind)
    }
    return result
  }, [map.ground, map.terrainKinds])

  const isInterior = map.kind === 'interior'
  const { map: groundTexture, normalMap: groundNormal } = useAnimatedAtlasTexture(
    atlas.groundUrl,
    atlas,
    'ground',
    {
      textureMode: isInterior ? 'original' : (textureMode as TextureMode),
      slotKinds,
      generateNormal: true,
    },
  )

  const sideWalls = useMemo(() => createSideWallMaterialTextures(), [])

  useEffect(() => {
    return () => {
      sideWalls.diffuse.dispose()
      sideWalls.normal.dispose()
    }
  }, [sideWalls])

  const reliefMeshes = useMemo(() => {
    if (!map.terrainKinds || !map.terrainHeights) return null
    return buildTerrainReliefGeometries(
      map.ground,
      map.width,
      map.height,
      atlas,
      map.terrainKinds,
      map.terrainHeights,
      terrainRelief,
      buildingRelief,
    )
  }, [map.ground, map.width, map.height, atlas, map.terrainKinds, map.terrainHeights, terrainRelief, buildingRelief])

  const flatFallback = useMemo(() => {
    if (reliefMeshes) return null
    // Spec 028: interiors with a classified structure draw wall/counter/furniture art in 3D,
    // so the flat layer only keeps real floor (dominant floor slot underneath the rest).
    const layer =
      map.kind === 'interior' && map.structure
        ? buildInteriorFloorLayer(map.ground, map.structure)
        : map.ground
    return buildAtlasLayerGeometry(layer, map.width, map.height, atlas, 0)
  }, [reliefMeshes, map.kind, map.structure, map.ground, map.width, map.height, atlas])

  useEffect(() => {
    return () => {
      reliefMeshes?.landGeometry.dispose()
      reliefMeshes?.waterGeometry.dispose()
      reliefMeshes?.wallsGeometry.dispose()
      flatFallback?.dispose()
    }
  }, [reliefMeshes, flatFallback])

  const normalScaleVec = useMemo(
    () => new THREE.Vector2(normalStrength, normalStrength),
    [normalStrength],
  )

  if (!reliefMeshes && flatFallback) {
    return (
      <mesh geometry={flatFallback} receiveShadow>
        <meshStandardMaterial
          map={groundTexture}
          normalMap={groundNormal ?? undefined}
          normalScale={normalScaleVec}
          roughness={0.92}
          metalness={0.0}
        />
      </mesh>
    )
  }

  if (!reliefMeshes) return null

  return (
    <group>
      <mesh geometry={reliefMeshes.landGeometry} castShadow receiveShadow>
        <meshStandardMaterial
          map={groundTexture}
          normalMap={groundNormal ?? undefined}
          normalScale={normalScaleVec}
          roughness={0.88}
          metalness={0.02}
        />
      </mesh>

      <mesh geometry={reliefMeshes.wallsGeometry} castShadow receiveShadow>
        <meshStandardMaterial
          map={sideWalls.diffuse}
          normalMap={sideWalls.normal}
          normalScale={normalScaleVec}
          roughness={0.92}
          metalness={0.0}
        />
      </mesh>

      <mesh geometry={reliefMeshes.waterGeometry} receiveShadow>
        <meshStandardMaterial
          map={groundTexture}
          normalMap={groundNormal ?? undefined}
          normalScale={normalScaleVec}
          roughness={0.22}
          metalness={0.12}
        />
      </mesh>

      <GrassTufts
        map={map}
        terrainRelief={terrainRelief}
        buildingRelief={buildingRelief}
        enabled={!isInterior && grassTufts}
      />
    </group>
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
    return <ReliefAtlasGround map={map} atlas={map.atlas} />
  }
  return <LegacyGround map={map} />
}
