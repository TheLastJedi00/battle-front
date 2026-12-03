import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useVisualControls } from '../debug/visualControls'
import { getEffectiveTileHeight } from '../logic/terrainRelief'
import type { MapAtlasInfo, MapData } from '../logic/types'
import { buildAtlasLayerGeometry } from './atlasGeometry'
import { useAnimatedAtlasTexture } from './useAnimatedAtlasTexture'

function AtlasOverhead({
  map,
  overhead,
  atlas,
}: {
  map: MapData
  overhead: number[]
  atlas: MapAtlasInfo
}) {
  const { terrainRelief, buildingRelief } = useVisualControls()

  const geometry = useMemo(
    () =>
      buildAtlasLayerGeometry(overhead, map.width, map.height, atlas, 0.04, (x, y) =>
        getEffectiveTileHeight(
          map.terrainHeights,
          map.terrainKinds,
          map.width,
          x,
          y,
          terrainRelief,
          buildingRelief,
        ),
      ),
    [overhead, map.width, map.height, map.terrainHeights, map.terrainKinds, atlas, terrainRelief, buildingRelief],
  )
  const { map: texture } = useAnimatedAtlasTexture(atlas.overheadUrl, atlas, 'overhead')

  const customDepthMaterial = useMemo(
    () =>
      new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking,
        map: texture,
        alphaTest: 0.5,
      }),
    [texture],
  )

  useEffect(() => {
    return () => {
      geometry.dispose()
    }
  }, [geometry])

  useEffect(() => {
    return () => {
      customDepthMaterial.dispose()
    }
  }, [customDepthMaterial])

  return (
    <mesh
      geometry={geometry}
      castShadow
      receiveShadow
      customDepthMaterial={customDepthMaterial}
    >
      <meshStandardMaterial
        map={texture}
        alphaTest={0.5}
        transparent={false}
        roughness={0.9}
        metalness={0.0}
      />
    </mesh>
  )
}

type OverheadLayerProps = {
  map: MapData
}

export function OverheadLayer({ map }: OverheadLayerProps) {
  if (!map.atlas || !map.overhead) return null
  return <AtlasOverhead map={map} overhead={map.overhead} atlas={map.atlas} />
}
