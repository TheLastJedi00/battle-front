import type { MapData, MapObject, MapObjectKind, TilePos } from './types'

export const TILE_SIZE = 32

export type TiledObjectJson = {
  id: number
  name: string
  type?: string
  class?: string
  x: number
  y: number
  width: number
  height: number
}

export type TiledLayerJson = {
  type: 'tilelayer' | 'objectgroup' | string
  name: string
  data?: number[]
  objects?: TiledObjectJson[]
}

export type TiledMapJson = {
  width: number
  height: number
  tilewidth: number
  tileheight: number
  layers: TiledLayerJson[]
}

export function parseTiledMap(json: TiledMapJson): MapData {
  if (json.tilewidth !== TILE_SIZE || json.tileheight !== TILE_SIZE) {
    throw new Error(`Expected ${TILE_SIZE}x${TILE_SIZE} tiles, got ${json.tilewidth}x${json.tileheight}`)
  }

  const groundLayer = json.layers.find((l) => l.name === 'ground')
  if (!groundLayer || !groundLayer.data) {
    throw new Error('Missing required layer: ground')
  }

  const collisionLayer = json.layers.find((l) => l.name === 'collision')
  if (!collisionLayer || !collisionLayer.data) {
    throw new Error('Missing required layer: collision')
  }

  const objectsLayer = json.layers.find((l) => l.name === 'objects')
  if (!objectsLayer || !objectsLayer.objects) {
    throw new Error('Missing required layer: objects')
  }

  const ground = [...groundLayer.data]
  const blocked = collisionLayer.data.map((value) => value !== 0)
  const objects: MapObject[] = []
  let spawn: TilePos | null = null

  for (const raw of objectsLayer.objects) {
    const rawKind = raw.type || raw.class
    const x = Math.round(raw.x / TILE_SIZE)
    const y = Math.round(raw.y / TILE_SIZE)
    const w = Math.max(1, Math.round(raw.width / TILE_SIZE))
    const h = Math.max(1, Math.round(raw.height / TILE_SIZE))

    if (rawKind === 'spawn') {
      spawn = { x, y }
      continue
    }

    if (rawKind === 'building' || rawKind === 'tree') {
      const kind: MapObjectKind = rawKind
      objects.push({
        id: raw.id,
        kind,
        variant: raw.name,
        x,
        y,
        w,
        h,
      })

      for (let dy = 0; dy < h; dy++) {
        for (let dx = 0; dx < w; dx++) {
          const tx = x + dx
          const ty = y + dy
          if (tx >= 0 && tx < json.width && ty >= 0 && ty < json.height) {
            blocked[ty * json.width + tx] = true
          }
        }
      }
    }
  }

  if (!spawn) {
    throw new Error('Missing required spawn object in objects layer')
  }

  return {
    width: json.width,
    height: json.height,
    ground,
    blocked,
    objects,
    spawn,
  }
}
