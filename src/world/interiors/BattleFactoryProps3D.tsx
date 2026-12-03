import type { MapData } from '../../logic/types'

function LabCapsule({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x + 0.5, 0, z + 0.5]}>
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.36, 0.6, 8]} />
        <meshStandardMaterial color="#3c5266" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, 1.35, 0]}>
        <cylinderGeometry args={[0.26, 0.26, 1.5, 10]} />
        <meshStandardMaterial
          color="#5cf2db"
          emissive="#19c8b4"
          emissiveIntensity={1.1}
          transparent
          opacity={0.78}
        />
      </mesh>
      <mesh position={[0, 2.2, 0]} castShadow>
        <cylinderGeometry args={[0.34, 0.34, 0.22, 8]} />
        <meshStandardMaterial color="#3c5266" roughness={0.5} metalness={0.4} />
      </mesh>
    </group>
  )
}

export function BattleFactoryProps3D({ map }: { map: MapData }) {
  const id = map.id ?? ''
  return (
    <group>
      <LabCapsule x={0.5} z={1} />
      <LabCapsule x={Math.max(2, map.width - 1.5)} z={1} />
      {id === 'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_PRE_BATTLE_ROOM' && (
        <>
          <LabCapsule x={4} z={2} />
          <LabCapsule x={map.width - 5} z={2} />
        </>
      )}
      {id === 'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_BATTLE_ROOM' && (
        <>
          <LabCapsule x={1} z={9} />
          <LabCapsule x={map.width - 2} z={9} />
        </>
      )}
    </group>
  )
}
