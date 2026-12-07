import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { classifyInteriorStructure } from '../../src/logic/interiorStructure'
import { parseBehaviorsHeader, parseMapBin } from '../../src/logic/pokeemerald/metatiles'
import { INTERIOR_STRUCTURE_MANIFEST } from './interiorStructureManifest'
import type {
  CoordEvent,
  InteriorMapJson,
  NpcPlacement,
  SignPlacement,
  TilePos,
  WarpPoint,
} from '../../src/logic/types'
import { buildSingleMapAtlas, loadTileset, type LoadedTileset } from './buildAtlas'
import { parseScriptsInc } from './extractScripts'
import { extractFrontierSprites, movementTypeToFacing } from './extractSprites'

export type BattleTowerPartnerSpec = {
  slotIndex: number
  scriptId: string
  name: string
  trainerClass: string
  graphicsId: string
  spriteKey: string
  pokemon: [string, string]
  introTextLabel: string
  acceptTextLabel: string
  rejectTextLabel: string
}

export const BATTLE_TOWER_PARTNER_ROSTER: BattleTowerPartnerSpec[] = [
  {
    slotIndex: 0,
    scriptId: 'BattleFrontier_BattleTowerMultiPartnerRoom_EventScript_Partner1',
    name: 'SAWYER',
    trainerClass: 'HIKER',
    graphicsId: 'OBJ_EVENT_GFX_HIKER',
    spriteKey: 'hiker',
    pokemon: ['ARMALDO', 'AGGRON'],
    introTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice1Intro',
    acceptTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice1Accept',
    rejectTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice1Reject',
  },
  {
    slotIndex: 1,
    scriptId: 'BattleFrontier_BattleTowerMultiPartnerRoom_EventScript_Partner2',
    name: 'LACEY',
    trainerClass: 'LASS',
    graphicsId: 'OBJ_EVENT_GFX_LASS',
    spriteKey: 'lass',
    pokemon: ['ALTARIA', 'MILOTIC'],
    introTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice2Intro',
    acceptTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice2Accept',
    rejectTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice2Reject',
  },
  {
    slotIndex: 2,
    scriptId: 'BattleFrontier_BattleTowerMultiPartnerRoom_EventScript_Partner3',
    name: 'KALEB',
    trainerClass: 'PSYCHIC',
    graphicsId: 'OBJ_EVENT_GFX_PSYCHIC_M',
    spriteKey: 'psychic_m',
    pokemon: ['ALAKAZAM', 'GARDEVOIR'],
    introTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice3Intro',
    acceptTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice3Accept',
    rejectTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice3Reject',
  },
  {
    slotIndex: 3,
    scriptId: 'BattleFrontier_BattleTowerMultiPartnerRoom_EventScript_Partner4',
    name: 'RAVEN',
    trainerClass: 'HEX MANIAC',
    graphicsId: 'OBJ_EVENT_GFX_HEX_MANIAC',
    spriteKey: 'hex_maniac',
    pokemon: ['GENGAR', 'DUSCLOPS'],
    introTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice4Intro',
    acceptTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice4Accept',
    rejectTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice4Reject',
  },
  {
    slotIndex: 4,
    scriptId: 'BattleFrontier_BattleTowerMultiPartnerRoom_EventScript_Partner5',
    name: 'KENJI',
    trainerClass: 'BLACK BELT',
    graphicsId: 'OBJ_EVENT_GFX_BLACK_BELT',
    spriteKey: 'black_belt',
    pokemon: ['MACHAMP', 'HERACROSS'],
    introTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice5Intro',
    acceptTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice5Accept',
    rejectTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice5Reject',
  },
  {
    slotIndex: 5,
    scriptId: 'BattleFrontier_BattleTowerMultiPartnerRoom_EventScript_Partner6',
    name: 'VALERIE',
    trainerClass: 'BEAUTY',
    graphicsId: 'OBJ_EVENT_GFX_BEAUTY',
    spriteKey: 'beauty',
    pokemon: ['SALAMENCE', 'FLYGON'],
    introTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice6Intro',
    acceptTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice6Accept',
    rejectTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice6Reject',
  },
  {
    slotIndex: 6,
    scriptId: 'BattleFrontier_BattleTowerMultiPartnerRoom_EventScript_Partner7',
    name: 'ARTHUR',
    trainerClass: 'GENTLEMAN',
    graphicsId: 'OBJ_EVENT_GFX_GENTLEMAN',
    spriteKey: 'gentleman',
    pokemon: ['METAGROSS', 'SNORLAX'],
    introTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice7Intro',
    acceptTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice7Accept',
    rejectTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice7Reject',
  },
  {
    slotIndex: 7,
    scriptId: 'BattleFrontier_BattleTowerMultiPartnerRoom_EventScript_Partner8',
    name: 'BRYCE',
    trainerClass: 'YOUNGSTER',
    graphicsId: 'OBJ_EVENT_GFX_YOUNGSTER',
    spriteKey: 'youngster',
    pokemon: ['SCEPTILE', 'SWAMPERT'],
    introTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice8Intro',
    acceptTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice8Accept',
    rejectTextLabel: 'BattleFrontier_BattleTowerMultiPartnerRoom_Text_Apprentice8Reject',
  },
]

export type InteriorExtractSpec = {
  mapId: string
  mapFolder: string
  slug: string
  defaultSpawn: TilePos
  musicTrack: string
  varGraphicsOverrides?: Record<string, string>
  extraGraphics?: string[]
  overrideNpcs?: {
    id: string
    x: number
    y: number
    graphicsId: string
    facing: 'up' | 'down' | 'left' | 'right'
    scriptId: string
  }[]
  extraWarps?: WarpPoint[]
}

