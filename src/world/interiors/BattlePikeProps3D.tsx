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

function PikeCurtainArch({ x, z, color }: { x: number; z: number; color: string }) {
  return (
    <group position={[x + 0.5, 0, z + 0.1]}>
      <mesh position={[-0.65, 1.15, 0]} castShadow>
        <boxGeometry args={[0.22, 2.3, 0.3]} />
        <meshStandardMaterial color="#482969" roughness={0.6} />
      </mesh>
      <mesh position={[0.65, 1.15, 0]} castShadow>
        <boxGeometry args={[0.22, 2.3, 0.3]} />
        <meshStandardMaterial color="#482969" roughness={0.6} />
      </mesh>
      <mesh position={[0, 2.2, 0]} castShadow>
        <boxGeometry args={[1.6, 0.28, 0.34]} />
        <meshStandardMaterial color="#d8ae42" roughness={0.45} metalness={0.25} />
      </mesh>
      {/* Hanging crimson/violet curtain drapes */}
      <mesh position={[-0.36, 1.45, 0.08]}>
        <boxGeometry args={[0.42, 1.3, 0.08]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      <mesh position={[0.36, 1.45, 0.08]}>
        <boxGeometry args={[0.42, 1.3, 0.08]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
    </group>
  )
}

export function BattlePikeProps3D({ map }: { map: MapData }) {
  const id = map.id ?? ''

  if (id === 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_THREE_PATH_ROOM') {
    return (
      <group>
        <PikeCurtainArch x={2} z={2} color="#a92652" />
        <PikeCurtainArch x={6} z={2} color="#8c2378" />
        <PikeCurtainArch x={10} z={2} color="#a92652" />
        <PikePillar x={0} z={5} />
        <PikePillar x={12} z={5} />
      </group>
    )
  }

  return (
    <group>
      <PikePillar x={0.5} z={1.5} />
      <PikePillar x={Math.max(1.5, map.width - 1.5)} z={1.5} />
    </group>
  )
}
