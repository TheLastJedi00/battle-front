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

export type NpcMovementType =
  | 'MOVEMENT_TYPE_FACE_UP'
  | 'MOVEMENT_TYPE_FACE_DOWN'
  | 'MOVEMENT_TYPE_FACE_LEFT'
  | 'MOVEMENT_TYPE_FACE_RIGHT'
  | 'MOVEMENT_TYPE_LOOK_AROUND'
  | 'MOVEMENT_TYPE_FACE_UP_AND_LEFT'
  | 'MOVEMENT_TYPE_FACE_DOWN_AND_LEFT'
  | 'MOVEMENT_TYPE_FACE_DOWN_AND_RIGHT'
  | 'MOVEMENT_TYPE_ROTATE_CLOCKWISE'
  | 'MOVEMENT_TYPE_ROTATE_COUNTERCLOCKWISE'
  | 'MOVEMENT_TYPE_WANDER_AROUND'
  | 'MOVEMENT_TYPE_WANDER_UP_AND_DOWN'
  | 'MOVEMENT_TYPE_WANDER_LEFT_AND_RIGHT'
  | 'MOVEMENT_TYPE_WALK_LEFT_AND_RIGHT'
  | 'MOVEMENT_TYPE_WALK_RIGHT_AND_LEFT'
  | 'MOVEMENT_TYPE_WALK_DOWN_AND_UP'
  | 'MOVEMENT_TYPE_WALK_SEQUENCE_DOWN_RIGHT_UP_LEFT'
  | (string & {})

export type NpcPlacement = {
  id: string
  x: number
  y: number
  elevation: number
  spriteKey: string
  facing: Direction
  widthTiles?: number
  heightTiles?: number
  movementType?: NpcMovementType
  movementRangeX?: number
  movementRangeY?: number
  scriptId?: string
  flag?: string
}

export type SignPlacement = {
  id: string
  x: number
  y: number
  scriptId: string
}

export type DialogueScriptMeta = {
  facePlayer: boolean
  textLabels: string[]
}

export type DialogueDatabase = {
  texts: Record<string, string[][]>
  scripts: Record<string, DialogueScriptMeta>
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

export type MapKind = 'exterior' | 'interior'

export type CoordEvent = {
  x: number
  y: number
  elevation: number
  scriptId: string
}

export type InteriorCellKind = 'floor' | 'wall' | 'counter' | 'furniture' | 'void'

export type FurnitureKind =
  | 'table'
  | 'shelf'
  | 'machine'
  | 'pc'
  | 'plant'
  | 'statue'
  | 'pillar'
  | 'generic'

export const FURNITURE_DEFAULT_HEIGHT: Record<FurnitureKind, number> = {
  table: 0.6,
  shelf: 1.6,
  machine: 1.2,
  pc: 1.0,
  plant: 0.9,
  statue: 1.4,
  pillar: 2.4,
  generic: 0.75,
}

export type InteriorFurniture = {
  id: string
  kind: FurnitureKind
  height: number
  cells: TilePos[]
  minX: number
  minY: number
  maxX: number
  maxY: number
}

export type InteriorCounterSegment = {
  cells: TilePos[]
  height: number
}

export type InteriorStructure = {
  cellKinds: InteriorCellKind[]
  wallHeights: number[]
  counters: InteriorCounterSegment[]
  furniture: InteriorFurniture[]
  floorFillSlot: number
}

export type InteriorStructureOverrides = {
  noBackWall?: boolean
  /** Max back wall rows per column (counted from the first non-void row). */
  backWallHeight?: number
  /** Leftover blocked cells stay flat floor art instead of extruded furniture. */
  flatFurniture?: boolean
  wallRows?: number[]
  wallCells?: TilePos[]
  floorCells?: TilePos[]
  receptionDesks?: TilePos[]
  furniture?: { at: TilePos; kind: FurnitureKind; height?: number }[]
}

export type InteriorMapJson = {
  version: 1
  id: string
  name: string
  kind: 'interior'
  musicTrack: string
  tileSize: number
  width: number
  height: number
  spawn: TilePos
  spawnElevation?: number
  ground: number[]
  overhead: number[]
  blocked: boolean[]
  elevation: number[]
  behaviors: number[]
  behaviorConstants?: BehaviorConstants
  warps: WarpPoint[]
  npcs: NpcPlacement[]
  signs: SignPlacement[]
  coordEvents: CoordEvent[]
  dialogues: DialogueDatabase
  atlas: MapAtlasInfo
  structure?: InteriorStructure
}

export type MapData = {
  id?: string
  name?: string
  kind?: MapKind
  musicTrack?: string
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
  signs?: SignPlacement[]
  coordEvents?: CoordEvent[]
  dialogues?: DialogueDatabase
  atlas?: MapAtlasInfo
  elevatedObjects?: ElevatedObject[]
  buildings?: BuildingPlacement[]
  props?: PropPlacement[]
  spawn: TilePos
  spawnElevation?: number
  structure?: InteriorStructure
}

export type PlayerGridState = {
  pos: TilePos
  facing: Direction
  elevation?: number
}
