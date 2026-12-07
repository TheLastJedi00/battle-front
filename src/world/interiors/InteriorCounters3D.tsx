import { useMemo } from 'react'
import type { MapData } from '../../logic/types'
import { InteriorBlocks3D } from './InteriorBlocks3D'

export type CounterPalette = {
  /** Thin finishing strip along the counter top edge. */
  trim: string
  /** Solid colour of the counter sides/back. */
  side: string
}

export const DEFAULT_COUNTER_PALETTE: CounterPalette = { trim: '#d9b45a', side: '#6b7a8f' }

const TRIM_HEIGHT = 0.04

/**
 * Spec 028: one counter renderer for every interior. Segments come from
 * `map.structure.counters` (MB_COUNTER tiles + manifest reception desks).
 */
export function InteriorCounters3D({
  map,
  palette = DEFAULT_COUNTER_PALETTE,
}: {
  map: MapData
  palette?: CounterPalette
}) {
  const counters = map.structure?.counters
  const trimBars = useMemo(
    () =>
      (counters ?? []).flatMap((seg) => {
        const members = new Set(seg.cells.map((c) => `${c.x},${c.y}`))
        return seg.cells
          .filter((c) => !members.has(`${c.x},${c.y + 1}`))
          .map((c) => ({ key: `${c.x}-${c.y}`, x: c.x, z: c.y, h: seg.height }))
      }),
    [counters],
  )
  if (!map.atlas || !counters || counters.length === 0) return null

  return (
    <group name="interior-counters-3d">
      <InteriorBlocks3D
        map={map}
        atlas={map.atlas}
        segments={counters}
        sideColor={palette.side}
        name="interior-counter-blocks"
        castShadow
      />
      {trimBars.map((t) => (
        <mesh key={t.key} position={[t.x + 0.5, t.h + TRIM_HEIGHT / 2 + 0.012, t.z + 0.97]}>
          <boxGeometry args={[1, TRIM_HEIGHT, 0.06]} />
          <meshStandardMaterial color={palette.trim} roughness={0.5} metalness={0.3} />
        </mesh>
      ))}
    </group>
  )
}
