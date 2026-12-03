import { useVisualControls } from '../debug/visualControls'
import { footprintAnchor } from '../logic/coords'
import type { ElevatedObject, MapData } from '../logic/types'
import { loadExternalSpriteTexture, loadSpriteTexture, type SpriteKey } from './assets'
import { BuildingAnchor } from './buildings/BuildingAnchor'
import { WorldProps } from './props/WorldProps'
import { SpriteObject } from './SpriteObject'

type WorldObjectsProps = {
  map: MapData
}

function LegacyEmissiveWindows({
  widthTiles,
  heightTiles,
}: {
  widthTiles: number
  heightTiles: number
}) {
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

function ElevatedFacade({ obj }: { obj: ElevatedObject }) {
  const texture = loadExternalSpriteTexture(obj.spriteUrl, 'building-facility-a')
  const position = footprintAnchor({
    id: 0,
    kind: 'building',
    variant: obj.id,
    x: obj.x,
    y: obj.y,
    w: obj.w,
    h: obj.h,
  })

  return (
    <SpriteObject
      texture={texture}
      widthTiles={obj.w}
      heightTiles={obj.heightTiles}
      position={position}
    >
      {obj.windows?.map((win, i) => (
        <mesh key={i} position={[win.x, win.y, 0.02]}>
          <planeGeometry args={[win.w, win.h]} />
          <meshBasicMaterial color={[2.5, 2.0, 1.2]} toneMapped={false} />
        </mesh>
      ))}
    </SpriteObject>
  )
}

export function WorldObjects({ map }: WorldObjectsProps) {
  const { terrainRelief, normalStrength, buildings3D, buildingScaleY, props3D, windStrength } =
    useVisualControls()

  return (
    <group>
      {buildings3D &&
        map.buildings?.map((building) => (
          <BuildingAnchor
            key={building.id}
            building={building}
            terrainRelief={terrainRelief}
            normalStrength={normalStrength}
            buildingScaleY={buildingScaleY}
          />
        ))}
      {props3D && map.props && map.props.length > 0 && (
        <WorldProps
          props={map.props}
          terrainRelief={terrainRelief}
          normalStrength={normalStrength}
          windStrength={windStrength}
        />
      )}
      {map.elevatedObjects?.map((obj) => (
        <ElevatedFacade key={obj.id} obj={obj} />
      ))}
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
              <LegacyEmissiveWindows widthTiles={obj.w} heightTiles={heightTiles} />
            )}
          </SpriteObject>
        )
      })}
    </group>
  )
}
