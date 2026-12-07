import type { BehaviorConstants } from './behaviors'
import type {
  BuildingPlacement,
  DialogueDatabase,
  ElevatedObject,
  MapAtlasInfo,
  MapData,
  NpcPlacement,
  PropPlacement,
  SignPlacement,
  TilePos,
  WarpPoint,
} from './types'

export type FrontierMapJson = {
  version: 2
  name?: string
  tileSize: number
  width: number
  height: number
  westWidth?: number
  spawn: TilePos
  spawnElevation?: number
  ground: number[]
  overhead: number[]
  blocked: boolean[]
  elevation: number[]
  behaviors: number[]
  terrainKinds?: number[]
  terrainHeights?: number[]
  behaviorConstants?: BehaviorConstants
  warps: WarpPoint[]
  npcs: NpcPlacement[]
  signs?: SignPlacement[]
  dialogues?: DialogueDatabase
  atlas: MapAtlasInfo
  elevatedObjects?: ElevatedObject[]
  buildings?: BuildingPlacement[]
  props?: PropPlacement[]
}

export function isFrontierMapJson(json: unknown): json is FrontierMapJson {
  return (
    typeof json === 'object' &&
    json !== null &&
    'version' in json &&
    (json as { version: unknown }).version === 2 &&
    'atlas' in json
  )
}

export function parseFrontierMap(json: FrontierMapJson): MapData {
  if (json.version !== 2) {
    throw new Error(`Unsupported frontier map version: ${String(json.version)}`)
  }

  const total = json.width * json.height
  if (
    json.ground.length !== total ||
    json.overhead.length !== total ||
    json.blocked.length !== total ||
    json.elevation.length !== total ||
    json.behaviors.length !== total
  ) {
    throw new Error(
      `Invalid frontier map array lengths: expected ${total} (${json.width}x${json.height})`,
    )
  }

  const blocked = [...json.blocked]
  const npcs = json.npcs.map((n) => ({ ...n }))
  const signs = (json.signs ?? []).map((s) => ({ ...s }))
  const dialogues: DialogueDatabase | undefined = json.dialogues
    ? {
        texts: Object.fromEntries(
          Object.entries(json.dialogues.texts).map(([k, pages]) => [
            k,
            pages.map((lines) => [...lines]),
          ]),
        ),
        scripts: Object.fromEntries(
          Object.entries(json.dialogues.scripts).map(([k, meta]) => [
            k,
            { facePlayer: meta.facePlayer, textLabels: [...meta.textLabels] },
          ]),
        ),
      }
    : undefined

  return {
    id: 'MAP_BATTLE_FRONTIER_OUTSIDE',
    name: json.name ?? 'BattleFrontier_Outside',
    kind: 'exterior',
    musicTrack: 'mus_b_frontier',
    width: json.width,
    height: json.height,
    tileSize: json.tileSize,
    westWidth: json.westWidth,
    ground: [...json.ground],
    overhead: [...json.overhead],
    blocked,
    elevation: [...json.elevation],
    behaviors: [...json.behaviors],
    terrainKinds: json.terrainKinds ? [...json.terrainKinds] : undefined,
    terrainHeights: json.terrainHeights ? [...json.terrainHeights] : undefined,
    behaviorConstants: json.behaviorConstants ? { ...json.behaviorConstants } : undefined,
    objects: [],
    warps: json.warps.map((w) => ({ ...w })),
    npcs,
    signs,
    dialogues,
    atlas: {
      ...json.atlas,
      animations: json.atlas.animations.map((a) => ({
        ...a,
        frames: a.frames.map((f) => ({ ...f })),
      })),
    },
    elevatedObjects: (json.elevatedObjects ?? []).map((o) => ({
      ...o,
      windows: o.windows ? o.windows.map((w) => ({ ...w })) : undefined,
    })),
    buildings: (json.buildings ?? []).map((b) => ({
      ...b,
      palette: { ...b.palette },
      textures: { ...b.textures },
    })),
    props: (json.props ?? []).map((p) => ({ ...p })),
    spawn: { ...json.spawn },
    spawnElevation: json.spawnElevation ?? json.elevation[json.spawn.y * json.width + json.spawn.x] ?? 3,
  }
}
