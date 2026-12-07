import type { MapData } from '../../logic/types'

function PikePillar({ x, z, height = 2.55 }: { x: number; z: number; height?: number }) {
  return (
    <group position={[x + 0.5, 0, z + 0.5]}>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.24, 0.28, height, 8]} />
        <meshStandardMaterial color="#3c2654" roughness={0.65} />
      </mesh>
      <mesh position={[0, height * 0.65, 0]}>
        <cylinderGeometry args={[0.29, 0.29, 0.14, 8]} />
        <meshStandardMaterial color="#e0b949" emissive="#c49520" emissiveIntensity={0.35} />
      </mesh>
    </group>
  )
}

export function BattlePikeProps3D({ map }: { map: MapData }) {
  // Curtain arches and wall-row pillars were dropped: InteriorWalls3D draws the
  // original curtains (Spec 028). Only the free-standing floor pillars remain.
  if (map.id !== 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_THREE_PATH_ROOM') return null
  return (
    <group>
      <PikePillar x={0} z={5} />
      <PikePillar x={12} z={5} />
    </group>
  )
}
