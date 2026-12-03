import { useMemo } from 'react'
import { MB_COUNTER } from '../../logic/behaviors'
import type { MapData } from '../../logic/types'

export function ReceptionGateProps3D({ map }: { map: MapData }) {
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

  return (
    <group>
      {counterTiles.map((c) => (
        <group key={`rg-${c.x}-${c.y}`} position={[c.x + 0.5, 0, c.y + 0.5]}>
          <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.95, 0.68, 0.95]} />
            <meshStandardMaterial color="#dde6f0" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.71, 0]}>
            <boxGeometry args={[1.0, 0.08, 1.0]} />
            <meshStandardMaterial color="#2f669f" roughness={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
