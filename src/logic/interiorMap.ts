import type { Direction, InteriorMapJson, MapData, TilePos, WarpPoint } from './types'

export const OUTSIDE_MAP_ID = 'MAP_BATTLE_FRONTIER_OUTSIDE'

export const INTERIOR_MAP_URLS: Record<string, string> = {
  MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY: '/maps/interiors/battle-tower-lobby.json',
  MAP_BATTLE_FRONTIER_BATTLE_TOWER_ELEVATOR: '/maps/interiors/battle-tower-elevator.json',
  MAP_BATTLE_FRONTIER_BATTLE_TOWER_CORRIDOR: '/maps/interiors/battle-tower-corridor.json',
  MAP_BATTLE_FRONTIER_BATTLE_TOWER_BATTLE_ROOM: '/maps/interiors/battle-tower-battle-room.json',
  MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_PARTNER_ROOM:
    '/maps/interiors/battle-tower-multi-partner-room.json',
  MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_CORRIDOR:
    '/maps/interiors/battle-tower-multi-corridor.json',
  MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_BATTLE_ROOM:
    '/maps/interiors/battle-tower-multi-battle-room.json',
  MAP_BATTLE_FRONTIER_BATTLE_DOME_LOBBY: '/maps/interiors/battle-dome-lobby.json',
  MAP_BATTLE_FRONTIER_BATTLE_DOME_CORRIDOR: '/maps/interiors/battle-dome-corridor.json',
  MAP_BATTLE_FRONTIER_BATTLE_DOME_PRE_BATTLE_ROOM:
    '/maps/interiors/battle-dome-pre-battle-room.json',
  MAP_BATTLE_FRONTIER_BATTLE_DOME_BATTLE_ROOM: '/maps/interiors/battle-dome-battle-room.json',
  MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_LOBBY: '/maps/interiors/battle-pyramid-lobby.json',
  MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_FLOOR: '/maps/interiors/battle-pyramid-floor.json',
  MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_TOP: '/maps/interiors/battle-pyramid-top.json',
  MAP_BATTLE_FRONTIER_BATTLE_PIKE_LOBBY: '/maps/interiors/battle-pike-lobby.json',
  MAP_BATTLE_FRONTIER_BATTLE_PIKE_CORRIDOR: '/maps/interiors/battle-pike-corridor.json',
  MAP_BATTLE_FRONTIER_BATTLE_PIKE_THREE_PATH_ROOM:
    '/maps/interiors/battle-pike-three-path-room.json',
  MAP_BATTLE_FRONTIER_BATTLE_PIKE_ROOM_NORMAL: '/maps/interiors/battle-pike-room-normal.json',
  MAP_BATTLE_FRONTIER_BATTLE_PIKE_ROOM_WILD_MONS:
    '/maps/interiors/battle-pike-room-wild-mons.json',
  MAP_BATTLE_FRONTIER_BATTLE_PIKE_ROOM_FINAL: '/maps/interiors/battle-pike-room-final.json',
  MAP_BATTLE_FRONTIER_BATTLE_FACTORY_LOBBY: '/maps/interiors/battle-factory-lobby.json',
  MAP_BATTLE_FRONTIER_BATTLE_FACTORY_PRE_BATTLE_ROOM:
    '/maps/interiors/battle-factory-pre-battle-room.json',
  MAP_BATTLE_FRONTIER_BATTLE_FACTORY_BATTLE_ROOM:
    '/maps/interiors/battle-factory-battle-room.json',
  MAP_BATTLE_FRONTIER_BATTLE_PALACE_LOBBY: '/maps/interiors/battle-palace-lobby.json',
  MAP_BATTLE_FRONTIER_BATTLE_PALACE_CORRIDOR: '/maps/interiors/battle-palace-corridor.json',
  MAP_BATTLE_FRONTIER_BATTLE_PALACE_BATTLE_ROOM: '/maps/interiors/battle-palace-battle-room.json',
  MAP_BATTLE_FRONTIER_BATTLE_ARENA_LOBBY: '/maps/interiors/battle-arena-lobby.json',
  MAP_BATTLE_FRONTIER_BATTLE_ARENA_CORRIDOR: '/maps/interiors/battle-arena-corridor.json',
  MAP_BATTLE_FRONTIER_BATTLE_ARENA_BATTLE_ROOM: '/maps/interiors/battle-arena-battle-room.json',
  MAP_BATTLE_FRONTIER_EXCHANGE_SERVICE_CORNER: '/maps/interiors/exchange-service-corner.json',
  MAP_BATTLE_FRONTIER_RECEPTION_GATE: '/maps/interiors/reception-gate.json',
  MAP_BATTLE_FRONTIER_RANKING_HALL: '/maps/interiors/ranking-hall.json',
  MAP_BATTLE_FRONTIER_SCOTTS_HOUSE: '/maps/interiors/scotts-house.json',
  MAP_ARTISAN_CAVE_1F: '/maps/interiors/artisan-cave-1f.json',
  MAP_ARTISAN_CAVE_B1F: '/maps/interiors/artisan-cave-b1f.json',
  MAP_BATTLE_FRONTIER_POKEMON_CENTER_1F: '/maps/interiors/pokemon-center-1f.json',
  MAP_BATTLE_FRONTIER_POKEMON_CENTER_2F: '/maps/interiors/pokemon-center-2f.json',
  MAP_BATTLE_FRONTIER_MART: '/maps/interiors/poke-mart.json',
  MAP_BATTLE_FRONTIER_LOUNGE7: '/maps/interiors/lounge-7.json',
  MAP_BATTLE_FRONTIER_LOUNGE3: '/maps/interiors/lounge-3.json',
  MAP_BATTLE_FRONTIER_LOUNGE2: '/maps/interiors/lounge-2.json',
  MAP_BATTLE_FRONTIER_LOUNGE1: '/maps/interiors/lounge-1.json',
  MAP_BATTLE_FRONTIER_LOUNGE5: '/maps/interiors/lounge-5.json',
  MAP_BATTLE_FRONTIER_LOUNGE6: '/maps/interiors/lounge-6.json',
  MAP_BATTLE_FRONTIER_LOUNGE4: '/maps/interiors/lounge-4.json',
  MAP_BATTLE_FRONTIER_LOUNGE8: '/maps/interiors/lounge-8.json',
  MAP_BATTLE_FRONTIER_LOUNGE9: '/maps/interiors/lounge-9.json',
}

