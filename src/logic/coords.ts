import type { MapObject, TilePos } from './types'

export function tileToWorld(pos: TilePos): [number, number, number] {
  return [pos.x + 0.5, 0, pos.y + 0.5]
}

export function footprintAnchor(obj: MapObject): [number, number, number] {
  return [obj.x + obj.w / 2, 0, obj.y + obj.h]
}
