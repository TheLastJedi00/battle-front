import { useEffect, useMemo } from 'react'
import type { MapAtlasInfo, MapData } from '../../logic/types'
import { useAnimatedAtlasTexture } from '../useAnimatedAtlasTexture'
import { buildBlockGeometry, type BlockSegment } from './interiorStructureGeometry'

type Props = {
  map: MapData
  atlas: MapAtlasInfo
  segments: BlockSegment[]
  sideColor: string
  name: string
  castShadow?: boolean
}

/**
 * Shared renderer for extruded interior blocks (Spec 028): textured top/front with the
 * original ground atlas, solid sides, and the overhead art as an overlay on top.
 */
export function InteriorBlocks3D({ map, atlas, segments, sideColor, name, castShadow }: Props) {
  const geom = useMemo(
    () => buildBlockGeometry(map.ground, map.width, segments, atlas),
    [map.ground, map.width, segments, atlas],
  )
  const overlay = useMemo(
    () => buildBlockGeometry(map.overhead ?? [], map.width, segments, atlas, 0.01),
    [map.overhead, map.width, segments, atlas],
  )
  useEffect(
    () => () => {
      geom.dispose()
      overlay.dispose()
    },
    [geom, overlay],
  )

  const { map: groundTex } = useAnimatedAtlasTexture(atlas.groundUrl, atlas, 'ground', {
    textureMode: 'original',
  })
  const { map: overheadTex } = useAnimatedAtlasTexture(atlas.overheadUrl, atlas, 'overhead')

  return (
    <group name={name}>
      <mesh geometry={geom} castShadow={castShadow} receiveShadow>
        <meshStandardMaterial attach="material-0" map={groundTex} roughness={0.85} metalness={0} />
        <meshStandardMaterial attach="material-1" color={sideColor} roughness={0.8} metalness={0} />
      </mesh>
      <mesh geometry={overlay} receiveShadow>
        <meshStandardMaterial
          attach="material-0"
          map={overheadTex}
          alphaTest={0.5}
          roughness={0.85}
          metalness={0}
        />
        <meshStandardMaterial attach="material-1" visible={false} />
      </mesh>
    </group>
  )
}