export function isOutsideMapId(mapId: string): boolean {
  return (
    mapId === OUTSIDE_MAP_ID ||
    mapId === 'MAP_BATTLE_FRONTIER_OUTSIDE_WEST' ||
    mapId === 'MAP_BATTLE_FRONTIER_OUTSIDE_EAST'
  )
}

export function normalizeMapId(mapId: string): string {
  return isOutsideMapId(mapId) ? OUTSIDE_MAP_ID : mapId
}

export function isInteriorMapJson(json: unknown): json is InteriorMapJson {
  return (
    typeof json === 'object' &&
    json !== null &&
    'version' in json &&
    (json as { version: unknown }).version === 1 &&
    'kind' in json &&
    (json as { kind: unknown }).kind === 'interior'
  )
}

export function parseInteriorMap(json: InteriorMapJson): MapData {
  const total = json.width * json.height
  if (
    json.ground.length !== total ||
    json.overhead.length !== total ||
    json.blocked.length !== total ||
    json.elevation.length !== total ||
    json.behaviors.length !== total
  ) {
    throw new Error(
      `Invalid interior map array lengths for ${json.id}: expected ${total} (${json.width}x${json.height})`,
    )
  }

  if (json.structure && json.structure.cellKinds.length !== total) {
    throw new Error(
      `Invalid interior structure for ${json.id}: cellKinds has ${json.structure.cellKinds.length} cells, expected ${total}`,
    )
  }

  return {
    id: json.id,
    name: json.name,
    kind: 'interior',
    musicTrack: json.musicTrack,
    width: json.width,
    height: json.height,
    tileSize: json.tileSize,
    ground: [...json.ground],
    overhead: [...json.overhead],
    blocked: [...json.blocked],
    elevation: [...json.elevation],
    behaviors: [...json.behaviors],
    behaviorConstants: json.behaviorConstants ? { ...json.behaviorConstants } : undefined,
    objects: [],
    warps: json.warps.map((w) => ({ ...w })),
    npcs: json.npcs.map((n) => ({ ...n })),
    signs: json.signs.map((s) => ({ ...s })),
    coordEvents: json.coordEvents.map((c) => ({ ...c })),
    dialogues: {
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
    },
    atlas: {
      ...json.atlas,
      animations: json.atlas.animations.map((a) => ({
        ...a,
        frames: a.frames.map((f) => ({ ...f })),
      })),
    },
    spawn: { ...json.spawn },
    spawnElevation:
      json.spawnElevation ?? json.elevation[json.spawn.y * json.width + json.spawn.x] ?? 3,
    structure: json.structure
      ? {
          cellKinds: [...json.structure.cellKinds],
          wallHeights: [...json.structure.wallHeights],
          counters: json.structure.counters.map((c) => ({
            height: c.height,
            cells: c.cells.map((p) => ({ ...p })),
          })),
          furniture: json.structure.furniture.map((f) => ({
            ...f,
            cells: f.cells.map((p) => ({ ...p })),
          })),
          floorFillSlot: json.structure.floorFillSlot,
        }
      : undefined,
  }
}

