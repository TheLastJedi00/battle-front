import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { decode } from 'fast-png'
import { BATTLE_FRONTIER_BUILDINGS } from '../src/logic/buildingManifest'
import {
  parseBehaviorsHeader,
  parseMapBin,
} from '../src/logic/pokeemerald/metatiles'
import {
  stitchHorizontalMaps,
  type RawNpcEvent,
  type RawPokeMapInput,
  type RawSignEvent,
  type RawWarpEvent,
} from '../src/logic/pokeemerald/stitch'
import {
  classifyTerrainTile,
  computeTerrainHeights,
  computeTileColorStats,
  TERRAIN_KIND_ID,
} from '../src/logic/terrainRelief'
import {
  buildFrontierAtlases,
  loadFrontierAnimations,
  loadTileset,
} from './pokeemerald/buildAtlas'
import { ensurePokeemeraldRepo } from './pokeemerald/ensureRepo'
import { extractBattleFrontierAudio } from './pokeemerald/extractAudio'
import { extractAllBuildingAssets } from './pokeemerald/extractBuildingTextures'
import {
  extractAllArtisanCaveInteriors,
  extractAllBattleArenaInteriors,
  extractAllBattleDomeInteriors,
  extractAllBattleFactoryInteriors,
  extractAllBattlePalaceInteriors,
  extractAllBattlePikeInteriors,
  extractAllBattlePyramidInteriors,
  extractAllBattleTowerInteriors,
  extractAllExchangeCornerInteriors,
  extractAllLounge1Interiors,
  extractAllLounge2Interiors,
  extractAllLounge3Interiors,
  extractAllLounge5Interiors,
  extractAllLounge6Interiors,
  extractAllLounge7Interiors,
  extractAllLounges489Interiors,
  extractAllPokemonCenterInteriors,
  extractAllPokeMartInteriors,
  extractAllRankingHallInteriors,
  extractAllReceptionGateInteriors,
  extractAllScottsHouseInteriors,
} from './pokeemerald/extractInteriorMap'
import { extractAllFrontierProps } from './pokeemerald/extractProps'
import { extractBattleFrontierScripts } from './pokeemerald/extractScripts'
import {
  extractFrontierSprites,
  movementTypeToFacing,
} from './pokeemerald/extractSprites'

type LayoutsJson = {
  layouts: {
    id: string
    name: string
    width: number
    height: number
    primary_tileset: string
    secondary_tileset: string
    border_filepath: string
    blockdata_filepath: string
  }[]
}

type PokeMapJson = {
  id: string
  name: string
  layout: string
  connections?: { map: string; offset: number; direction: string }[]
  object_events?: {
    local_id?: string
    graphics_id: string
    x: number
    y: number
    elevation: number
    movement_type: string
    movement_range_x?: number
    movement_range_y?: number
    script?: string
    flag?: string
  }[]
  bg_events?: {
    type: string
    x: number
    y: number
    elevation?: number
    script?: string
  }[]
  warp_events?: {
    x: number
    y: number
    elevation: number
    dest_map: string
    dest_warp_id: string | number
  }[]
}

