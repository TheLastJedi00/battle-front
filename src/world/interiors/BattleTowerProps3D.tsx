import type { MapData } from '../../logic/types'

type BattleTowerProps3DProps = {
  map: MapData
}

function MarblePillar({ x, z, height = 2.5 }: { x: number; z: number; height?: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.74, 0.28, 0.74]} />
        <meshStandardMaterial color="#b4c4d4" roughness={0.7} />
      </mesh>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.26, 0.29, height, 8]} />
        <meshStandardMaterial color="#e6eef5" roughness={0.65} />
      </mesh>
      <mesh position={[0, height - 0.1, 0]} castShadow>
        <boxGeometry args={[0.7, 0.2, 0.7]} />
        <meshStandardMaterial color="#c9a94e" roughness={0.45} metalness={0.25} />
      </mesh>
    </group>
  )
}

function ArenaBeaconPillar({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.55, 1.8, 0.55]} />
        <meshStandardMaterial color="#2b4564" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.92, 0]}>
        <boxGeometry args={[0.42, 0.22, 0.42]} />
        <meshStandardMaterial
          color="#78c4ff"
          emissive="#4da8ff"
          emissiveIntensity={1.5}
          toneMapped={false}
        />
      </mesh>
    </group>
  )
}

export function BattleTowerProps3D({ map }: BattleTowerProps3DProps) {
  const id = map.id ?? ''

  return (
    <group>
      {/* Reception counters are rendered by InteriorCounters3D (Spec 028) */}
      {id === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY' && (
        <>
          <MarblePillar x={0.6} z={2.5} />
          <MarblePillar x={24.4} z={2.5} />
          <MarblePillar x={0.6} z={8.5} />
          <MarblePillar x={24.4} z={8.5} />
        </>
      )}

      {id === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_PARTNER_ROOM' && (
        <>
          <MarblePillar x={1.5} z={3.5} />
          <MarblePillar x={19.5} z={3.5} />
          <MarblePillar x={1.5} z={13.5} />
          <MarblePillar x={19.5} z={13.5} />
        </>
      )}

      {(id === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_BATTLE_ROOM' ||
        id === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_BATTLE_ROOM') && (
        <>
          <ArenaBeaconPillar x={0.7} z={7.5} />
          <ArenaBeaconPillar x={9.3} z={7.5} />
        </>
      )}
    </group>
  )
}
