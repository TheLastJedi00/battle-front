import { useMemo } from 'react'
import { MB_COUNTER } from '../../logic/behaviors'
import type { MapData } from '../../logic/types'

type BattleDomeProps3DProps = {
  map: MapData
}

function DomeCounterBlock({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x + 0.5, 0, z + 0.5]}>
      <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.98, 0.68, 0.88]} />
        <meshStandardMaterial color="#e4ecf7" roughness={0.62} />
      </mesh>
      <mesh position={[0, 0.71, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.02, 0.08, 0.94]} />
        <meshStandardMaterial color="#2f66b0" roughness={0.42} metalness={0.18} />
      </mesh>
      <mesh position={[0, 0.54, 0.45]}>
        <boxGeometry args={[0.98, 0.09, 0.03]} />
        <meshStandardMaterial color="#e5bf4c" roughness={0.35} metalness={0.3} />
      </mesh>
    </group>
  )
}

function StadiumPillar({ x, z, height = 2.55, accent = '#3b82d6' }: { x: number; z: number; height?: number; accent?: string }) {
  return (
    <group position={[x + 0.5, 0, z + 0.5]}>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.24, 0.28, height, 8]} />
        <meshStandardMaterial color="#dce6f2" roughness={0.65} />
      </mesh>
      <mesh position={[0, height - 0.14, 0]}>
        <cylinderGeometry args={[0.29, 0.29, 0.14, 8]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.45} roughness={0.3} />
      </mesh>
    </group>
  )
}

export function BattleDomeProps3D({ map }: BattleDomeProps3DProps) {
  const id = map.id ?? ''

  const counterTiles = useMemo(() => {
    const out: { x: number; y: number }[] = []
    if (!map.behaviors) return out
    const mbCounter = map.behaviorConstants?.MB_COUNTER ?? MB_COUNTER
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        if (map.behaviors[y * map.width + x] === mbCounter) {
          out.push({ x, y })
        }
      }
    }
    return out
  }, [map])

  const corridorLights = useMemo(() => {
    if (id !== 'MAP_BATTLE_FRONTIER_BATTLE_DOME_CORRIDOR') return []
    const xs: number[] = []
    for (let x = 4; x < map.width - 3; x += 6) xs.push(x)
    return xs
  }, [id, map.width])

  return (
    <group>
      {counterTiles.map((c) => (
        <DomeCounterBlock key={`dc-${c.x}-${c.y}`} x={c.x} z={c.y} />
      ))}

      {id === 'MAP_BATTLE_FRONTIER_BATTLE_DOME_LOBBY' && (
        <>
          <StadiumPillar x={1} z={3} />
          <StadiumPillar x={21} z={3} />
          <StadiumPillar x={1} z={12} />
          <StadiumPillar x={21} z={12} />
          {/* Overhead stadium scoreboard banner */}
          <mesh position={[map.width / 2, 2.25, 0.12]} castShadow>
            <boxGeometry args={[7.4, 0.85, 0.22]} />
            <meshStandardMaterial color="#182c4c" roughness={0.45} metalness={0.35} />
          </mesh>
          <mesh position={[map.width / 2, 2.25, 0.25]}>
            <boxGeometry args={[6.8, 0.45, 0.04]} />
            <meshStandardMaterial color="#67c2ff" emissive="#42a5f5" emissiveIntensity={1.15} />
          </mesh>
        </>
      )}

      {id === 'MAP_BATTLE_FRONTIER_BATTLE_DOME_CORRIDOR' && (
        <>
          {corridorLights.map((x) => (
            <group key={`cl-${x}`} position={[x + 0.5, 0, 0.35]}>
              <StadiumPillar x={0} z={0} height={2.45} accent="#5eb8ff" />
            </group>
          ))}
        </>
      )}

      {id === 'MAP_BATTLE_FRONTIER_BATTLE_DOME_PRE_BATTLE_ROOM' && (
        <>
          <StadiumPillar x={0.6} z={0.6} height={2.4} accent="#e8be4a" />
          <StadiumPillar x={map.width - 1.6} z={0.6} height={2.4} accent="#e8be4a" />
        </>
      )}

      {id === 'MAP_BATTLE_FRONTIER_BATTLE_DOME_BATTLE_ROOM' && (
        <>
          {/* Stepped northern spectator grandstands behind audience rows */}
          <mesh position={[map.width / 2, 0.45, 0.5]} receiveShadow castShadow>
            <boxGeometry args={[map.width - 1.2, 0.9, 0.85]} />
            <meshStandardMaterial color="#253b5e" roughness={0.78} />
          </mesh>
          {/* Stadium corner floodlight pylons with selective bloom */}
          <StadiumPillar x={1} z={3.2} height={2.6} accent="#67d1ff" />
          <StadiumPillar x={map.width - 2} z={3.2} height={2.6} accent="#67d1ff" />
          <StadiumPillar x={1} z={8.2} height={2.5} accent="#ffd45c" />
          <StadiumPillar x={map.width - 2} z={8.2} height={2.5} accent="#ffd45c" />
          <pointLight position={[map.width / 2, 5.2, 5.5]} intensity={10} distance={24} color="#fff7e2" />
        </>
      )}
    </group>
  )
}