function loadRawMap(
  repoDir: string,
  layouts: LayoutsJson['layouts'],
  mapFolder: string,
  prefix: string,
): { input: RawPokeMapInput; json: PokeMapJson } {
  const json = JSON.parse(
    readFileSync(resolve(repoDir, 'data/maps', mapFolder, 'map.json'), 'utf8'),
  ) as PokeMapJson

  const layout = layouts.find((l) => l.id === json.layout)
  if (!layout) {
    throw new Error(`Layout "${json.layout}" not found in layouts.json`)
  }

  const mapBytes = readFileSync(resolve(repoDir, layout.blockdata_filepath))
  const cells = parseMapBin(mapBytes, layout.width, layout.height)

  const borderBytes = readFileSync(resolve(repoDir, layout.border_filepath))
  const borderView = new DataView(
    borderBytes.buffer,
    borderBytes.byteOffset,
    borderBytes.byteLength,
  )
  const borderCount = Math.floor(borderBytes.byteLength / 2)
  const borderMetatiles: number[] = []
  for (let i = 0; i < borderCount; i++) {
    borderMetatiles.push(borderView.getUint16(i * 2, true) & 0x03ff)
  }
  const borderSide = Math.max(1, Math.round(Math.sqrt(borderCount)))

  const warps: RawWarpEvent[] = (json.warp_events ?? []).map((w) => ({
    x: w.x,
    y: w.y,
    destMap: w.dest_map,
    destWarpId: typeof w.dest_warp_id === 'string' ? Number.parseInt(w.dest_warp_id, 10) : w.dest_warp_id,
  }))

  const npcs: RawNpcEvent[] = (json.object_events ?? []).map((o, idx) => ({
    id: o.local_id ?? `${prefix}-npc-${idx}`,
    x: o.x,
    y: o.y,
    elevation: o.elevation ?? 3,
    graphicsId: o.graphics_id,
    movementType: o.movement_type ?? 'MOVEMENT_TYPE_FACE_DOWN',
    movementRangeX: o.movement_range_x ?? 0,
    movementRangeY: o.movement_range_y ?? 0,
    scriptId: o.script ?? '0x0',
    flag: o.flag && o.flag !== '0' ? o.flag : undefined,
  }))

  const signs: RawSignEvent[] = (json.bg_events ?? [])
    .filter((b) => b.type === 'sign' && b.script)
    .map((b, idx) => ({
      id: `${prefix}-sign-${idx}`,
      x: b.x,
      y: b.y,
      scriptId: b.script!,
    }))

  return {
    json,
    input: {
      width: layout.width,
      height: layout.height,
      cells,
      borderMetatiles,
      borderWidth: borderSide,
      borderHeight: borderSide,
      warps,
      npcs,
      signs,
    },
  }
}

