export type Direction = 'up' | 'down' | 'left' | 'right'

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

export type MapData = {
  width: number
  height: number
  ground: number[]
  blocked: boolean[]
  objects: MapObject[]
  spawn: TilePos
}

export type PlayerGridState = {
  pos: TilePos
  facing: Direction
}
