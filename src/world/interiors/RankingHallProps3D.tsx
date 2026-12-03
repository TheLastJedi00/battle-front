import type { MapData } from '../../logic/types'

export function RankingHallProps3D({ map }: { map: MapData }) {
  return (
    <group>
      {(map.signs ?? []).map((sign) => (
        <group key={sign.id} position={[sign.x + 0.5, 0, sign.y + 0.5]}>
          <mesh position={[0, 0.95, 0]} castShadow>
            <boxGeometry args={[0.92, 1.15, 0.24]} />
            <meshStandardMaterial color="#d4aa42" roughness={0.38} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.95, 0.13]}>
            <boxGeometry args={[0.74, 0.88, 0.04]} />
            <meshStandardMaterial color="#21385c" roughness={0.45} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
