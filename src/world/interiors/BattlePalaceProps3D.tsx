import type { MapData } from '../../logic/types'

function LacquerPillar({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x + 0.5, 0, z + 0.5]}>
      <mesh position={[0, 1.3, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.22, 0.24, 2.6, 8]} />
        <meshStandardMaterial color="#8c2620" roughness={0.52} />
      </mesh>
      <mesh position={[0, 2.48, 0]}>
        <boxGeometry args={[0.62, 0.16, 0.62]} />
        <meshStandardMaterial color="#e0b949" roughness={0.42} metalness={0.25} />
      </mesh>
    </group>
  )
}

function PaperLantern({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x + 0.5, 0, z + 0.5]}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.18, 1.0, 6]} />
        <meshStandardMaterial color="#5c4230" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.15, 0]}>
        <boxGeometry args={[0.32, 0.42, 0.32]} />
        <meshStandardMaterial color="#ffefc2" emissive="#ffb74d" emissiveIntensity={1.25} />
      </mesh>
    </group>
  )
}

export function BattlePalaceProps3D({ map }: { map: MapData }) {
  // Lobby/corridor pillars sat on wall rows now drawn by InteriorWalls3D (Spec 028)
  if (map.id !== 'MAP_BATTLE_FRONTIER_BATTLE_PALACE_BATTLE_ROOM') return null
  return (
    <group>
      <LacquerPillar x={1} z={1} />
      <LacquerPillar x={Math.max(2, map.width - 2)} z={1} />
      <PaperLantern x={3} z={3} />
      <PaperLantern x={Math.max(4, map.width - 4)} z={3} />
    </group>
  )
}