export const BATTLE_TOWER_INTERIOR_SPECS: InteriorExtractSpec[] = [
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY',
    mapFolder: 'BattleFrontier_BattleTowerLobby',
    slug: 'battle-tower-lobby',
    defaultSpawn: { x: 12, y: 9 },
    musicTrack: 'mus_b_tower',
    varGraphicsOverrides: {
      OBJ_EVENT_GFX_VAR_0: 'OBJ_EVENT_GFX_YOUNGSTER', // Lobby Apprentice
    },
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_ELEVATOR',
    mapFolder: 'BattleFrontier_BattleTowerElevator',
    slug: 'battle-tower-elevator',
    defaultSpawn: { x: 1, y: 6 },
    musicTrack: 'mus_b_tower',
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_CORRIDOR',
    mapFolder: 'BattleFrontier_BattleTowerCorridor',
    slug: 'battle-tower-corridor',
    defaultSpawn: { x: 8, y: 2 },
    musicTrack: 'mus_b_tower',
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_BATTLE_ROOM',
    mapFolder: 'BattleFrontier_BattleTowerBattleRoom',
    slug: 'battle-tower-battle-room',
    defaultSpawn: { x: 4, y: 8 },
    musicTrack: 'mus_b_tower',
    varGraphicsOverrides: {
      OBJ_EVENT_GFX_VAR_0: 'OBJ_EVENT_GFX_MAN_3', // Battle Room Opponent
    },
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_PARTNER_ROOM',
    mapFolder: 'BattleFrontier_BattleTowerMultiPartnerRoom',
    slug: 'battle-tower-multi-partner-room',
    defaultSpawn: { x: 10, y: 1 },
    musicTrack: 'mus_b_tower',
    varGraphicsOverrides: {
      OBJ_EVENT_GFX_VAR_0: BATTLE_TOWER_PARTNER_ROSTER[0].graphicsId,
      OBJ_EVENT_GFX_VAR_1: BATTLE_TOWER_PARTNER_ROSTER[1].graphicsId,
      OBJ_EVENT_GFX_VAR_2: BATTLE_TOWER_PARTNER_ROSTER[2].graphicsId,
      OBJ_EVENT_GFX_VAR_3: BATTLE_TOWER_PARTNER_ROSTER[3].graphicsId,
      OBJ_EVENT_GFX_VAR_4: BATTLE_TOWER_PARTNER_ROSTER[4].graphicsId,
      OBJ_EVENT_GFX_VAR_5: BATTLE_TOWER_PARTNER_ROSTER[5].graphicsId,
      OBJ_EVENT_GFX_VAR_6: BATTLE_TOWER_PARTNER_ROSTER[6].graphicsId,
      OBJ_EVENT_GFX_VAR_7: BATTLE_TOWER_PARTNER_ROSTER[7].graphicsId,
    },
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_CORRIDOR',
    mapFolder: 'BattleFrontier_BattleTowerMultiCorridor',
    slug: 'battle-tower-multi-corridor',
    defaultSpawn: { x: 7, y: 2 },
    musicTrack: 'mus_b_tower',
    varGraphicsOverrides: {
      OBJ_EVENT_GFX_VAR_F: 'OBJ_EVENT_GFX_BRENDAN_NORMAL',
      OBJ_EVENT_GFX_VAR_E: BATTLE_TOWER_PARTNER_ROSTER[0].graphicsId,
    },
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_BATTLE_ROOM',
    mapFolder: 'BattleFrontier_BattleTowerMultiBattleRoom',
    slug: 'battle-tower-multi-battle-room',
    defaultSpawn: { x: 4, y: 5 },
    musicTrack: 'mus_b_tower',
    varGraphicsOverrides: {
      OBJ_EVENT_GFX_VAR_0: 'OBJ_EVENT_GFX_MAN_3',
      OBJ_EVENT_GFX_VAR_1: 'OBJ_EVENT_GFX_WOMAN_5',
      OBJ_EVENT_GFX_VAR_F: 'OBJ_EVENT_GFX_BRENDAN_NORMAL',
      OBJ_EVENT_GFX_VAR_E: BATTLE_TOWER_PARTNER_ROSTER[0].graphicsId,
    },
  },
]

type RawLayout = {
  id: string
  width: number
  height: number
  primary_tileset: string
  secondary_tileset: string
  blockdata_filepath: string
}

type RawInteriorMapJson = {
  id: string
  name: string
  layout: string
  music?: string
  object_events?: {
    local_id?: string
    graphics_id: string
    x: number
    y: number
    elevation?: number
    movement_type?: string
    movement_range_x?: number
    movement_range_y?: number
    script?: string
    flag?: string
  }[]
  warp_events?: {
    x: number
    y: number
    elevation?: number
    dest_map: string
    dest_warp_id: string | number
  }[]
  bg_events?: {
    type: string
    x: number
    y: number
    elevation?: number
    script?: string
    item?: string
    flag?: string
  }[]
  coord_events?: {
    type?: string
    x: number
    y: number
    elevation?: number
    script?: string
  }[]
}

const TILESET_SYMBOL_TO_DIR: Record<string, string> = {
  gTileset_Building: 'data/tilesets/primary/building',
  gTileset_General: 'data/tilesets/primary/general',
  gTileset_BattleFrontier: 'data/tilesets/secondary/battle_frontier',
  gTileset_BattleDome: 'data/tilesets/secondary/battle_dome',
  gTileset_BattleFactory: 'data/tilesets/secondary/battle_factory',
  gTileset_BattlePike: 'data/tilesets/secondary/battle_pike',
  gTileset_BattleArena: 'data/tilesets/secondary/battle_arena',
  gTileset_BattlePalace: 'data/tilesets/secondary/battle_palace',
  gTileset_BattlePyramid: 'data/tilesets/secondary/battle_pyramid',
  gTileset_BattleFrontierRankingHall: 'data/tilesets/secondary/battle_frontier_ranking_hall',
  gTileset_PokemonCenter: 'data/tilesets/secondary/pokemon_center',
  gTileset_Shop: 'data/tilesets/secondary/shop',
  gTileset_Cave: 'data/tilesets/secondary/cave',
}

