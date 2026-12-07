import type { MapData } from '../../logic/types'

type Props = {
  map: MapData
}

/**
 * Bookshelf, TV, dresser and plants are drawn from the original art by
 * InteriorWalls3D / InteriorFurniture3D (Spec 028); only the lighting stays here.
 */
export function ScottsHouseProps3D({ map }: Props) {
  const cx = map.width / 2
  const cz = map.height / 2

  return (
    <group>
      {/* Warm residential ceiling lamp */}
      <pointLight
        position={[cx, 3.1, cz]}
        intensity={4.5}
        distance={14}
        decay={1.4}
        color="#ffdcb0"
      />
    </group>
  )
}
