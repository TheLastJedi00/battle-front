import type { MapData } from '../../logic/types'

type Props = {
  map: MapData
}

export function ScottsHouseProps3D({ map }: Props) {
  const cx = map.width / 2
  const cz = map.height / 2

  return (
    <group>
      {/* Warm residential ceiling lamp */}
      <pointLight
        position={[cx, 3.1, cz]}
        intensity={4.5}
        distance={14}
        decay={1.4}
        color="#ffdcb0"
      />

      {/* Wooden bookshelf / Frontier trophy cabinet along north wall */}
      <group position={[1.2, 0, 1.05]}>
        <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 1.8, 0.52]} />
          <meshStandardMaterial color="#6e4728" roughness={0.78} />
        </mesh>
        {/* Silver & Gold Frontier trophy plaques */}
        <mesh position={[-0.38, 1.32, 0.28]}>
          <boxGeometry args={[0.32, 0.24, 0.08]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.65} roughness={0.25} />
        </mesh>
        <mesh position={[0.38, 1.32, 0.28]}>
          <boxGeometry args={[0.32, 0.24, 0.08]} />
          <meshStandardMaterial color="#f0c858" metalness={0.7} roughness={0.22} />
        </mesh>
      </group>

      {/* Retro CRT TV & cabinet on north-right */}
      <group position={[4.5, 0, 1.1]}>
        <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.1, 0.7, 0.56]} />
          <meshStandardMaterial color="#583a22" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.95, 0.02]} castShadow>
          <boxGeometry args={[0.88, 0.62, 0.52]} />
          <meshStandardMaterial color="#3b4454" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.96, 0.29]}>
          <planeGeometry args={[0.68, 0.44]} />
          <meshStandardMaterial
            color="#7dd3fc"
            emissive="#38bdf8"
            emissiveIntensity={0.35}
            roughness={0.25}
          />
        </mesh>
      </group>

      {/* Side wooden dresser at blocked tile (5, 5) */}
      <mesh position={[5.5, 0.5, 5.5]} castShadow receiveShadow>
        <boxGeometry args={[0.82, 1.0, 0.82]} />
        <meshStandardMaterial color="#7b5230" roughness={0.76} />
      </mesh>

      {/* Cozy potted plants at south corners (0,7) & (5,7) */}
      {[
        [0.5, 7.5],
        [5.5, 7.5],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.24, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.18, 0.48, 8]} />
            <meshStandardMaterial color="#b45309" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.68, 0]} castShadow>
            <dodecahedronGeometry args={[0.34, 0]} />
            <meshStandardMaterial color="#2f7d4a" roughness={0.75} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