function resolveTilesetDir(symbol: string): string {
  if (TILESET_SYMBOL_TO_DIR[symbol]) return TILESET_SYMBOL_TO_DIR[symbol]
  const clean = symbol
    .replace(/^gTileset_/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toLowerCase()
  return `data/tilesets/secondary/${clean}`
}

export type InteriorExtractSummary = {
  mapId: string
  slug: string
  width: number
  height: number
  npcCount: number
  warpCount: number
  signCount: number
  structure: { walls: number; counters: number; furniture: number }
  outJsonPath: string
}

export function extractInteriors(
  repoDir: string,
  specs: InteriorExtractSpec[],
  outMapsDir: string,
  outSpritesDir: string,
  publicMapsBase = '/maps/interiors',
): InteriorExtractSummary[] {
  mkdirSync(outMapsDir, { recursive: true })
  mkdirSync(outSpritesDir, { recursive: true })

  const layoutsJson = JSON.parse(
    readFileSync(resolve(repoDir, 'data/layouts/layouts.json'), 'utf8'),
  ) as { layouts: RawLayout[] }
  const layoutsById = new Map(layoutsJson.layouts.map((l) => [l.id, l]))

  const behaviorDefs = parseBehaviorsHeader(
    readFileSync(resolve(repoDir, 'include/constants/metatile_behaviors.h'), 'utf8'),
  )

  const tilesetCache = new Map<string, LoadedTileset>()
  const getTileset = (symbol: string): LoadedTileset => {
    let ts = tilesetCache.get(symbol)
    if (!ts) {
      ts = loadTileset(repoDir, resolveTilesetDir(symbol))
      tilesetCache.set(symbol, ts)
    }
    return ts
  }

  // Pre-collect all resolved graphicsIds needed across all requested interior maps
  const allGraphicsIds = new Set<string>()
  const loadedMaps: { spec: InteriorExtractSpec; raw: RawInteriorMapJson; layout: RawLayout }[] = []

  for (const spec of specs) {
    const raw = JSON.parse(
      readFileSync(resolve(repoDir, 'data/maps', spec.mapFolder, 'map.json'), 'utf8'),
    ) as RawInteriorMapJson
    const layout = layoutsById.get(raw.layout)
    if (!layout) {
      throw new Error(`Layout "${raw.layout}" not found for interior "${spec.mapFolder}"`)
    }
    loadedMaps.push({ spec, raw, layout })

    for (const o of raw.object_events ?? []) {
      const resolvedGfx = spec.varGraphicsOverrides?.[o.graphics_id] ?? o.graphics_id
      if (!resolvedGfx.includes('GFX_VAR_')) {
        allGraphicsIds.add(resolvedGfx)
      }
    }
    for (const extra of spec.extraGraphics ?? []) {
      allGraphicsIds.add(extra)
    }
    for (const custom of spec.overrideNpcs ?? []) {
      allGraphicsIds.add(custom.graphicsId)
    }
  }

  // Also ensure all 8 Battle Tower partner sprites are always extracted
  for (const partner of BATTLE_TOWER_PARTNER_ROSTER) {
    allGraphicsIds.add(partner.graphicsId)
  }

  const spriteMetas = extractFrontierSprites(repoDir, Array.from(allGraphicsIds), outSpritesDir)
  const summaries: InteriorExtractSummary[] = []

  for (const { spec, raw, layout } of loadedMaps) {
    const mapBytes = readFileSync(resolve(repoDir, layout.blockdata_filepath))
    const cells = parseMapBin(mapBytes, layout.width, layout.height)

    const primaryTs = getTileset(layout.primary_tileset)
    const secondaryTs = getTileset(layout.secondary_tileset)

    const atlas = buildSingleMapAtlas(
      cells,
      primaryTs,
      secondaryTs,
      outMapsDir,
      spec.slug,
      publicMapsBase,
    )

    const scriptsPath = resolve(repoDir, 'data/maps', spec.mapFolder, 'scripts.inc')
    const dialogues = existsSync(scriptsPath)
      ? parseScriptsInc(readFileSync(scriptsPath, 'utf8'))
      : { texts: {}, scripts: {} }

    const warps: WarpPoint[] = [
      ...(raw.warp_events ?? []).map((w) => ({
        x: w.x,
        y: w.y,
        destMap: w.dest_map,
        destWarpId:
          typeof w.dest_warp_id === 'string'
            ? Number.parseInt(w.dest_warp_id, 10) || 0
            : w.dest_warp_id,
      })),
      ...(spec.extraWarps ?? []),
    ]

    const npcs: NpcPlacement[] = spec.overrideNpcs
      ? spec.overrideNpcs.map((o) => {
          const meta = spriteMetas.get(o.graphicsId)
          return {
            id: o.id,
            x: o.x,
            y: o.y,
            elevation: 3,
            spriteKey: meta?.spriteKey ?? 'hiker',
            facing: o.facing,
            widthTiles: meta?.widthTiles ?? 1,
            heightTiles: meta?.heightTiles ?? 2,
            movementType: `MOVEMENT_TYPE_FACE_${o.facing.toUpperCase()}`,
            movementRangeX: 0,
            movementRangeY: 0,
            scriptId: o.scriptId,
          }
        })
      : (raw.object_events ?? [])
          .map((o, idx): NpcPlacement | null => {
            const resolvedGfx = spec.varGraphicsOverrides?.[o.graphics_id] ?? o.graphics_id
            const meta = spriteMetas.get(resolvedGfx)
            if (!meta) return null
            const movementType = o.movement_type ?? 'MOVEMENT_TYPE_FACE_DOWN'
            return {
              id: o.local_id ?? `${spec.slug}-npc-${idx}`,
              x: o.x,
              y: o.y,
              elevation: o.elevation ?? 3,
              spriteKey: meta.spriteKey,
              facing: movementTypeToFacing(movementType),
              widthTiles: meta.widthTiles,
              heightTiles: meta.heightTiles,
              movementType,
              movementRangeX: o.movement_range_x ?? 0,
              movementRangeY: o.movement_range_y ?? 0,
              scriptId: o.script ?? '0x0',
              ...(o.flag && o.flag !== '0' ? { flag: o.flag } : {}),
            }
          })
          .filter((n): n is NpcPlacement => n !== null)

    const signs: SignPlacement[] = (raw.bg_events ?? [])
      .filter((b) => Boolean(b.script) || (b.type === 'hidden_item' && Boolean(b.item)))
      .map((b, idx) => ({
        id: `${spec.slug}-sign-${idx}`,
        x: b.x,
        y: b.y,
        scriptId: b.script ?? `Common_EventScript_HiddenItem_${b.item!}`,
      }))

    const coordEvents: CoordEvent[] = (raw.coord_events ?? [])
      .filter((c) => Boolean(c.script))
      .map((c) => ({
        x: c.x,
        y: c.y,
        elevation: c.elevation ?? 0,
        scriptId: c.script!,
      }))

    const spawnElev =
      cells[spec.defaultSpawn.y * layout.width + spec.defaultSpawn.x]?.elevation ?? 3

    // Spec 028: classify walls/counters/furniture for 3D rendering (collision untouched)
    const structure = classifyInteriorStructure({
      width: layout.width,
      height: layout.height,
      ground: atlas.groundGrid,
      blocked: cells.map((c) => c.collision !== 0),
      behaviors: atlas.behaviors,
      mbCounter: behaviorDefs.MB_COUNTER ?? 0x80,
      seeds: [
        ...warps.map((w) => ({ x: w.x, y: w.y })),
        { ...spec.defaultSpawn },
        ...npcs.map((n) => ({ x: n.x, y: n.y })),
      ],
      voidSlots: atlas.voidSlots,
      overrides: INTERIOR_STRUCTURE_MANIFEST[spec.slug],
    })

    const interiorJson: InteriorMapJson = {
      version: 1,
      id: spec.mapId,
      name: raw.name,
      kind: 'interior',
      musicTrack: spec.musicTrack,
      tileSize: 16,
      width: layout.width,
      height: layout.height,
      spawn: { ...spec.defaultSpawn },
      spawnElevation: spawnElev,
      ground: atlas.groundGrid,
      overhead: atlas.overheadGrid,
      blocked: cells.map((c) => c.collision !== 0),
      elevation: cells.map((c) => c.elevation),
      behaviors: atlas.behaviors,
      behaviorConstants: {
        MB_JUMP_EAST: behaviorDefs.MB_JUMP_EAST ?? 0x38,
        MB_JUMP_WEST: behaviorDefs.MB_JUMP_WEST ?? 0x39,
        MB_JUMP_NORTH: behaviorDefs.MB_JUMP_NORTH ?? 0x3a,
        MB_JUMP_SOUTH: behaviorDefs.MB_JUMP_SOUTH ?? 0x3b,
        MB_COUNTER: behaviorDefs.MB_COUNTER ?? 0x80,
      },
      warps,
      npcs,
      signs,
      coordEvents,
      dialogues,
      atlas: {
        groundUrl: atlas.groundUrl,
        overheadUrl: atlas.overheadUrl,
        cols: atlas.cols,
        rows: atlas.rows,
        tilePx: atlas.tilePx,
        paddingPx: atlas.paddingPx,
        animations: [],
      },
      structure,
    }

    const outJsonPath = resolve(outMapsDir, `${spec.slug}.json`)
    writeFileSync(outJsonPath, `${JSON.stringify(interiorJson)}\n`, 'utf8')

    summaries.push({
      mapId: spec.mapId,
      slug: spec.slug,
      width: layout.width,
      height: layout.height,
      npcCount: npcs.length,
      warpCount: warps.length,
      signCount: signs.length,
      structure: {
        walls: structure.cellKinds.filter((k) => k === 'wall').length,
        counters: structure.counters.length,
        furniture: structure.furniture.length,
      },
      outJsonPath,
    })
  }

  return summaries
}

export const BATTLE_DOME_INTERIOR_SPECS: InteriorExtractSpec[] = [
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_DOME_LOBBY',
    mapFolder: 'BattleFrontier_BattleDomeLobby',
    slug: 'battle-dome-lobby',
    defaultSpawn: { x: 11, y: 16 },
    musicTrack: 'mus_b_dome_lobby',
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_DOME_CORRIDOR',
    mapFolder: 'BattleFrontier_BattleDomeCorridor',
    slug: 'battle-dome-corridor',
    defaultSpawn: { x: 23, y: 6 },
    musicTrack: 'mus_b_dome_lobby',
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_DOME_PRE_BATTLE_ROOM',
    mapFolder: 'BattleFrontier_BattleDomePreBattleRoom',
    slug: 'battle-dome-pre-battle-room',
    defaultSpawn: { x: 5, y: 7 },
    musicTrack: 'mus_b_dome',
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_DOME_BATTLE_ROOM',
    mapFolder: 'BattleFrontier_BattleDomeBattleRoom',
    slug: 'battle-dome-battle-room',
    defaultSpawn: { x: 4, y: 9 },
    musicTrack: 'mus_b_dome',
    varGraphicsOverrides: {
      OBJ_EVENT_GFX_VAR_0: 'OBJ_EVENT_GFX_TUCKER',
      OBJ_EVENT_GFX_VAR_1: 'OBJ_EVENT_GFX_BRENDAN_NORMAL',
    },
  },
]

