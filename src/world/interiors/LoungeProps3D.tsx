import type { MapData } from '../../logic/types'

type Props = {
  map: MapData
}

export function LoungeProps3D({ map }: Props) {
  const cx = map.width / 2
  const cz = map.height / 2
  const isWide = map.width >= 12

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

      {/* North wall bookshelf units */}
      {(isWide ? [1.8, cx, map.width - 1.8] : [1.8, map.width - 1.8]).map((x, idx) => (
        <group key={idx} position={[x, 0, 1.2]}>
          <mesh position={[0, 0.92, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.6, 1.84, 0.54]} />
            <meshStandardMaterial color="#6b4423" roughness={0.78} />
          </mesh>
          <mesh position={[0, 1.32, 0.28]}>
            <boxGeometry args={[1.32, 0.24, 0.08]} />
            <meshStandardMaterial color="#3b82f6" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.9, 0.28]}>
            <boxGeometry args={[1.32, 0.24, 0.08]} />
            <meshStandardMaterial color="#eab308" roughness={0.6} />
          </mesh>
        </group>
      ))}

      {/* Framed Battle Frontier banner / artwork on north wall */}
      <group position={[cx, 1.55, 0.35]}>
        <mesh castShadow>
          <boxGeometry args={[1.7, 1.05, 0.1]} />
          <meshStandardMaterial color="#b48a3c" metalness={0.4} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.06]}>
          <planeGeometry args={[1.45, 0.82]} />
          <meshStandardMaterial color="#1e3a5f" roughness={0.65} />
        </mesh>
      </group>

      {/* Corner potted plants at south corners */}
      {[
        [0.5, map.height - 0.5],
        [map.width - 0.5, map.height - 0.5],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.24, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.18, 0.48, 8]} />
            <meshStandardMaterial color="#a16207" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.68, 0]} castShadow>
            <dodecahedronGeometry args={[0.35, 0]} />
            <meshStandardMaterial color="#2e7d47" roughness={0.75} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
