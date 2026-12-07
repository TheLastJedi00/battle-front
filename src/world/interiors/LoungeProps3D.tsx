import type { MapData } from '../../logic/types'

type Props = {
  map: MapData
}

/**
 * Bookshelves, the north banner and the corner plants are drawn from the original art by
 * InteriorWalls3D / InteriorFurniture3D (Spec 028); only the warm lighting stays here.
 */
export function LoungeProps3D({ map }: Props) {
  const cx = map.width / 2
  const cz = map.height / 2

  return (
    <group>
      {/* Warm club-lounge lighting */}
      <pointLight
        position={[cx, 3.2, cz]}
        intensity={4.6}
        distance={18}
        decay={1.4}
        color="#ffe6c4"
      />
    </group>
  )
}