export function extractAllBattleTowerInteriors(
  repoDir: string,
  outMapsDir: string,
  outSpritesDir: string,
  publicMapsBase = '/maps/interiors',
): InteriorExtractSummary[] {
  return extractInteriors(
    repoDir,
    BATTLE_TOWER_INTERIOR_SPECS,
    outMapsDir,
    outSpritesDir,
    publicMapsBase,
  )
}

export const BATTLE_PYRAMID_INTERIOR_SPECS: InteriorExtractSpec[] = [
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_LOBBY',
    mapFolder: 'BattleFrontier_BattlePyramidLobby',
    slug: 'battle-pyramid-lobby',
    defaultSpawn: { x: 7, y: 17 },
    musicTrack: 'mus_b_pyramid',
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_FLOOR',
    mapFolder: 'BattleFrontier_BattlePyramidFloor',
    slug: 'battle-pyramid-floor',
    defaultSpawn: { x: 1, y: 6 },
    musicTrack: 'mus_b_pyramid',
    extraGraphics: ['OBJ_EVENT_GFX_ITEM_BALL', 'OBJ_EVENT_GFX_HIKER', 'OBJ_EVENT_GFX_HEX_MANIAC'],
    overrideNpcs: [
      {
        id: 'LOCALID_PYRAMID_FLOOR_GUIDE_1',
        x: 2,
        y: 4,
        graphicsId: 'OBJ_EVENT_GFX_HIKER',
        facing: 'down',
        scriptId: 'BattleFrontier_BattlePyramidFloor_EventScript_Guide1',
      },
      {
        id: 'LOCALID_PYRAMID_FLOOR_GUIDE_2',
        x: 5,
        y: 5,
        graphicsId: 'OBJ_EVENT_GFX_HEX_MANIAC',
        facing: 'left',
        scriptId: 'BattleFrontier_BattlePyramidFloor_EventScript_Guide2',
      },
      {
        id: 'LOCALID_PYRAMID_FLOOR_ITEM_1',
        x: 2,
        y: 2,
        graphicsId: 'OBJ_EVENT_GFX_ITEM_BALL',
        facing: 'down',
        scriptId: 'BattleFrontier_BattlePyramidFloor_EventScript_Item1',
      },
      {
        id: 'LOCALID_PYRAMID_FLOOR_ITEM_2',
        x: 6,
        y: 6,
        graphicsId: 'OBJ_EVENT_GFX_ITEM_BALL',
        facing: 'down',
        scriptId: 'BattleFrontier_BattlePyramidFloor_EventScript_Item2',
      },
    ],
    extraWarps: [
      {
        x: 6,
        y: 1,
        destMap: 'MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_TOP',
        destWarpId: 0,
      },
    ],
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_TOP',
    mapFolder: 'BattleFrontier_BattlePyramidTop',
    slug: 'battle-pyramid-top',
    defaultSpawn: { x: 17, y: 13 },
    musicTrack: 'mus_b_pyramid_top',
    extraGraphics: ['OBJ_EVENT_GFX_BRANDON'],
  },
]