function main() {
  const repoDir = ensurePokeemeraldRepo()
  const layoutsJson = JSON.parse(
    readFileSync(resolve(repoDir, 'data/layouts/layouts.json'), 'utf8'),
  ) as LayoutsJson

  const behaviorsHeader = readFileSync(
    resolve(repoDir, 'include/constants/metatile_behaviors.h'),
    'utf8',
  )
  const behaviorDefs = parseBehaviorsHeader(behaviorsHeader)

  const west = loadRawMap(repoDir, layoutsJson.layouts, 'BattleFrontier_OutsideWest', 'west')
  const east = loadRawMap(repoDir, layoutsJson.layouts, 'BattleFrontier_OutsideEast', 'east')

  const rightConn = west.json.connections?.find(
    (c) => c.map === 'MAP_BATTLE_FRONTIER_OUTSIDE_EAST' && c.direction === 'right',
  )
  const eastOffsetY = rightConn?.offset ?? 0

  const stitched = stitchHorizontalMaps(west.input, east.input, eastOffsetY)

  const primaryTs = loadTileset(repoDir, 'data/tilesets/primary/general')
  const westTs = loadTileset(repoDir, 'data/tilesets/secondary/battle_frontier_outside_west')
  const eastTs = loadTileset(repoDir, 'data/tilesets/secondary/battle_frontier_outside_east')
  const animSpecs = loadFrontierAnimations(repoDir)

  const outMapDir = resolve('public/maps/battle-frontier')
  const outSpritesDir = resolve('public/sprites/pokeemerald')
  mkdirSync(outMapDir, { recursive: true })
  mkdirSync(outSpritesDir, { recursive: true })

  const atlas = buildFrontierAtlases(
    stitched,
    primaryTs,
    westTs,
    eastTs,
    animSpecs,
    outMapDir,
  )

  // Spawn just north of the Reception Gate exit (main Battle Frontier entrance plaza)
  const receptionNorthWarp = stitched.warps.find(
    (w) => w.destMap === 'MAP_BATTLE_FRONTIER_RECEPTION_GATE' && w.destWarpId === 1,
  )
  let spawn = receptionNorthWarp
    ? { x: receptionNorthWarp.x, y: receptionNorthWarp.y - 1 }
    : { x: 26, y: 60 }

  // Ensure spawn tile is walkable
  if (stitched.cells[spawn.y * stitched.width + spawn.x]?.collision !== 0) {
    for (let dy = -2; dy <= 2; dy++) {
      const cy = spawn.y + dy
      if (stitched.cells[cy * stitched.width + spawn.x]?.collision === 0) {
        spawn = { x: spawn.x, y: cy }
        break
      }
    }
  }
  const spawnCell = stitched.cells[spawn.y * stitched.width + spawn.x]
  const spawnElevation = spawnCell?.elevation || 3

  // Classify each cell's semantic terrain kind & compute 3D terrain heights
  const groundAtlasPng = decode(readFileSync(atlas.groundAtlasPath))
  const stride = atlas.tilePx + atlas.paddingPx * 2
  const statsBySlot = new Map<number, ReturnType<typeof computeTileColorStats>>()

  const terrainKinds = new Array<number>(stitched.cells.length)
  for (let i = 0; i < stitched.cells.length; i++) {
    const slot = atlas.groundGrid[i]
    let stats = statsBySlot.get(slot)
    if (!stats) {
      const cx = slot % atlas.cols
      const cy = Math.floor(slot / atlas.cols)
      stats = computeTileColorStats(
        groundAtlasPng.data as Uint8Array,
        groundAtlasPng.width,
        cx * stride + atlas.paddingPx,
        cy * stride + atlas.paddingPx,
        atlas.tilePx,
      )
      statsBySlot.set(slot, stats)
    }
    const cell = stitched.cells[i]
    const kind = classifyTerrainTile(
      stats,
      cell.collision !== 0,
      atlas.behaviors[i],
      cell.elevation,
      cell.metatileId,
    )
    terrainKinds[i] = TERRAIN_KIND_ID[kind]
  }
  const blockedFlags = stitched.cells.map((c) => c.collision !== 0)
  const terrainHeights = computeTerrainHeights(
    terrainKinds,
    atlas.behaviors,
    stitched.width,
    stitched.height,
    spawn,
    blockedFlags,
  )

  const overheadAtlasPng = decode(readFileSync(atlas.overheadAtlasPath))
  const buildings = extractAllBuildingAssets({
    specs: BATTLE_FRONTIER_BUILDINGS,
    groundAtlas: {
      data: groundAtlasPng.data as Uint8Array,
      width: groundAtlasPng.width,
      height: groundAtlasPng.height,
      cols: atlas.cols,
      tilePx: atlas.tilePx,
      paddingPx: atlas.paddingPx,
    },
    overheadAtlas: {
      data: overheadAtlasPng.data as Uint8Array,
      width: overheadAtlasPng.width,
      height: overheadAtlasPng.height,
      cols: atlas.cols,
      tilePx: atlas.tilePx,
      paddingPx: atlas.paddingPx,
    },
    groundGrid: atlas.groundGrid,
    overheadGrid: atlas.overheadGrid,
    terrainHeights,
    terrainKinds,
    gridWidth: stitched.width,
    gridHeight: stitched.height,
    outTexturesDir: resolve(outSpritesDir, 'buildings'),
    publicTexturesBaseUrl: '/sprites/pokeemerald/buildings',
    modelsDir: resolve('public/models/buildings'),
    publicModelsBaseUrl: '/models/buildings',
  })

  const props = extractAllFrontierProps({
    cells: stitched.cells,
    buildingRects: BATTLE_FRONTIER_BUILDINGS.map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h })),
    groundAtlas: {
      data: groundAtlasPng.data as Uint8Array,
      width: groundAtlasPng.width,
      height: groundAtlasPng.height,
      cols: atlas.cols,
      tilePx: atlas.tilePx,
      paddingPx: atlas.paddingPx,
    },
    overheadAtlas: {
      data: overheadAtlasPng.data as Uint8Array,
      width: overheadAtlasPng.width,
      height: overheadAtlasPng.height,
      cols: atlas.cols,
      tilePx: atlas.tilePx,
      paddingPx: atlas.paddingPx,
    },
    groundGrid: atlas.groundGrid,
    overheadGrid: atlas.overheadGrid,
    terrainHeights,
    terrainKinds,
    blocked: blockedFlags,
    gridWidth: stitched.width,
    gridHeight: stitched.height,
    outTexturesDir: resolve(outSpritesDir, 'props'),
    publicTexturesBaseUrl: '/sprites/pokeemerald/props',
  })

  const spriteMetas = extractFrontierSprites(
    repoDir,
    stitched.npcs.map((n) => n.graphicsId),
    outSpritesDir,
  )

  const dialogues = extractBattleFrontierScripts(repoDir)

  const npcs = stitched.npcs
    .map((n) => {
      const meta = spriteMetas.get(n.graphicsId)
      if (!meta) return null
      return {
        id: n.id,
        x: n.x,
        y: n.y,
        elevation: n.elevation,
        spriteKey: meta.spriteKey,
        facing: movementTypeToFacing(n.movementType),
        widthTiles: meta.widthTiles,
        heightTiles: meta.heightTiles,
        movementType: n.movementType,
        movementRangeX: n.movementRangeX ?? 0,
        movementRangeY: n.movementRangeY ?? 0,
        scriptId: n.scriptId ?? '0x0',
        ...(n.flag ? { flag: n.flag } : {}),
      }
    })
    .filter((n): n is NonNullable<typeof n> => n !== null)

  const frontierJson = {
    version: 2,
    name: 'BattleFrontier_Outside',
    tileSize: 16,
    width: stitched.width,
    height: stitched.height,
    westWidth: west.input.width,
    spawn,
    spawnElevation,
    ground: atlas.groundGrid,
    overhead: atlas.overheadGrid,
    blocked: stitched.cells.map((c) => c.collision !== 0),
    elevation: stitched.cells.map((c) => c.elevation),
    behaviors: atlas.behaviors,
    terrainKinds,
    terrainHeights,
    behaviorConstants: {
      MB_JUMP_EAST: behaviorDefs.MB_JUMP_EAST ?? 0x38,
      MB_JUMP_WEST: behaviorDefs.MB_JUMP_WEST ?? 0x39,
      MB_JUMP_NORTH: behaviorDefs.MB_JUMP_NORTH ?? 0x3a,
      MB_JUMP_SOUTH: behaviorDefs.MB_JUMP_SOUTH ?? 0x3b,
      MB_COUNTER: behaviorDefs.MB_COUNTER ?? 0x80,
    },
    warps: stitched.warps,
    npcs,
    signs: stitched.signs,
    dialogues,
    atlas: {
      groundUrl: '/maps/battle-frontier/ground-atlas.png',
      overheadUrl: '/maps/battle-frontier/overhead-atlas.png',
      animUrl: '/maps/battle-frontier/anim-atlas.png',
      cols: atlas.cols,
      rows: atlas.rows,
      tilePx: atlas.tilePx,
      paddingPx: atlas.paddingPx,
      animations: atlas.animations,
    },
    elevatedObjects: [],
    buildings,
    props,
  }

  const outJsonPath = resolve(outMapDir, 'frontier.json')
  writeFileSync(outJsonPath, `${JSON.stringify(frontierJson)}\n`, 'utf8')

  const audioSummary = extractBattleFrontierAudio(
    repoDir,
    resolve('public/audio/pokeemerald'),
    '/audio/pokeemerald',
  )

  const towerInteriors = extractAllBattleTowerInteriors(
    repoDir,
    resolve('public/maps/interiors'),
    outSpritesDir,
  )
  const domeInteriors = extractAllBattleDomeInteriors(
    repoDir,
    resolve('public/maps/interiors'),
    outSpritesDir,
  )
  const pyramidInteriors = extractAllBattlePyramidInteriors(
    repoDir,
    resolve('public/maps/interiors'),
    outSpritesDir,
  )
  const pikeInteriors = extractAllBattlePikeInteriors(
    repoDir,
    resolve('public/maps/interiors'),
    outSpritesDir,
  )
  const factoryInteriors = extractAllBattleFactoryInteriors(
    repoDir,
    resolve('public/maps/interiors'),
    outSpritesDir,
  )
  const palaceInteriors = extractAllBattlePalaceInteriors(
    repoDir,
    resolve('public/maps/interiors'),
    outSpritesDir,
  )
  const arenaInteriors = extractAllBattleArenaInteriors(
    repoDir,
    resolve('public/maps/interiors'),
    outSpritesDir,
  )
  const exchangeInteriors = extractAllExchangeCornerInteriors(
    repoDir,
    resolve('public/maps/interiors'),
    outSpritesDir,
  )
  const gateInteriors = extractAllReceptionGateInteriors(
    repoDir,
    resolve('public/maps/interiors'),
    outSpritesDir,
  )
  const rankingInteriors = extractAllRankingHallInteriors(
    repoDir,
    resolve('public/maps/interiors'),
    outSpritesDir,
  )
  const scottInteriors = extractAllScottsHouseInteriors(
    repoDir,
    resolve('public/maps/interiors'),
    outSpritesDir,
  )
  const caveInteriors = extractAllArtisanCaveInteriors(
    repoDir,
    resolve('public/maps/interiors'),
    outSpritesDir,
  )
  const pokeCenterInteriors = extractAllPokemonCenterInteriors(
    repoDir,
    resolve('public/maps/interiors'),
    outSpritesDir,
  )
  const martInteriors = extractAllPokeMartInteriors(
    repoDir,
    resolve('public/maps/interiors'),
    outSpritesDir,
  )
  const lounge7Interiors = extractAllLounge7Interiors(
    repoDir,
    resolve('public/maps/interiors'),
    outSpritesDir,
  )
  const lounge3Interiors = extractAllLounge3Interiors(
    repoDir,
    resolve('public/maps/interiors'),
    outSpritesDir,
  )
  const lounge2Interiors = extractAllLounge2Interiors(
    repoDir,
    resolve('public/maps/interiors'),
    outSpritesDir,
  )
  const lounge1Interiors = extractAllLounge1Interiors(
    repoDir,
    resolve('public/maps/interiors'),
    outSpritesDir,
  )
  const lounge5Interiors = extractAllLounge5Interiors(
    repoDir,
    resolve('public/maps/interiors'),
    outSpritesDir,
  )
  const lounge6Interiors = extractAllLounge6Interiors(
    repoDir,
    resolve('public/maps/interiors'),
    outSpritesDir,
  )
  const lounges489Interiors = extractAllLounges489Interiors(
    repoDir,
    resolve('public/maps/interiors'),
    outSpritesDir,
  )
  const allInteriors = [
    ...towerInteriors,
    ...domeInteriors,
    ...pyramidInteriors,
    ...pikeInteriors,
    ...factoryInteriors,
    ...palaceInteriors,
    ...arenaInteriors,
    ...exchangeInteriors,
    ...gateInteriors,
    ...rankingInteriors,
    ...scottInteriors,
    ...caveInteriors,
    ...pokeCenterInteriors,
    ...martInteriors,
    ...lounge7Interiors,
    ...lounge3Interiors,
    ...lounge2Interiors,
    ...lounge1Interiors,
    ...lounge5Interiors,
    ...lounge6Interiors,
    ...lounges489Interiors,
  ]
  console.table(
    allInteriors.map((i) => ({
      slug: i.slug,
      size: `${i.width}x${i.height}`,
      wallCells: i.structure.walls,
      counters: i.structure.counters,
      furniture: i.structure.furniture,
    })),
  )
  const totalInteriors =
    towerInteriors.length +
    domeInteriors.length +
    pyramidInteriors.length +
    pikeInteriors.length +
    factoryInteriors.length +
    palaceInteriors.length +
    arenaInteriors.length +
    exchangeInteriors.length +
    gateInteriors.length +
    rankingInteriors.length +
    scottInteriors.length +
    caveInteriors.length +
    pokeCenterInteriors.length +
    martInteriors.length +
    lounge7Interiors.length +
    lounge3Interiors.length +
    lounge2Interiors.length +
    lounge1Interiors.length +
    lounge5Interiors.length +
    lounge6Interiors.length +
    lounges489Interiors.length

  const kindCounts = terrainKinds.reduce<Record<number, number>>((acc, k) => {
    acc[k] = (acc[k] ?? 0) + 1
    return acc
  }, {})
  const propCounts = props.reduce<Record<string, number>>((acc, p) => {
    acc[p.kind] = (acc[p.kind] ?? 0) + 1
    return acc
  }, {})

  console.log(
    `Imported Battle Frontier (${stitched.width}x${stitched.height}): ` +
      `${atlas.usedMetatileIds.length} unique metatiles, ` +
      `${atlas.animations.length} animated slots, ` +
      `${stitched.warps.length} warps, ${npcs.length} NPCs, ${stitched.signs.length} signs, ` +
      `${Object.keys(dialogues.texts).length} texts / ${Object.keys(dialogues.scripts).length} scripts, ` +
      `${buildings.length} 3D buildings, ${props.length} 3D props (${JSON.stringify(propCounts)}), ` +
      `audio=${audioSummary.trackCount} BGMs/${audioSummary.sfxCount} SFX/${audioSummary.cryCount} cries/${audioSummary.sampleCount} samples, ` +
      `interiors=${totalInteriors} rooms, ` +
      `terrainKinds=${JSON.stringify(kindCounts)} -> ${outJsonPath}`,
  )
}

main()
