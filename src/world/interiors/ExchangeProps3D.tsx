import { useMemo } from 'react'
import { MB_COUNTER } from '../../logic/behaviors'
import type { MapData } from '../../logic/types'

export function ExchangeProps3D({ map }: { map: MapData }) {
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
        <group key={`ec-${c.x}-${c.y}`} position={[c.x + 0.5, 0, c.y + 0.5]}>
          <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.96, 0.68, 0.86]} />
            <meshStandardMaterial color="#f0e6d2" roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.71, 0]} castShadow>
            <boxGeometry args={[1.0, 0.08, 0.92]} />
            <meshStandardMaterial color="#c99a32" roughness={0.38} metalness={0.28} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
