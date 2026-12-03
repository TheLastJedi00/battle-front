import { useMemo } from 'react'
import { MB_COUNTER } from '../../logic/behaviors'
import type { MapData } from '../../logic/types'

type BattleTowerProps3DProps = {
  map: MapData
}

function CounterBlock({ x, y }: { x: number; y: number }) {
  return (
    <group position={[x + 0.5, 0, y + 0.5]}>
      {/* Marble counter base */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.98, 0.84, 0.72]} />
        <meshStandardMaterial color="#d8e3ee" roughness={0.7} />
      </mesh>
      {/* Royal-blue front trim band */}
      <mesh position={[0, 0.44, 0.37]}>
        <boxGeometry args={[0.98, 0.22, 0.04]} />
        <meshStandardMaterial color="#2e67a8" roughness={0.55} />
      </mesh>
      {/* Polished marble tabletop */}
      <mesh position={[0, 0.88, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.02, 0.1, 0.84]} />
        <meshStandardMaterial color="#f5f8fc" roughness={0.45} />
      </mesh>
      {/* Gold accent edge */}
      <mesh position={[0, 0.84, 0.41]}>
        <boxGeometry args={[1.02, 0.04, 0.03]} />
        <meshStandardMaterial color="#e0ba54" roughness={0.4} metalness={0.35} />
      </mesh>
    </group>
  )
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

function ElevatorPortalFrame({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[-0.62, 1.15, 0]} castShadow>
        <boxGeometry args={[0.22, 2.3, 0.32]} />
        <meshStandardMaterial color="#58708a" roughness={0.45} metalness={0.4} />
      </mesh>
      <mesh position={[0.62, 1.15, 0]} castShadow>
        <boxGeometry args={[0.22, 2.3, 0.32]} />
        <meshStandardMaterial color="#58708a" roughness={0.45} metalness={0.4} />
      </mesh>
      <mesh position={[0, 2.24, 0]} castShadow>
        <boxGeometry args={[1.46, 0.24, 0.36]} />
        <meshStandardMaterial color="#3c5570" roughness={0.45} metalness={0.4} />
      </mesh>
      <mesh position={[0, 2.24, 0.19]}>
        <boxGeometry args={[0.52, 0.1, 0.04]} />
        <meshStandardMaterial
          color="#ffe07a"
          emissive="#ffca45"
          emissiveIntensity={1.25}
          toneMapped={false}
        />
      </mesh>
    </group>
  )
}

export function BattleTowerProps3D({ map }: BattleTowerProps3DProps) {
  const counterTiles = useMemo(() => {
    const tiles: { x: number; y: number }[] = []
    if (!map.behaviors) return tiles
    const mbCounter = map.behaviorConstants?.MB_COUNTER ?? MB_COUNTER
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        if (map.behaviors[y * map.width + x] === mbCounter) {
          tiles.push({ x, y })
        }
      }
    }
    return tiles
  }, [map])

  const id = map.id ?? ''

  return (
    <group>
      {/* 3D marble reception counters generated automatically from MB_COUNTER tiles */}
      {counterTiles.map((t) => (
        <CounterBlock key={`counter-${t.x}-${t.y}`} x={t.x} y={t.y} />
      ))}

      {id === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY' && (
        <>
          <MarblePillar x={0.6} z={2.5} />
          <MarblePillar x={24.4} z={2.5} />
          <MarblePillar x={0.6} z={8.5} />
          <MarblePillar x={24.4} z={8.5} />
          <ElevatorPortalFrame x={6.5} z={0.35} />
        </>
      )}

      {id === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_ELEVATOR' && (
        <group>
          {/* Glowing ceiling strip inside elevator cabin */}
          <mesh position={[2.5, 2.52, 2.0]}>
            <boxGeometry args={[3.2, 0.08, 0.25]} />
            <meshStandardMaterial
              color="#b6e2ff"
              emissive="#64b8ff"
              emissiveIntensity={1.3}
              toneMapped={false}
            />
          </mesh>
        </group>
      )}

      {(id === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_CORRIDOR' ||
        id === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_CORRIDOR') && (
        <>
          <ElevatorPortalFrame x={1.5} z={0.35} />
          <ElevatorPortalFrame x={7.5} z={0.35} />
          <ElevatorPortalFrame x={14.5} z={0.35} />
          <MarblePillar x={4.5} z={0.6} height={2.3} />
          <MarblePillar x={11.5} z={0.6} height={2.3} />
        </>
      )}

      {id === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_PARTNER_ROOM' && (
        <>
          <ElevatorPortalFrame x={10.5} z={0.35} />
          <MarblePillar x={1.5} z={3.5} />
          <MarblePillar x={19.5} z={3.5} />
          <MarblePillar x={1.5} z={13.5} />
          <MarblePillar x={19.5} z={13.5} />
        </>
      )}

      {(id === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_BATTLE_ROOM' ||
        id === 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_BATTLE_ROOM') && (
        <>
          <ElevatorPortalFrame x={5.0} z={0.35} />
          <ArenaBeaconPillar x={0.7} z={1.5} />
          <ArenaBeaconPillar x={9.3} z={1.5} />
          <ArenaBeaconPillar x={0.7} z={7.5} />
          <ArenaBeaconPillar x={9.3} z={7.5} />
        </>
      )}
    </group>
  )
}