export function findWarpAt(map: MapData, pos: TilePos): WarpPoint | null {
  for (const w of map.warps ?? []) {
    if (w.x === pos.x && w.y === pos.y) return w
  }
  return null
}

export type ResolvedWarpSpawn = {
  pos: TilePos
  facing: Direction
  elevation?: number
}

export function resolveWarpSpawn(
  destMapId: string,
  destMap: MapData,
  destWarpId: number | undefined,
  fromMapId: string,
  explicit?: { x?: number; y?: number; facing?: Direction },
): ResolvedWarpSpawn {
  const elevAt = (pos: TilePos): number | undefined => {
    if (!destMap.elevation) return destMap.spawnElevation
    if (pos.x < 0 || pos.x >= destMap.width || pos.y < 0 || pos.y >= destMap.height) {
      return destMap.spawnElevation
    }
    return destMap.elevation[pos.y * destMap.width + pos.x]
  }

  if (explicit?.x !== undefined && explicit?.y !== undefined) {
    const pos = { x: explicit.x, y: explicit.y }
    return {
      pos,
      facing: explicit.facing ?? 'up',
      elevation: elevAt(pos),
    }
  }

  if (isOutsideMapId(destMapId)) {
    // Special bidirectional portals (Reception Gate: #8 = south exit (26,66) down, #9 = north exit (26,60) up)
    if (fromMapId === 'MAP_BATTLE_FRONTIER_RECEPTION_GATE') {
      const gateWarps = (destMap.warps ?? []).filter((w) => w.destMap === fromMapId)
      const isNorthExit = destWarpId === 9
      const chosen =
        gateWarps.find((w) => w.destWarpId === (isNorthExit ? 1 : 0)) ?? gateWarps[0]
      if (chosen) {
        const pos = isNorthExit
          ? { x: chosen.x, y: Math.max(0, chosen.y - 1) }
          : { x: chosen.x, y: Math.min(destMap.height - 1, chosen.y + 1) }
        return {
          pos,
          facing: explicit?.facing ?? (isNorthExit ? 'up' : 'down'),
          elevation: elevAt(pos),
        }
      }
    }

    // Find the exterior door warp that points back to `fromMapId` and spawn 1 tile south
    const matchingDoor = (destMap.warps ?? []).find((w) => w.destMap === fromMapId)
    if (matchingDoor) {
      const south: TilePos = { x: matchingDoor.x, y: matchingDoor.y + 1 }
      const pos =
        south.y < destMap.height && !destMap.blocked[south.y * destMap.width + south.x]
          ? south
          : { x: matchingDoor.x, y: matchingDoor.y }
      return {
        pos,
        facing: explicit?.facing ?? 'down',
        elevation: elevAt(pos),
      }
    }
    return {
      pos: { ...destMap.spawn },
      facing: explicit?.facing ?? 'down',
      elevation: elevAt(destMap.spawn),
    }
  }

  // Escalator spawn between Pokémon Center 1F & 2F: step off 1 tile east (2, 6) facing right
  if (
    (destMapId === 'MAP_BATTLE_FRONTIER_POKEMON_CENTER_2F' &&
      fromMapId === 'MAP_BATTLE_FRONTIER_POKEMON_CENTER_1F') ||
    (destMapId === 'MAP_BATTLE_FRONTIER_POKEMON_CENTER_1F' &&
      fromMapId === 'MAP_BATTLE_FRONTIER_POKEMON_CENTER_2F')
  ) {
    const pos: TilePos = { x: 2, y: 6 }
    return {
      pos,
      facing: explicit?.facing ?? 'right',
      elevation: elevAt(pos),
    }
  }

  // Interior destination: use destWarpId if valid, otherwise default spawn
  const warps = destMap.warps ?? []
  const targetWarp =
    destWarpId !== undefined && destWarpId >= 0 && destWarpId < warps.length
      ? warps[destWarpId]
      : null
  const pos = targetWarp ? { x: targetWarp.x, y: targetWarp.y } : { ...destMap.spawn }
  const defaultFacing: Direction =
    targetWarp && targetWarp.y <= 1 && destMap.height > 4 ? 'down' : 'up'
  return {
    pos,
    facing: explicit?.facing ?? defaultFacing,
    elevation: elevAt(pos),
  }
}
