import { footprintAnchor } from '../logic/coords'
import type { MapData } from '../logic/types'
import { loadSpriteTexture, type SpriteKey } from './assets'
import { SpriteObject } from './SpriteObject'

type WorldObjectsProps = {
  map: MapData
}

function EmissiveWindows({ widthTiles, heightTiles }: { widthTiles: number; heightTiles: number }) {
  const winW = widthTiles * 0.16
  const winH = heightTiles * 0.14
  const winY = heightTiles * (1 - 0.52) - winH / 2
  const leftX = -widthTiles / 2 + widthTiles * 0.16 + winW / 2
  const rightX = -widthTiles / 2 + widthTiles * 0.68 + winW / 2

  return (
    <>
      <mesh position={[leftX, winY, 0.01]}>
        <planeGeometry args={[winW, winH]} />
        <meshBasicMaterial color={[2.5, 2.0, 1.2]} toneMapped={false} />
      </mesh>
      <mesh position={[rightX, winY, 0.01]}>
        <planeGeometry args={[winW, winH]} />
        <meshBasicMaterial color={[2.5, 2.0, 1.2]} toneMapped={false} />
      </mesh>
    </>
  )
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
          >
            {obj.kind === 'building' && (
              <EmissiveWindows widthTiles={obj.w} heightTiles={heightTiles} />
            )}
          </SpriteObject>
        )
      })}
    </group>
  )
}
