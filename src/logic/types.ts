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

export type BuildingKind =
  | 'reception-gate'
  | 'pokemon-center'
  | 'poke-mart'
  | 'battle-tower'
  | 'battle-dome'
  | 'battle-palace'
  | 'battle-arena'
  | 'battle-factory'
  | 'battle-pike'
  | 'battle-pyramid'
  | 'ranking-hall'
  | 'exchange-corner'
  | 'scotts-house'
  | 'lounge'
  | 'artisan-cave'

export type BuildingPalette = {
  roof: string
  roofLight: string
  roofDark: string
  wall: string
  wallShade: string
  trim: string
  accent: string
  dark: string
}

export type BuildingTexturesMeta = {
  facadeUrl?: string
  doorUrl?: string
  signUrl?: string
}

export type BuildingPlacement = {
  id: string
  kind: BuildingKind
  variant?: string
  x: number
  y: number
  w: number
  h: number
  doorX: number
  doorY: number
  baseY: number
  palette: BuildingPalette
  textures: BuildingTexturesMeta
  glbUrl?: string
}

export type PropKind =
  | 'palm-tree'
  | 'round-tree'
  | 'hedge'
  | 'round-bush'
  | 'potted-shrub'
  | 'small-rock'
  | 'rock-mound'
  | 'flower-patch'
  | 'flower-planter'
  | 'flag'
  | 'signpost'
  | 'bench'
  | 'entrance-arch'
  | 'arena-arch'
  | 'fence'

export type PropPlacement = {
  id: string
  kind: PropKind
  variant?: string
  x: number
  y: number
  w: number
  h: number
  baseY: number
  rotation?: number
  textureUrl?: string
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
  buildings?: BuildingPlacement[]
  props?: PropPlacement[]
  spawn: TilePos
  spawnElevation?: number
}

export type PlayerGridState = {
  pos: TilePos
  facing: Direction
  elevation?: number
}
