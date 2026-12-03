import { useEffect, useMemo } from 'react'
import { tileToWorld } from '../logic/coords'
import { frameFor } from '../logic/spriteFrames'
import type { MapData, NpcPlacement } from '../logic/types'
import { createExternalSpriteSheetTexture } from './assets'
import { SpriteObject } from './SpriteObject'

function StaticNpc({ npc }: { npc: NpcPlacement }) {
  const texture = useMemo(() => {
    const tex = createExternalSpriteSheetTexture(
      `/sprites/pokeemerald/${npc.spriteKey}.png`,
      3,
      4,
      'player',
    )
    const { col, row } = frameFor(npc.facing, false, 0)
    tex.offset.set(col / 3, 1 - (row + 1) / 4)
    return tex
  }, [npc.spriteKey, npc.facing])

  useEffect(() => {
    return () => {
      texture.dispose()
    }
  }, [texture])

  const position = tileToWorld({ x: npc.x, y: npc.y })
  const widthTiles = npc.widthTiles ?? 1
  const heightTiles = npc.heightTiles ?? 2

  return (
    <SpriteObject
      texture={texture}
      widthTiles={widthTiles}
      heightTiles={heightTiles}
      position={position}
    />
  )
}

type NpcsProps = {
  map: MapData
}

export function Npcs({ map }: NpcsProps) {
  if (!map.npcs || map.npcs.length === 0) return null
  return (
    <group>
      {map.npcs.map((npc) => (
        <StaticNpc key={npc.id} npc={npc} />
      ))}
    </group>
  )
}
