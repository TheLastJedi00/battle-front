import { useEffect, useMemo } from 'react'
import { useVisualControls } from '../debug/visualControls'
import { tileToWorld } from '../logic/coords'
import { frameFor } from '../logic/spriteFrames'
import { getEffectiveTileHeight } from '../logic/terrainRelief'
import type { MapData, NpcPlacement } from '../logic/types'
import { createExternalSpriteSheetTexture } from './assets'
import { SpriteObject } from './SpriteObject'

function StaticNpc({
  npc,
  yHeight,
}: {
  npc: NpcPlacement
  yHeight: number
}) {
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

  const [wx, , wz] = tileToWorld({ x: npc.x, y: npc.y })
  const widthTiles = npc.widthTiles ?? 1
  const heightTiles = npc.heightTiles ?? 2

  return (
    <SpriteObject
      texture={texture}
      widthTiles={widthTiles}
      heightTiles={heightTiles}
      position={[wx, yHeight, wz]}
    />
  )
}

type NpcsProps = {
  map: MapData
}

export function Npcs({ map }: NpcsProps) {
  const { terrainRelief, buildingRelief } = useVisualControls()

  if (!map.npcs || map.npcs.length === 0) return null
  return (
    <group>
      {map.npcs.map((npc) => {
        const yHeight = getEffectiveTileHeight(
          map.terrainHeights,
          map.terrainKinds,
          map.width,
          npc.x,
          npc.y,
          terrainRelief,
          buildingRelief,
        )
        return <StaticNpc key={npc.id} npc={npc} yHeight={yHeight} />
      })}
    </group>
  )
}
