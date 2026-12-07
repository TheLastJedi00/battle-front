import { useEffect, useMemo } from 'react'
import type { MapAtlasInfo, MapData } from '../../logic/types'
import { useAnimatedAtlasTexture } from '../useAnimatedAtlasTexture'
import {
  buildWallCapGeometry,
  buildWallFacadeGeometry,
  findWallFacades,
} from './interiorStructureGeometry'

type Props = {
  map: MapData
}

function WallFacades({ map, atlas }: { map: MapData; atlas: MapAtlasInfo }) {
  const structure = map.structure!
  const facades = useMemo(
    () => findWallFacades(structure, map.width, map.height),
    [structure, map.width, map.height],
  )

  const groundGeom = useMemo(
    () => buildWallFacadeGeometry(map.ground, map.width, facades, atlas),
    [map.ground, map.width, facades, atlas],
  )
  const overheadGeom = useMemo(
    () => buildWallFacadeGeometry(map.overhead ?? [], map.width, facades, atlas, 0.01),
    [map.overhead, map.width, facades, atlas],
  )
  const capGeom = useMemo(() => buildWallCapGeometry(facades, 0.3), [facades])

  useEffect(
    () => () => {
      groundGeom.dispose()
      overheadGeom.dispose()
      capGeom.dispose()
    },
    [groundGeom, overheadGeom, capGeom],
  )

  const { map: groundTex } = useAnimatedAtlasTexture(atlas.groundUrl, atlas, 'ground', {
    textureMode: 'original',
  })
  const { map: overheadTex } = useAnimatedAtlasTexture(atlas.overheadUrl, atlas, 'overhead')

  return (
    <group name="interior-walls-3d">
      <mesh geometry={groundGeom} receiveShadow>
        <meshStandardMaterial map={groundTex} roughness={0.9} metalness={0} />
      </mesh>
      <mesh geometry={overheadGeom} receiveShadow>
        <meshStandardMaterial map={overheadTex} alphaTest={0.5} roughness={0.9} metalness={0} />
      </mesh>
      <mesh geometry={capGeom}>
        <meshStandardMaterial color="#1b2433" roughness={0.95} />
      </mesh>
    </group>
  )
}

/** Spec 028: back/interior walls of an interior stand up as facades with the original GBA art. */
export function InteriorWalls3D({ map }: Props) {
  if (!map.structure || !map.atlas) return null
  return <WallFacades map={map} atlas={map.atlas} />
}