export function extractAllBattleDomeInteriors(
  repoDir: string,
  outMapsDir: string,
  outSpritesDir: string,
  publicMapsBase = '/maps/interiors',
): InteriorExtractSummary[] {
  return extractInteriors(
    repoDir,
    BATTLE_DOME_INTERIOR_SPECS,
    outMapsDir,
    outSpritesDir,
    publicMapsBase,
  )
}

export const BATTLE_PIKE_INTERIOR_SPECS: InteriorExtractSpec[] = [
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_LOBBY',
    mapFolder: 'BattleFrontier_BattlePikeLobby',
    slug: 'battle-pike-lobby',
    defaultSpawn: { x: 5, y: 12 },
    musicTrack: 'mus_b_pike',
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_CORRIDOR',
    mapFolder: 'BattleFrontier_BattlePikeCorridor',
    slug: 'battle-pike-corridor',
    defaultSpawn: { x: 6, y: 7 },
    musicTrack: 'mus_b_pike',
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_THREE_PATH_ROOM',
    mapFolder: 'BattleFrontier_BattlePikeThreePathRoom',
    slug: 'battle-pike-three-path-room',
    defaultSpawn: { x: 6, y: 9 },
    musicTrack: 'mus_b_pike',
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_ROOM_NORMAL',
    mapFolder: 'BattleFrontier_BattlePikeRoomNormal',
    slug: 'battle-pike-room-normal',
    defaultSpawn: { x: 4, y: 6 },
    musicTrack: 'mus_b_pike',
    varGraphicsOverrides: {
      OBJ_EVENT_GFX_VAR_0: 'OBJ_EVENT_GFX_LUCY',
      OBJ_EVENT_GFX_VAR_1: 'OBJ_EVENT_GFX_KIRLIA',
    },
    extraGraphics: ['OBJ_EVENT_GFX_DUSCLOPS', 'OBJ_EVENT_GFX_LUCY', 'OBJ_EVENT_GFX_KIRLIA'],
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_ROOM_WILD_MONS',
    mapFolder: 'BattleFrontier_BattlePikeRoomWildMons',
    slug: 'battle-pike-room-wild-mons',
    defaultSpawn: { x: 4, y: 18 },
    musicTrack: 'mus_b_pike',
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_ROOM_FINAL',
    mapFolder: 'BattleFrontier_BattlePikeRoomFinal',
    slug: 'battle-pike-room-final',
    defaultSpawn: { x: 2, y: 6 },
    musicTrack: 'mus_b_pike',
  },
]

export function extractAllBattlePyramidInteriors(
  repoDir: string,
  outMapsDir: string,
  outSpritesDir: string,
  publicMapsBase = '/maps/interiors',
): InteriorExtractSummary[] {
  return extractInteriors(
    repoDir,
    BATTLE_PYRAMID_INTERIOR_SPECS,
    outMapsDir,
    outSpritesDir,
    publicMapsBase,
  )
}

