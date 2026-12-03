import type { MapData } from '../../logic/types'

function DojoBeam({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x + 0.5, 0, z + 0.5]}>
      <mesh position={[0, 1.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.38, 2.6, 0.38]} />
        <meshStandardMaterial color="#4a2e1f" roughness={0.82} />
      </mesh>
      <mesh position={[0, 1.9, 0.22]}>
        <boxGeometry args={[0.28, 0.9, 0.04]} />
        <meshStandardMaterial color="#c83530" roughness={0.7} />
      </mesh>
    </group>
  )
}

export function BattleArenaProps3D({ map }: { map: MapData }) {
  return (
    <group>
      <DojoBeam x={1} z={1} />
      <DojoBeam x={Math.max(2, map.width - 2)} z={1} />
      {map.id === 'MAP_BATTLE_FRONTIER_BATTLE_ARENA_BATTLE_ROOM' && (
        <>
          <DojoBeam x={4} z={2} />
          <DojoBeam x={11} z={2} />
          {/* Ceremonial dojo banner at northern wall */}
          <mesh position={[map.width / 2, 2.15, 0.14]} castShadow>
            <boxGeometry args={[3.4, 0.95, 0.12]} />
            <meshStandardMaterial color="#b82924" roughness={0.65} />
          </mesh>
        </>
      )}
    </group>
  )
}
