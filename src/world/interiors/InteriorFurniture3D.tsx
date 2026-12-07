import { useMemo } from 'react'
import type { MapData } from '../../logic/types'
import { InteriorBlocks3D } from './InteriorBlocks3D'
import { clampOccludingHeight } from './interiorStructureGeometry'

/**
 * Spec 028: every blocked piece of furniture of an interior (tables, shelves, PCs,
 * machines, plants…) is extruded with its original GBA art on top and front faces.
 */
export function InteriorFurniture3D({ map, sideColor }: { map: MapData; sideColor: string }) {
  const segments = useMemo(
    () => (map.structure ? clampOccludingHeight(map.structure, map.width, map.height) : []),
    [map.structure, map.width, map.height],
  )
  if (!map.atlas || segments.length === 0) return null
  return (
    <InteriorBlocks3D
      map={map}
      atlas={map.atlas}
      segments={segments}
      sideColor={sideColor}
      name="interior-furniture-3d"
      castShadow
    />
  )
}
