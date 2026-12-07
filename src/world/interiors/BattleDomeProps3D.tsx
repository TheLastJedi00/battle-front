import type { MapData } from '../../logic/types'

type BattleDomeProps3DProps = {
  map: MapData
}

function StadiumPillar({
  x,
  z,
  height = 2.55,
  accent = '#3b82d6',
}: {
  x: number
  z: number
  height?: number
  accent?: string
}) {
  return (
    <group position={[x + 0.5, 0, z + 0.5]}>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.24, 0.28, height, 8]} />
        <meshStandardMaterial color="#dce6f2" roughness={0.65} />
      </mesh>
      <mesh position={[0, height - 0.14, 0]}>
        <cylinderGeometry args={[0.29, 0.29, 0.14, 8]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={0.45}
          roughness={0.3}
        />
      </mesh>
    </group>
  )
}

export function BattleDomeProps3D({ map }: BattleDomeProps3DProps) {
  const id = map.id ?? ''

  return (
    <group>
      {id === 'MAP_BATTLE_FRONTIER_BATTLE_DOME_LOBBY' && (
        <>
          <StadiumPillar x={1} z={12} />
          <StadiumPillar x={21} z={12} />
        </>
      )}

      {id === 'MAP_BATTLE_FRONTIER_BATTLE_DOME_PRE_BATTLE_ROOM' && (
        <>
          <StadiumPillar x={map.width - 1.6} z={0.6} height={2.4} accent="#e8be4a" />
        </>
      )}

      {id === 'MAP_BATTLE_FRONTIER_BATTLE_DOME_BATTLE_ROOM' && (
        <>
          {/* Stadium corner floodlight pylons with selective bloom */}
          <StadiumPillar x={1} z={8.2} height={2.5} accent="#ffd45c" />
          <StadiumPillar x={map.width - 2} z={8.2} height={2.5} accent="#ffd45c" />
          <pointLight
            position={[map.width / 2, 5.2, 5.5]}
            intensity={10}
            distance={24}
            color="#fff7e2"
          />
        </>
      )}
    </group>
  )
}