export const BATTLE_FACTORY_INTERIOR_SPECS: InteriorExtractSpec[] = [
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_LOBBY',
    mapFolder: 'BattleFrontier_BattleFactoryLobby',
    slug: 'battle-factory-lobby',
    defaultSpawn: { x: 9, y: 11 },
    musicTrack: 'mus_b_factory',
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_PRE_BATTLE_ROOM',
    mapFolder: 'BattleFrontier_BattleFactoryPreBattleRoom',
    slug: 'battle-factory-pre-battle-room',
    defaultSpawn: { x: 8, y: 13 },
    musicTrack: 'mus_b_factory',
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_BATTLE_ROOM',
    mapFolder: 'BattleFrontier_BattleFactoryBattleRoom',
    slug: 'battle-factory-battle-room',
    defaultSpawn: { x: 5, y: 11 },
    musicTrack: 'mus_b_factory',
    varGraphicsOverrides: {
      OBJ_EVENT_GFX_VAR_0: 'OBJ_EVENT_GFX_NOLAND',
      OBJ_EVENT_GFX_VAR_F: 'OBJ_EVENT_GFX_BRENDAN_NORMAL',
    },
    extraGraphics: ['OBJ_EVENT_GFX_NOLAND'],
  },
]

export function extractAllBattlePikeInteriors(
  repoDir: string,
  outMapsDir: string,
  outSpritesDir: string,
  publicMapsBase = '/maps/interiors',
): InteriorExtractSummary[] {
  return extractInteriors(
    repoDir,
    BATTLE_PIKE_INTERIOR_SPECS,
    outMapsDir,
    outSpritesDir,
    publicMapsBase,
  )
}

export const BATTLE_PALACE_INTERIOR_SPECS: InteriorExtractSpec[] = [
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PALACE_LOBBY',
    mapFolder: 'BattleFrontier_BattlePalaceLobby',
    slug: 'battle-palace-lobby',
    defaultSpawn: { x: 12, y: 11 },
    musicTrack: 'mus_b_palace',
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PALACE_CORRIDOR',
    mapFolder: 'BattleFrontier_BattlePalaceCorridor',
    slug: 'battle-palace-corridor',
    defaultSpawn: { x: 8, y: 12 },
    musicTrack: 'mus_b_palace',
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PALACE_BATTLE_ROOM',
    mapFolder: 'BattleFrontier_BattlePalaceBattleRoom',
    slug: 'battle-palace-battle-room',
    defaultSpawn: { x: 6, y: 7 },
    musicTrack: 'mus_b_palace',
    varGraphicsOverrides: {
      OBJ_EVENT_GFX_VAR_0: 'OBJ_EVENT_GFX_SPENSER',
      OBJ_EVENT_GFX_VAR_1: 'OBJ_EVENT_GFX_BRENDAN_NORMAL',
    },
    extraGraphics: ['OBJ_EVENT_GFX_SPENSER'],
  },
]

export function extractAllBattleFactoryInteriors(
  repoDir: string,
  outMapsDir: string,
  outSpritesDir: string,
  publicMapsBase = '/maps/interiors',
): InteriorExtractSummary[] {
  return extractInteriors(
    repoDir,
    BATTLE_FACTORY_INTERIOR_SPECS,
    outMapsDir,
    outSpritesDir,
    publicMapsBase,
  )
}

export const BATTLE_ARENA_INTERIOR_SPECS: InteriorExtractSpec[] = [
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_ARENA_LOBBY',
    mapFolder: 'BattleFrontier_BattleArenaLobby',
    slug: 'battle-arena-lobby',
    defaultSpawn: { x: 7, y: 12 },
    musicTrack: 'mus_b_arena',
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_ARENA_CORRIDOR',
    mapFolder: 'BattleFrontier_BattleArenaCorridor',
    slug: 'battle-arena-corridor',
    defaultSpawn: { x: 9, y: 13 },
    musicTrack: 'mus_b_arena',
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_BATTLE_ARENA_BATTLE_ROOM',
    mapFolder: 'BattleFrontier_BattleArenaBattleRoom',
    slug: 'battle-arena-battle-room',
    defaultSpawn: { x: 6, y: 6 },
    musicTrack: 'mus_b_arena',
    varGraphicsOverrides: {
      OBJ_EVENT_GFX_VAR_0: 'OBJ_EVENT_GFX_GRETA',
      OBJ_EVENT_GFX_VAR_1: 'OBJ_EVENT_GFX_BRENDAN_NORMAL',
    },
    extraGraphics: ['OBJ_EVENT_GFX_GRETA'],
  },
]

export function extractAllBattlePalaceInteriors(
  repoDir: string,
  outMapsDir: string,
  outSpritesDir: string,
  publicMapsBase = '/maps/interiors',
): InteriorExtractSummary[] {
  return extractInteriors(
    repoDir,
    BATTLE_PALACE_INTERIOR_SPECS,
    outMapsDir,
    outSpritesDir,
    publicMapsBase,
  )
}

export const EXCHANGE_CORNER_INTERIOR_SPECS: InteriorExtractSpec[] = [
  {
    mapId: 'MAP_BATTLE_FRONTIER_EXCHANGE_SERVICE_CORNER',
    mapFolder: 'BattleFrontier_ExchangeServiceCorner',
    slug: 'exchange-service-corner',
    defaultSpawn: { x: 7, y: 10 },
    musicTrack: 'mus_b_tower_rs',
  },
]

export function extractAllBattleArenaInteriors(
  repoDir: string,
  outMapsDir: string,
  outSpritesDir: string,
  publicMapsBase = '/maps/interiors',
): InteriorExtractSummary[] {
  return extractInteriors(
    repoDir,
    BATTLE_ARENA_INTERIOR_SPECS,
    outMapsDir,
    outSpritesDir,
    publicMapsBase,
  )
}

