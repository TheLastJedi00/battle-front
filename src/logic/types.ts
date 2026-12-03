import type { BehaviorConstants } from './behaviors'

export type Direction = 'up' | 'down' | 'left' | 'right'

export type MoveKind = 'none' | 'walk' | 'jump'

export type TilePos = {
  x: number
  y: number
}

export type MapObjectKind = 'building' | 'tree'

export type MapObject = {
  id: number
  kind: MapObjectKind
  variant: string
  x: number
  y: number
  w: number
  h: number
}

export type WarpPoint = {
  x: number
  y: number
  destMap: string
  destWarpId: number
}

export type NpcPlacement = {
  id: string
  x: number
  y: number
  elevation: number
  spriteKey: string
  facing: Direction
  widthTiles?: number
  heightTiles?: number
}

export type AtlasAnimation = {
  atlasIndex: number
  layer: 'ground' | 'overhead'
  frames: { x: number; y: number }[]
  intervalMs: number
}

export type MapAtlasInfo = {
  groundUrl: string
  overheadUrl: string
  animUrl?: string
  cols: number
  rows: number
  tilePx: number
  paddingPx: number
  animations: AtlasAnimation[]
}

export type ElevatedObjectWindow = {
  x: number
  y: number
  w: number
  h: number
}

export type ElevatedObject = {
  id: string
  spriteUrl: string
  x: number
  y: number
  w: number
  h: number
  heightTiles: number
  windows?: ElevatedObjectWindow[]
}

export type MapData = {
  width: number
  height: number
  tileSize?: number
  westWidth?: number
  ground: number[]
  overhead?: number[]
  blocked: boolean[]
  elevation?: number[]
  behaviors?: number[]
  terrainKinds?: number[]
  terrainHeights?: number[]
  behaviorConstants?: BehaviorConstants
  objects: MapObject[]
  warps?: WarpPoint[]
  npcs?: NpcPlacement[]
  atlas?: MapAtlasInfo
  elevatedObjects?: ElevatedObject[]
  spawn: TilePos
  spawnElevation?: number
}

export type PlayerGridState = {
  pos: TilePos
  facing: Direction
  elevation?: number
}
