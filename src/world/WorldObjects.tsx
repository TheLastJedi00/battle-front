import { footprintAnchor } from '../logic/coords'
import type { MapData } from '../logic/types'
import { loadSpriteTexture, type SpriteKey } from './assets'
import { SpriteObject } from './SpriteObject'

type WorldObjectsProps = {
  map: MapData
}

export function WorldObjects({ map }: WorldObjectsProps) {
  return (
    <group>
      {map.objects.map((obj) => {
        const key = `${obj.kind}-${obj.variant}` as SpriteKey
        const texture = loadSpriteTexture(key)
        const heightTiles = obj.kind === 'building' ? 4 : 2
        const position = footprintAnchor(obj)

        return (
          <SpriteObject
            key={obj.id}
            texture={texture}
            widthTiles={obj.w}
            heightTiles={heightTiles}
            position={position}
          />
        )
      })}
    </group>
  )
}