export const RECEPTION_GATE_INTERIOR_SPECS: InteriorExtractSpec[] = [
  {
    mapId: 'MAP_BATTLE_FRONTIER_RECEPTION_GATE',
    mapFolder: 'BattleFrontier_ReceptionGate',
    slug: 'reception-gate',
    defaultSpawn: { x: 4, y: 13 },
    musicTrack: 'mus_b_tower_rs',
    extraGraphics: ['OBJ_EVENT_GFX_SCOTT'],
  },
]

export function extractAllExchangeCornerInteriors(
  repoDir: string,
  outMapsDir: string,
  outSpritesDir: string,
  publicMapsBase = '/maps/interiors',
): InteriorExtractSummary[] {
  return extractInteriors(
    repoDir,
    EXCHANGE_CORNER_INTERIOR_SPECS,
    outMapsDir,
    outSpritesDir,
    publicMapsBase,
  )
}

export const RANKING_HALL_INTERIOR_SPECS: InteriorExtractSpec[] = [
  {
    mapId: 'MAP_BATTLE_FRONTIER_RANKING_HALL',
    mapFolder: 'BattleFrontier_RankingHall',
    slug: 'ranking-hall',
    defaultSpawn: { x: 26, y: 14 },
    musicTrack: 'mus_lilycove_museum',
  },
]

export function extractAllReceptionGateInteriors(
  repoDir: string,
  outMapsDir: string,
  outSpritesDir: string,
  publicMapsBase = '/maps/interiors',
): InteriorExtractSummary[] {
  return extractInteriors(
    repoDir,
    RECEPTION_GATE_INTERIOR_SPECS,
    outMapsDir,
    outSpritesDir,
    publicMapsBase,
  )
}

export function extractAllRankingHallInteriors(
  repoDir: string,
  outMapsDir: string,
  outSpritesDir: string,
  publicMapsBase = '/maps/interiors',
): InteriorExtractSummary[] {
  return extractInteriors(
    repoDir,
    RANKING_HALL_INTERIOR_SPECS,
    outMapsDir,
    outSpritesDir,
    publicMapsBase,
  )
}

export const SCOTTS_HOUSE_INTERIOR_SPECS: InteriorExtractSpec[] = [
  {
    mapId: 'MAP_BATTLE_FRONTIER_SCOTTS_HOUSE',
    mapFolder: 'BattleFrontier_ScottsHouse',
    slug: 'scotts-house',
    defaultSpawn: { x: 2, y: 7 },
    musicTrack: 'mus_b_tower_rs',
    extraGraphics: ['OBJ_EVENT_GFX_SCOTT'],
  },
]

export function extractAllScottsHouseInteriors(
  repoDir: string,
  outMapsDir: string,
  outSpritesDir: string,
  publicMapsBase = '/maps/interiors',
): InteriorExtractSummary[] {
  return extractInteriors(
    repoDir,
    SCOTTS_HOUSE_INTERIOR_SPECS,
    outMapsDir,
    outSpritesDir,
    publicMapsBase,
  )
}

export const ARTISAN_CAVE_INTERIOR_SPECS: InteriorExtractSpec[] = [
  {
    mapId: 'MAP_ARTISAN_CAVE_1F',
    mapFolder: 'ArtisanCave_1F',
    slug: 'artisan-cave-1f',
    defaultSpawn: { x: 10, y: 17 },
    musicTrack: 'mus_petalburg_woods',
  },
  {
    mapId: 'MAP_ARTISAN_CAVE_B1F',
    mapFolder: 'ArtisanCave_B1F',
    slug: 'artisan-cave-b1f',
    defaultSpawn: { x: 8, y: 48 },
    musicTrack: 'mus_petalburg_woods',
  },
]

export function extractAllArtisanCaveInteriors(
  repoDir: string,
  outMapsDir: string,
  outSpritesDir: string,
  publicMapsBase = '/maps/interiors',
): InteriorExtractSummary[] {
  return extractInteriors(
    repoDir,
    ARTISAN_CAVE_INTERIOR_SPECS,
    outMapsDir,
    outSpritesDir,
    publicMapsBase,
  )
}

export const POKEMON_CENTER_INTERIOR_SPECS: InteriorExtractSpec[] = [
  {
    mapId: 'MAP_BATTLE_FRONTIER_POKEMON_CENTER_1F',
    mapFolder: 'BattleFrontier_PokemonCenter_1F',
    slug: 'pokemon-center-1f',
    defaultSpawn: { x: 7, y: 8 },
    musicTrack: 'mus_poke_center',
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_POKEMON_CENTER_2F',
    mapFolder: 'BattleFrontier_PokemonCenter_2F',
    slug: 'pokemon-center-2f',
    defaultSpawn: { x: 2, y: 6 },
    musicTrack: 'mus_poke_center',
  },
]

export function extractAllPokemonCenterInteriors(
  repoDir: string,
  outMapsDir: string,
  outSpritesDir: string,
  publicMapsBase = '/maps/interiors',
): InteriorExtractSummary[] {
  return extractInteriors(
    repoDir,
    POKEMON_CENTER_INTERIOR_SPECS,
    outMapsDir,
    outSpritesDir,
    publicMapsBase,
  )
}

export const POKE_MART_INTERIOR_SPECS: InteriorExtractSpec[] = [
  {
    mapId: 'MAP_BATTLE_FRONTIER_MART',
    mapFolder: 'BattleFrontier_Mart',
    slug: 'poke-mart',
    defaultSpawn: { x: 3, y: 7 },
    musicTrack: 'mus_poke_mart',
  },
]

export function extractAllPokeMartInteriors(
  repoDir: string,
  outMapsDir: string,
  outSpritesDir: string,
  publicMapsBase = '/maps/interiors',
): InteriorExtractSummary[] {
  return extractInteriors(
    repoDir,
    POKE_MART_INTERIOR_SPECS,
    outMapsDir,
    outSpritesDir,
    publicMapsBase,
  )
}

