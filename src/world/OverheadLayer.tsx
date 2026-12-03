import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { MapAtlasInfo, MapData } from '../logic/types'
import { buildAtlasLayerGeometry } from './atlasGeometry'
import { useAnimatedAtlasTexture } from './useAnimatedAtlasTexture'

function AtlasOverhead({
  overhead,
  width,
  height,
  atlas,
}: {
  overhead: number[]
  width: number
  height: number
  atlas: MapAtlasInfo
}) {
  const geometry = useMemo(
    () => buildAtlasLayerGeometry(overhead, width, height, atlas, 0.04),
    [overhead, width, height, atlas],
  )
  const texture = useAnimatedAtlasTexture(atlas.overheadUrl, atlas, 'overhead')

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
  return (
    <AtlasOverhead
      overhead={map.overhead}
      width={map.width}
      height={map.height}
      atlas={map.atlas}
    />
  )
}