export const LOUNGE7_INTERIOR_SPECS: InteriorExtractSpec[] = [
  {
    mapId: 'MAP_BATTLE_FRONTIER_LOUNGE7',
    mapFolder: 'BattleFrontier_Lounge7',
    slug: 'lounge-7',
    defaultSpawn: { x: 4, y: 9 },
    musicTrack: 'mus_b_tower_rs',
  },
]

export function extractAllLounge7Interiors(
  repoDir: string,
  outMapsDir: string,
  outSpritesDir: string,
  publicMapsBase = '/maps/interiors',
): InteriorExtractSummary[] {
  return extractInteriors(
    repoDir,
    LOUNGE7_INTERIOR_SPECS,
    outMapsDir,
    outSpritesDir,
    publicMapsBase,
  )
}

export const LOUNGE3_INTERIOR_SPECS: InteriorExtractSpec[] = [
  {
    mapId: 'MAP_BATTLE_FRONTIER_LOUNGE3',
    mapFolder: 'BattleFrontier_Lounge3',
    slug: 'lounge-3',
    defaultSpawn: { x: 4, y: 9 },
    musicTrack: 'mus_b_tower_rs',
  },
]

export function extractAllLounge3Interiors(
  repoDir: string,
  outMapsDir: string,
  outSpritesDir: string,
  publicMapsBase = '/maps/interiors',
): InteriorExtractSummary[] {
  return extractInteriors(
    repoDir,
    LOUNGE3_INTERIOR_SPECS,
    outMapsDir,
    outSpritesDir,
    publicMapsBase,
  )
}

export const LOUNGE2_INTERIOR_SPECS: InteriorExtractSpec[] = [
  {
    mapId: 'MAP_BATTLE_FRONTIER_LOUNGE2',
    mapFolder: 'BattleFrontier_Lounge2',
    slug: 'lounge-2',
    defaultSpawn: { x: 1, y: 7 },
    musicTrack: 'mus_b_tower_rs',
  },
]

export function extractAllLounge2Interiors(
  repoDir: string,
  outMapsDir: string,
  outSpritesDir: string,
  publicMapsBase = '/maps/interiors',
): InteriorExtractSummary[] {
  return extractInteriors(
    repoDir,
    LOUNGE2_INTERIOR_SPECS,
    outMapsDir,
    outSpritesDir,
    publicMapsBase,
  )
}

export const LOUNGE1_INTERIOR_SPECS: InteriorExtractSpec[] = [
  {
    mapId: 'MAP_BATTLE_FRONTIER_LOUNGE1',
    mapFolder: 'BattleFrontier_Lounge1',
    slug: 'lounge-1',
    defaultSpawn: { x: 4, y: 9 },
    musicTrack: 'mus_b_tower_rs',
  },
]

export function extractAllLounge1Interiors(
  repoDir: string,
  outMapsDir: string,
  outSpritesDir: string,
  publicMapsBase = '/maps/interiors',
): InteriorExtractSummary[] {
  return extractInteriors(
    repoDir,
    LOUNGE1_INTERIOR_SPECS,
    outMapsDir,
    outSpritesDir,
    publicMapsBase,
  )
}

export const LOUNGE5_INTERIOR_SPECS: InteriorExtractSpec[] = [
  {
    mapId: 'MAP_BATTLE_FRONTIER_LOUNGE5',
    mapFolder: 'BattleFrontier_Lounge5',
    slug: 'lounge-5',
    defaultSpawn: { x: 1, y: 7 },
    musicTrack: 'mus_b_tower_rs',
  },
]

export function extractAllLounge5Interiors(
  repoDir: string,
  outMapsDir: string,
  outSpritesDir: string,
  publicMapsBase = '/maps/interiors',
): InteriorExtractSummary[] {
  return extractInteriors(
    repoDir,
    LOUNGE5_INTERIOR_SPECS,
    outMapsDir,
    outSpritesDir,
    publicMapsBase,
  )
}

export const LOUNGE6_INTERIOR_SPECS: InteriorExtractSpec[] = [
  {
    mapId: 'MAP_BATTLE_FRONTIER_LOUNGE6',
    mapFolder: 'BattleFrontier_Lounge6',
    slug: 'lounge-6',
    defaultSpawn: { x: 4, y: 9 },
    musicTrack: 'mus_b_tower_rs',
  },
]

export function extractAllLounge6Interiors(
  repoDir: string,
  outMapsDir: string,
  outSpritesDir: string,
  publicMapsBase = '/maps/interiors',
): InteriorExtractSummary[] {
  return extractInteriors(
    repoDir,
    LOUNGE6_INTERIOR_SPECS,
    outMapsDir,
    outSpritesDir,
    publicMapsBase,
  )
}

export const LOUNGES_4_8_9_INTERIOR_SPECS: InteriorExtractSpec[] = [
  {
    mapId: 'MAP_BATTLE_FRONTIER_LOUNGE4',
    mapFolder: 'BattleFrontier_Lounge4',
    slug: 'lounge-4',
    defaultSpawn: { x: 4, y: 9 },
    musicTrack: 'mus_b_tower_rs',
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_LOUNGE8',
    mapFolder: 'BattleFrontier_Lounge8',
    slug: 'lounge-8',
    defaultSpawn: { x: 4, y: 9 },
    musicTrack: 'mus_b_tower_rs',
  },
  {
    mapId: 'MAP_BATTLE_FRONTIER_LOUNGE9',
    mapFolder: 'BattleFrontier_Lounge9',
    slug: 'lounge-9',
    defaultSpawn: { x: 1, y: 9 },
    musicTrack: 'mus_b_tower_rs',
  },
]

export function extractAllLounges489Interiors(
  repoDir: string,
  outMapsDir: string,
  outSpritesDir: string,
  publicMapsBase = '/maps/interiors',
): InteriorExtractSummary[] {
  return extractInteriors(
    repoDir,
    LOUNGES_4_8_9_INTERIOR_SPECS,
    outMapsDir,
    outSpritesDir,
    publicMapsBase,
  )
}
