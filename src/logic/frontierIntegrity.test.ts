import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { AudioManifest } from '../audio/types'
import { DIRECTION_VECTORS } from './grid'
import { INTERIOR_STRUCTURE_MANIFEST } from '../../scripts/pokeemerald/interiorStructureManifest'
import { INTERIOR_MAP_URLS, isInteriorMapJson, parseInteriorMap } from './interiorMap'
import { computeReachable } from './interiorStructure'
import { parseMapBin } from './pokeemerald/metatiles'
import { createNpcRuntimeState } from './npcMovement'
import { buildInteractionSteps } from './npcScripts'
import type { DialogueDatabase, InteriorMapJson, NpcPlacement, SignPlacement } from './types'

const FRONTIER_JSON_PATH = resolve('public/maps/battle-frontier/frontier.json')
const HAS_IMPORTED_MAP = existsSync(FRONTIER_JSON_PATH)

type RawFrontierJson = {
  version: number
  width: number
  height: number
  spawn: { x: number; y: number }
  spawnElevation: number
  overhead: number[]
  blocked: boolean[]
  elevation: number[]
  behaviors: number[]
  behaviorConstants: {
    MB_JUMP_EAST: number
    MB_JUMP_WEST: number
    MB_JUMP_NORTH: number
    MB_JUMP_SOUTH: number
  }
  warps: { x: number; y: number; destMap: string; destWarpId: number }[]
  npcs: NpcPlacement[]
  signs?: SignPlacement[]
  dialogues?: DialogueDatabase
  buildings?: {
    id: string
    kind: string
    baseY: number
    palette: { roof: string; wall: string; dark: string }
    textures: { facadeUrl?: string; doorUrl?: string; signUrl?: string }
  }[]
  props?: {
    id: string
    kind: string
    x: number
    y: number
    w: number
    h: number
    baseY: number
  }[]
  atlas: {
    animations: { atlasIndex: number; frames: { x: number; y: number }[] }[]
  }
}

describe.skipIf(!HAS_IMPORTED_MAP)('Battle Frontier imported map integrity', () => {
  it('classifica a estrutura 3D dos 47 interiores sem alterar a lógica', () => {
    const vendorDir = resolve('vendor/pokeemerald-expansion')
    const hasVendor = existsSync(resolve(vendorDir, 'data/layouts/layouts.json'))
    const layouts = hasVendor
      ? (
          JSON.parse(readFileSync(resolve(vendorDir, 'data/layouts/layouts.json'), 'utf8')) as {
            layouts: { id: string; blockdata_filepath: string }[]
          }
        ).layouts
      : []

    const entries = Object.entries(INTERIOR_MAP_URLS)
    expect(entries).toHaveLength(47)
    for (const [mapId, publicUrl] of entries) {
      const slug = publicUrl.split('/').pop()!.replace(/\.json$/, '')
      const raw = JSON.parse(
        readFileSync(resolve('public', publicUrl.replace(/^\//, '')), 'utf8'),
      ) as InteriorMapJson
      const total = raw.width * raw.height
      const s = raw.structure
      expect(s, `${mapId} sem structure`).toBeDefined()
      if (!s) continue
      expect(s.cellKinds).toHaveLength(total)
      expect(s.wallHeights).toHaveLength(raw.width)
      expect(s.floorFillSlot, `${mapId} floorFillSlot`).toBeGreaterThan(0)

      const overrides = INTERIOR_STRUCTURE_MANIFEST[slug]
      if (!overrides.noBackWall) {
        expect(Math.max(...s.wallHeights), `${mapId} sem parede de fundo`).toBeGreaterThan(0)
      }

      // Nenhuma célula andável alcançável vira estrutura 3D (salvo paredes forçadas)
      const forced = new Set<number>([
        ...(overrides.wallRows ?? []).flatMap((y) =>
          Array.from({ length: raw.width }, (_, x) => y * raw.width + x),
        ),
        ...(overrides.wallCells ?? []).map((p) => p.y * raw.width + p.x),
      ])
      const reachable = computeReachable(raw.width, raw.height, raw.blocked, [
        ...raw.warps.map((w) => ({ x: w.x, y: w.y })),
        raw.spawn,
        ...raw.npcs.map((n) => ({ x: n.x, y: n.y })),
      ])
      for (let i = 0; i < total; i++) {
        if (!reachable[i] || raw.blocked[i] || forced.has(i)) continue
        expect(
          s.cellKinds[i],
          `${mapId} (${i % raw.width},${Math.floor(i / raw.width)}) andável virou ${s.cellKinds[i]}`,
        ).toBe('floor')
      }

      const mbCounter = raw.behaviorConstants?.MB_COUNTER ?? 0x80
      raw.behaviors.forEach((b, i) => {
        if (b === mbCounter) expect(s.cellKinds[i], `${mapId} MB_COUNTER ${i}`).toBe('counter')
      })

      // Lógica intacta: colisão e elevação idênticas ao map.bin original
      if (hasVendor) {
        const mapJson = JSON.parse(
          readFileSync(resolve(vendorDir, 'data/maps', raw.name, 'map.json'), 'utf8'),
        ) as { layout: string }
        const layout = layouts.find((l) => l.id === mapJson.layout)
        expect(layout, `${mapId} layout`).toBeDefined()
        const cells = parseMapBin(
          readFileSync(resolve(vendorDir, layout!.blockdata_filepath)),
          raw.width,
          raw.height,
        )
        expect(raw.blocked).toEqual(cells.map((c) => c.collision !== 0))
        expect(raw.elevation).toEqual(cells.map((c) => c.elevation))
      }
    }
  })


  const data = HAS_IMPORTED_MAP
    ? (JSON.parse(readFileSync(FRONTIER_JSON_PATH, 'utf8')) as RawFrontierJson)
    : (null as unknown as RawFrontierJson)

  it('possui dimensões completas West+East, animações, NPCs e warps das 7 instalações', () => {
    expect(data.version).toBe(2)
    expect(data.width).toBeGreaterThan(80)
    expect(data.height).toBeGreaterThan(50)
    expect(data.npcs.length).toBeGreaterThan(20)
    expect(data.atlas.animations.length).toBeGreaterThan(0)

    const destMaps = new Set(data.warps.map((w) => w.destMap))
    const facilities = [
      'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY',
      'MAP_BATTLE_FRONTIER_BATTLE_DOME_LOBBY',
      'MAP_BATTLE_FRONTIER_BATTLE_PALACE_LOBBY',
      'MAP_BATTLE_FRONTIER_BATTLE_ARENA_LOBBY',
      'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_LOBBY',
      'MAP_BATTLE_FRONTIER_BATTLE_PIKE_LOBBY',
      'MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_LOBBY',
    ]
    for (const facility of facilities) {
      expect(destMaps.has(facility), `missing warp for ${facility}`).toBe(true)
    }
  })

  it('spawn está livre e BFS com elevação alcança todas as 7 instalações em West e East', () => {
    const idx = (x: number, y: number) => y * data.width + x
    expect(data.blocked[idx(data.spawn.x, data.spawn.y)]).toBe(false)

    const canElev = (fromE: number, toE: number) =>
      fromE === toE || fromE === 0 || toE === 0 || fromE === 15 || toE === 15

    const visited = new Set<string>()
    const queue: { x: number; y: number; elev: number }[] = [
      { x: data.spawn.x, y: data.spawn.y, elev: data.spawnElevation },
    ]
    visited.add(`${data.spawn.x},${data.spawn.y},${data.spawnElevation}`)
    const reachedCoords = new Set<string>([`${data.spawn.x},${data.spawn.y}`])

    while (queue.length > 0) {
      const curr = queue.shift()!
      for (const delta of Object.values(DIRECTION_VECTORS)) {
        const nx = curr.x + delta.x
        const ny = curr.y + delta.y
        if (nx < 0 || nx >= data.width || ny < 0 || ny >= data.height) continue
        const ni = idx(nx, ny)
        if (data.blocked[ni]) continue
        const toElev = data.elevation[ni]
        if (!canElev(curr.elev, toElev)) continue
        const nextElev = toElev === 0 || toElev === 15 ? curr.elev : toElev
        const stateKey = `${nx},${ny},${nextElev}`
        if (!visited.has(stateKey)) {
          visited.add(stateKey)
          reachedCoords.add(`${nx},${ny}`)
          queue.push({ x: nx, y: ny, elev: nextElev })
        }
      }
    }

    const facilities = [
      'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY',
      'MAP_BATTLE_FRONTIER_BATTLE_DOME_LOBBY',
      'MAP_BATTLE_FRONTIER_BATTLE_PALACE_LOBBY',
      'MAP_BATTLE_FRONTIER_BATTLE_ARENA_LOBBY',
      'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_LOBBY',
      'MAP_BATTLE_FRONTIER_BATTLE_PIKE_LOBBY',
      'MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_LOBBY',
    ]

    for (const facility of facilities) {
      const warp = data.warps.find((w) => w.destMap === facility)!
      const adjacentReached =
        reachedCoords.has(`${warp.x},${warp.y}`) ||
        reachedCoords.has(`${warp.x},${warp.y + 1}`) ||
        reachedCoords.has(`${warp.x},${warp.y - 1}`) ||
        reachedCoords.has(`${warp.x + 1},${warp.y}`) ||
        reachedCoords.has(`${warp.x - 1},${warp.y}`)
      expect(adjacentReached, `facility ${facility} at (${warp.x},${warp.y}) should be reachable`).toBe(
        true,
      )
    }
  })

  it('exporta todas as 24 construções 3D com texturas extraídas, paletas válidas e sem buracos -1.10', () => {
    expect(data.warps.length).toBe(25)
    expect(data.buildings?.length).toBe(24)

    for (const b of data.buildings ?? []) {
      expect(b.baseY, `building ${b.id} should not sit in a -1.10 pit`).toBeGreaterThan(-1.0)
      expect(b.palette.roof).toMatch(/^#[0-9a-f]{6}$/i)
      expect(b.palette.wall).toMatch(/^#[0-9a-f]{6}$/i)
      expect(b.textures.facadeUrl).toBeTruthy()
      expect(b.textures.doorUrl).toBeTruthy()
      const facadeDisk = resolve('public', b.textures.facadeUrl!.replace(/^\//, ''))
      const doorDisk = resolve('public', b.textures.doorUrl!.replace(/^\//, ''))
      expect(existsSync(facadeDisk), `missing ${facadeDisk}`).toBe(true)
      expect(existsSync(doorDisk), `missing ${doorDisk}`).toBe(true)
    }
  })

  it('exporta props 3D completos, texturas de bandeira/placa e corredores livres sob os arcos', () => {
    const props = data.props ?? []
    expect(props.length).toBeGreaterThan(400)

    const byKind = props.reduce<Record<string, number>>((acc, p) => {
      acc[p.kind] = (acc[p.kind] ?? 0) + 1
      return acc
    }, {})

    expect(byKind['entrance-arch']).toBe(3)
    expect(byKind['arena-arch']).toBe(1)
    expect(byKind['palm-tree']).toBeGreaterThan(50)
    expect(byKind['round-tree']).toBeGreaterThan(5)
    expect(byKind['hedge']).toBeGreaterThan(50)
    expect(byKind['round-bush']).toBeGreaterThan(20)
    expect(byKind['potted-shrub']).toBeGreaterThan(4)
    expect(byKind['small-rock']).toBeGreaterThan(5)
    expect(byKind['rock-mound']).toBeGreaterThanOrEqual(4)
    expect(byKind['flower-patch']).toBeGreaterThan(100)
    expect(byKind['flower-planter']).toBeGreaterThanOrEqual(4)
    expect(byKind['flag']).toBeGreaterThan(15)
    expect(byKind['signpost']).toBeGreaterThan(4)
    expect(byKind['bench']).toBeGreaterThan(4)

    // Pass-under corridors under the 3 entrance arches (x=26, y=48..60) & Battle Arena arch (x=95, y=36..38)
    for (let y = 48; y <= 60; y++) {
      const i = y * data.width + 26
      expect(data.blocked[i], `entrance arch corridor (26,${y}) must stay walkable`).toBe(false)
      expect(data.overhead[i], `entrance arch corridor (26,${y}) must clear old 2D overhead`).toBe(0)
    }
    for (let y = 36; y <= 38; y++) {
      const i = y * data.width + 95
      expect(data.blocked[i], `Battle Arena arch corridor (95,${y}) must stay walkable`).toBe(false)
      expect(data.overhead[i], `Battle Arena arch corridor (95,${y}) must clear old 2D overhead`).toBe(0)
    }

    expect(existsSync(resolve('public/sprites/pokeemerald/props/frontier-flag.png'))).toBe(true)
    expect(existsSync(resolve('public/sprites/pokeemerald/props/frontier-sign.png'))).toBe(true)
  })

  it('exporta os 50 NPCs com movementType/range/script, as 13 placas e todos os diálogos resolvidos', () => {
    expect(data.npcs).toHaveLength(50)
    expect(data.signs).toHaveLength(13)
    expect(data.dialogues).toBeDefined()

    const moverCount = data.npcs.filter(
      (n) =>
        n.movementType?.startsWith('MOVEMENT_TYPE_WANDER_') ||
        n.movementType?.startsWith('MOVEMENT_TYPE_WALK_'),
    ).length
    const turnerCount = data.npcs.filter(
      (n) =>
        n.movementType === 'MOVEMENT_TYPE_LOOK_AROUND' ||
        n.movementType?.startsWith('MOVEMENT_TYPE_ROTATE_') ||
        n.movementType?.includes('_AND_'),
    ).length

    expect(moverCount).toBe(18)
    expect(turnerCount).toBeGreaterThanOrEqual(12)

    // All 49 interactable NPCs (50 minus SS Tidal 0x0) must resolve non-empty interaction steps
    const interactableNpcs = data.npcs.filter((n) => n.scriptId && n.scriptId !== '0x0')
    expect(interactableNpcs).toHaveLength(49)
    for (const npc of interactableNpcs) {
      expect(typeof npc.movementRangeX).toBe('number')
      expect(typeof npc.movementRangeY).toBe('number')
      const runtime = createNpcRuntimeState(npc, () => 0.5)
      const steps = buildInteractionSteps({ kind: 'npc', npc: runtime }, data.dialogues, {}, 'BRENDAN')
      expect(steps.length, `NPC ${npc.id} (${npc.scriptId}) must produce interaction steps`).toBeGreaterThan(0)
    }

    // All 13 signs must be within bounds and resolve non-empty dialogue messages
    for (const sign of data.signs ?? []) {
      expect(sign.x).toBeGreaterThanOrEqual(0)
      expect(sign.x).toBeLessThan(data.width)
      expect(sign.y).toBeGreaterThanOrEqual(0)
      expect(sign.y).toBeLessThan(data.height)
      const steps = buildInteractionSteps({ kind: 'sign', sign }, data.dialogues, {}, 'BRENDAN')
      expect(steps.length, `Sign ${sign.id} (${sign.scriptId}) must resolve text`).toBeGreaterThan(0)
    }
  })

  it('exporta audio-manifest.json com 8 músicas, 7 SFX, 2 cries e todos os .wav em disco', () => {
    const manifestPath = resolve('public/audio/pokeemerald/audio-manifest.json')
    expect(existsSync(manifestPath)).toBe(true)

    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as AudioManifest
    expect(manifest.version).toBe(1)
    expect(manifest.tracks.length).toBeGreaterThanOrEqual(8)

    for (const track of manifest.tracks) {
      const song = manifest.music[track.id]
      expect(song, `missing music ${track.id}`).toBeDefined()
      expect(song.events.length).toBeGreaterThan(100)
      expect(song.loopEndSec).toBeGreaterThan(song.loopStartSec)
    }

    for (const sfxId of [
      'blip',
      'select',
      'cancel',
      'wall-hit',
      'ledge',
      'sudowoodo-shake',
      'water',
      'door',
      'exit',
      'sliding-door',
      'elevator',
      'ding-dong',
      'applause',
      'heal',
    ]) {
      expect(manifest.sfx[sfxId]?.events.length, `missing sfx ${sfxId}`).toBeGreaterThan(0)
    }

    for (const cryId of ['zigzagoon-cry', 'sudowoodo-cry', 'skitty-cry', 'meowth-cry']) {
      const cry = manifest.cries[cryId]
      expect(cry, `missing cry ${cryId}`).toBeDefined()
      const diskPath = resolve('public', cry.url.replace(/^\//, ''))
      expect(existsSync(diskPath), `missing cry file ${diskPath}`).toBe(true)
    }

    expect(Object.keys(manifest.samples).length).toBeGreaterThan(20)
    for (const sample of Object.values(manifest.samples)) {
      const diskPath = resolve('public', sample.url.replace(/^\//, ''))
      expect(existsSync(diskPath), `missing sample file ${diskPath}`).toBe(true)
    }

    // Drumset base note offset must be preserved (e.g. voicegroup_frlg_drumset -> 36)
    expect(manifest.voicegroupOffsets?.['voicegroup_frlg_drumset']).toBe(36)
  })

  it('exporta todos os interiores registrados em public/maps/interiors/ com atlases, MB_COUNTER e scripts resolvidos', () => {
    const entries = Object.entries(INTERIOR_MAP_URLS)
    expect(entries.length).toBeGreaterThanOrEqual(7)

    for (const [mapId, publicUrl] of entries) {
      const jsonPath = resolve('public', publicUrl.replace(/^\//, ''))
      expect(existsSync(jsonPath), `missing interior JSON ${jsonPath}`).toBe(true)

      const raw = JSON.parse(readFileSync(jsonPath, 'utf8')) as InteriorMapJson
      expect(isInteriorMapJson(raw), `invalid InteriorMapJson for ${mapId}`).toBe(true)
      expect(raw.id).toBe(mapId)
      expect(raw.kind).toBe('interior')
      expect(raw.musicTrack).toBeTruthy()

      const groundPng = resolve('public', raw.atlas.groundUrl.replace(/^\//, ''))
      const overheadPng = resolve('public', raw.atlas.overheadUrl.replace(/^\//, ''))
      expect(existsSync(groundPng), `missing ${groundPng}`).toBe(true)
      expect(existsSync(overheadPng), `missing ${overheadPng}`).toBe(true)

      const parsed = parseInteriorMap(raw)
      expect(parsed.kind).toBe('interior')
      expect(parsed.width).toBeGreaterThan(0)
      expect(parsed.height).toBeGreaterThan(0)
    }

    // BattleTowerLobby specific structural assertions
    const lobbyPath = resolve(
      'public',
      INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY.replace(/^\//, ''),
    )
    const lobby = JSON.parse(readFileSync(lobbyPath, 'utf8')) as InteriorMapJson
    expect(lobby.width).toBe(25)
    expect(lobby.height).toBe(10)
    expect(lobby.npcs).toHaveLength(9)
    expect(lobby.signs).toHaveLength(5)
    expect(lobby.warps).toHaveLength(3)
    expect(lobby.behaviorConstants?.MB_COUNTER).toBe(0x80)
    expect(lobby.behaviors.includes(lobby.behaviorConstants?.MB_COUNTER ?? 0x80)).toBe(true)

    for (const npc of lobby.npcs) {
      const rt = createNpcRuntimeState(npc, () => 0.5)
      const steps = buildInteractionSteps({ kind: 'npc', npc: rt }, lobby.dialogues, {}, 'BRENDAN')
      expect(steps.length, `Lobby NPC ${npc.id} (${npc.scriptId}) must resolve steps`).toBeGreaterThan(0)
    }
    for (const sign of lobby.signs) {
      const steps = buildInteractionSteps({ kind: 'sign', sign }, lobby.dialogues, {}, 'BRENDAN')
      expect(steps.length, `Lobby sign ${sign.id} (${sign.scriptId}) must resolve steps`).toBeGreaterThan(0)
    }

    // MultiPartnerRoom — 1 attendant + 8 partners must all resolve steps
    const salonPath = resolve(
      'public',
      INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_PARTNER_ROOM.replace(/^\//, ''),
    )
    const salon = JSON.parse(readFileSync(salonPath, 'utf8')) as InteriorMapJson
    expect(salon.npcs).toHaveLength(9)
    for (const npc of salon.npcs) {
      const rt = createNpcRuntimeState(npc, () => 0.5)
      const steps = buildInteractionSteps({ kind: 'npc', npc: rt }, salon.dialogues, {}, 'BRENDAN')
      expect(steps.length, `Salon NPC ${npc.id} (${npc.scriptId}) must resolve steps`).toBeGreaterThan(0)
    }

    // BattleDomeLobby — 6 NPCs + 4 signs must all resolve steps
    const domeLobbyPath = resolve(
      'public',
      INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_BATTLE_DOME_LOBBY.replace(/^\//, ''),
    )
    const domeLobby = JSON.parse(readFileSync(domeLobbyPath, 'utf8')) as InteriorMapJson
    expect(domeLobby.width).toBe(23)
    expect(domeLobby.height).toBe(17)
    expect(domeLobby.npcs).toHaveLength(6)
    expect(domeLobby.signs).toHaveLength(4)
    for (const npc of domeLobby.npcs) {
      const rt = createNpcRuntimeState(npc, () => 0.5)
      const steps = buildInteractionSteps({ kind: 'npc', npc: rt }, domeLobby.dialogues, {}, 'BRENDAN')
      expect(steps.length, `Dome NPC ${npc.id} (${npc.scriptId}) must resolve steps`).toBeGreaterThan(0)
    }
    for (const sign of domeLobby.signs) {
      const steps = buildInteractionSteps({ kind: 'sign', sign }, domeLobby.dialogues, {}, 'BRENDAN')
      expect(steps.length, `Dome sign ${sign.id} (${sign.scriptId}) must resolve steps`).toBeGreaterThan(0)
    }

    // BattlePyramidLobby + Top + brandon.png
    const pyramidLobbyPath = resolve(
      'public',
      INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_LOBBY.replace(/^\//, ''),
    )
    const pyramidLobby = JSON.parse(readFileSync(pyramidLobbyPath, 'utf8')) as InteriorMapJson
    expect(pyramidLobby.width).toBe(15)
    expect(pyramidLobby.height).toBe(18)
    expect(pyramidLobby.npcs).toHaveLength(4)
    expect(pyramidLobby.signs).toHaveLength(2)
    expect(existsSync(resolve('public/sprites/pokeemerald/brandon.png'))).toBe(true)
    for (const npc of pyramidLobby.npcs) {
      const rt = createNpcRuntimeState(npc, () => 0.5)
      const steps = buildInteractionSteps({ kind: 'npc', npc: rt }, pyramidLobby.dialogues, {}, 'BRENDAN')
      expect(steps.length, `Pyramid NPC ${npc.id} must resolve steps`).toBeGreaterThan(0)
    }

    // BattlePike 6 rooms + 23 coord_events
    const pikeLobbyPath = resolve(
      'public',
      INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_BATTLE_PIKE_LOBBY.replace(/^\//, ''),
    )
    const pikeLobby = JSON.parse(readFileSync(pikeLobbyPath, 'utf8')) as InteriorMapJson
    expect(pikeLobby.npcs).toHaveLength(4)
    expect(pikeLobby.signs).toHaveLength(2)
    let pikeCoords = 0
    for (const key of [
      'MAP_BATTLE_FRONTIER_BATTLE_PIKE_THREE_PATH_ROOM',
      'MAP_BATTLE_FRONTIER_BATTLE_PIKE_ROOM_NORMAL',
      'MAP_BATTLE_FRONTIER_BATTLE_PIKE_ROOM_WILD_MONS',
    ]) {
      const p = resolve('public', INTERIOR_MAP_URLS[key].replace(/^\//, ''))
      const raw = JSON.parse(readFileSync(p, 'utf8')) as InteriorMapJson
      pikeCoords += raw.coordEvents.length
    }
    expect(pikeCoords).toBe(23)

    // BattleFactory 3 rooms + noland.png
    const factoryLobbyPath = resolve(
      'public',
      INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_BATTLE_FACTORY_LOBBY.replace(/^\//, ''),
    )
    const factoryLobby = JSON.parse(readFileSync(factoryLobbyPath, 'utf8')) as InteriorMapJson
    expect(factoryLobby.npcs).toHaveLength(6)
    expect(factoryLobby.signs).toHaveLength(3)
    expect(existsSync(resolve('public/sprites/pokeemerald/noland.png'))).toBe(true)

    // BattlePalace 3 rooms + spenser.png + roaming Pokémon sprites
    const palaceLobbyPath = resolve(
      'public',
      INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_BATTLE_PALACE_LOBBY.replace(/^\//, ''),
    )
    const palaceLobby = JSON.parse(readFileSync(palaceLobbyPath, 'utf8')) as InteriorMapJson
    expect(palaceLobby.npcs).toHaveLength(6)
    expect(palaceLobby.signs).toHaveLength(3)
    expect(existsSync(resolve('public/sprites/pokeemerald/spenser.png'))).toBe(true)
    expect(existsSync(resolve('public/sprites/pokeemerald/azurill.png'))).toBe(true)

    // BattleArena 3 rooms + greta.png
    const arenaLobbyPath = resolve(
      'public',
      INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_BATTLE_ARENA_LOBBY.replace(/^\//, ''),
    )
    const arenaLobby = JSON.parse(readFileSync(arenaLobbyPath, 'utf8')) as InteriorMapJson
    expect(arenaLobby.npcs).toHaveLength(5)
    expect(arenaLobby.signs).toHaveLength(2)
    expect(existsSync(resolve('public/sprites/pokeemerald/greta.png'))).toBe(true)

    // Exchange Service Corner — 9 NPCs
    const exPath = resolve(
      'public',
      INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_EXCHANGE_SERVICE_CORNER.replace(/^\//, ''),
    )
    const ex = JSON.parse(readFileSync(exPath, 'utf8')) as InteriorMapJson
    expect(ex.npcs).toHaveLength(9)
    expect(ex.musicTrack).toBe('mus_b_tower_rs')

    // Reception Gate — 5 NPCs, 2 warps, scott.png
    const gatePath = resolve(
      'public',
      INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_RECEPTION_GATE.replace(/^\//, ''),
    )
    const gate = JSON.parse(readFileSync(gatePath, 'utf8')) as InteriorMapJson
    expect(gate.npcs).toHaveLength(5)
    expect(gate.warps).toHaveLength(2)
    expect(existsSync(resolve('public/sprites/pokeemerald/scott.png'))).toBe(true)

    // Ranking Hall — 53x15, 12 signs, mus_lilycove_museum
    const rankPath = resolve(
      'public',
      INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_RANKING_HALL.replace(/^\//, ''),
    )
    const rank = JSON.parse(readFileSync(rankPath, 'utf8')) as InteriorMapJson
    expect(rank.width).toBe(53)
    expect(rank.height).toBe(15)
    expect(rank.signs).toHaveLength(12)
    expect(rank.musicTrack).toBe('mus_lilycove_museum')

    // Scott's House — 6x8, 1 NPC, 17 texts, mus_b_tower_rs
    const scottPath = resolve(
      'public',
      INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_SCOTTS_HOUSE.replace(/^\//, ''),
    )
    const scottHouse = JSON.parse(readFileSync(scottPath, 'utf8')) as InteriorMapJson
    expect(scottHouse.width).toBe(6)
    expect(scottHouse.height).toBe(8)
    expect(scottHouse.npcs).toHaveLength(1)
    expect(Object.keys(scottHouse.dialogues.texts)).toHaveLength(17)
    expect(scottHouse.musicTrack).toBe('mus_b_tower_rs')

    // Artisan Cave 1F & B1F — 21x22 + 46x54, 2 item balls, 4 hidden_item signs, mus_petalburg_woods
    const cave1f = JSON.parse(
      readFileSync(
        resolve('public', INTERIOR_MAP_URLS.MAP_ARTISAN_CAVE_1F.replace(/^\//, '')),
        'utf8',
      ),
    ) as InteriorMapJson
    const caveB1f = JSON.parse(
      readFileSync(
        resolve('public', INTERIOR_MAP_URLS.MAP_ARTISAN_CAVE_B1F.replace(/^\//, '')),
        'utf8',
      ),
    ) as InteriorMapJson
    expect(cave1f.width).toBe(21)
    expect(cave1f.height).toBe(22)
    expect(cave1f.npcs).toHaveLength(1)
    expect(cave1f.musicTrack).toBe('mus_petalburg_woods')
    expect(caveB1f.width).toBe(46)
    expect(caveB1f.height).toBe(54)
    expect(caveB1f.npcs).toHaveLength(1)
    expect(caveB1f.signs).toHaveLength(4)
    expect(caveB1f.musicTrack).toBe('mus_petalburg_woods')

    // Pokémon Center 1F & 2F — 5 + 4 NPCs, mus_poke_center, nurse + skitty sprites
    const pc1f = JSON.parse(
      readFileSync(
        resolve('public', INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_POKEMON_CENTER_1F.replace(/^\//, '')),
        'utf8',
      ),
    ) as InteriorMapJson
    const pc2f = JSON.parse(
      readFileSync(
        resolve('public', INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_POKEMON_CENTER_2F.replace(/^\//, '')),
        'utf8',
      ),
    ) as InteriorMapJson
    expect(pc1f.npcs).toHaveLength(5)
    expect(pc1f.musicTrack).toBe('mus_poke_center')
    expect(pc2f.npcs).toHaveLength(4)
    expect(pc2f.musicTrack).toBe('mus_poke_center')
    expect(existsSync(resolve('public/sprites/pokeemerald/nurse.png'))).toBe(true)
    expect(existsSync(resolve('public/sprites/pokeemerald/skitty.png'))).toBe(true)

    // Poké Mart — 11x8, 4 NPCs, mus_poke_mart, mart_employee sprite
    const mart = JSON.parse(
      readFileSync(
        resolve('public', INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_MART.replace(/^\//, '')),
        'utf8',
      ),
    ) as InteriorMapJson
    expect(mart.width).toBe(11)
    expect(mart.height).toBe(8)
    expect(mart.npcs).toHaveLength(4)
    expect(mart.musicTrack).toBe('mus_poke_mart')
    expect(existsSync(resolve('public/sprites/pokeemerald/mart_employee.png'))).toBe(true)

    // Lounge 7 (Move Tutors) — 9x10, 4 NPCs, mus_b_tower_rs
    const lounge7 = JSON.parse(
      readFileSync(
        resolve('public', INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_LOUNGE7.replace(/^\//, '')),
        'utf8',
      ),
    ) as InteriorMapJson
    expect(lounge7.width).toBe(9)
    expect(lounge7.height).toBe(10)
    expect(lounge7.npcs).toHaveLength(4)
    expect(lounge7.musicTrack).toBe('mus_b_tower_rs')

    // Lounge 3 (Gambler BP) — 9x10, 5 NPCs, mus_b_tower_rs
    const lounge3 = JSON.parse(
      readFileSync(
        resolve('public', INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_LOUNGE3.replace(/^\//, '')),
        'utf8',
      ),
    ) as InteriorMapJson
    expect(lounge3.width).toBe(9)
    expect(lounge3.height).toBe(10)
    expect(lounge3.npcs).toHaveLength(5)
    expect(lounge3.musicTrack).toBe('mus_b_tower_rs')

    // Lounge 2 (Frontier Tips) — 13x8, 5 NPCs, mus_b_tower_rs
    const lounge2 = JSON.parse(
      readFileSync(
        resolve('public', INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_LOUNGE2.replace(/^\//, '')),
        'utf8',
      ),
    ) as InteriorMapJson
    expect(lounge2.width).toBe(13)
    expect(lounge2.height).toBe(8)
    expect(lounge2.npcs).toHaveLength(5)
    expect(lounge2.musicTrack).toBe('mus_b_tower_rs')

    // Lounge 1 (IV Judge) — 9x10, 3 NPCs, mus_b_tower_rs
    const lounge1 = JSON.parse(
      readFileSync(
        resolve('public', INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_LOUNGE1.replace(/^\//, '')),
        'utf8',
      ),
    ) as InteriorMapJson
    expect(lounge1.width).toBe(9)
    expect(lounge1.height).toBe(10)
    expect(lounge1.npcs).toHaveLength(3)
    expect(lounge1.musicTrack).toBe('mus_b_tower_rs')

    // Lounge 5 (Nature Girl) — 13x8, 4 NPCs, mus_b_tower_rs
    const lounge5 = JSON.parse(
      readFileSync(
        resolve('public', INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_LOUNGE5.replace(/^\//, '')),
        'utf8',
      ),
    ) as InteriorMapJson
    expect(lounge5.width).toBe(13)
    expect(lounge5.height).toBe(8)
    expect(lounge5.npcs).toHaveLength(4)
    expect(lounge5.musicTrack).toBe('mus_b_tower_rs')

    // Lounge 6 (Skitty <-> Meowth Trade) — 9x10, 1 NPC, mus_b_tower_rs
    const lounge6 = JSON.parse(
      readFileSync(
        resolve('public', INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_LOUNGE6.replace(/^\//, '')),
        'utf8',
      ),
    ) as InteriorMapJson
    expect(lounge6.width).toBe(9)
    expect(lounge6.height).toBe(10)
    expect(lounge6.npcs).toHaveLength(1)
    expect(lounge6.musicTrack).toBe('mus_b_tower_rs')

    // Lounges 4, 8 & 9 + 100% coverage of all 25 exterior warps (47 total interior rooms!)
    expect(Object.keys(INTERIOR_MAP_URLS)).toHaveLength(47)
    expect(data.warps).toHaveLength(25)
    for (const warp of data.warps) {
      const url = INTERIOR_MAP_URLS[warp.destMap]
      expect(url, `100% coverage: exterior warp (${warp.x},${warp.y}) -> ${warp.destMap} must be registered`).toBeTruthy()
      const diskJson = resolve('public', url.replace(/^\//, ''))
      expect(existsSync(diskJson), `missing JSON for exterior warp ${warp.destMap}`).toBe(true)
    }

    const lounge4 = JSON.parse(
      readFileSync(
        resolve('public', INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_LOUNGE4.replace(/^\//, '')),
        'utf8',
      ),
    ) as InteriorMapJson
    const lounge8 = JSON.parse(
      readFileSync(
        resolve('public', INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_LOUNGE8.replace(/^\//, '')),
        'utf8',
      ),
    ) as InteriorMapJson
    const lounge9 = JSON.parse(
      readFileSync(
        resolve('public', INTERIOR_MAP_URLS.MAP_BATTLE_FRONTIER_LOUNGE9.replace(/^\//, '')),
        'utf8',
      ),
    ) as InteriorMapJson
    expect(lounge4.npcs).toHaveLength(3)
    expect(lounge8.npcs).toHaveLength(3)
    expect(lounge9.npcs).toHaveLength(1)
    const lounge9Steps = buildInteractionSteps(
      { kind: 'npc', npc: createNpcRuntimeState(lounge9.npcs[0], () => 0.5) },
      lounge9.dialogues,
      {},
      'BRENDAN',
    )
    expect(lounge9Steps.length).toBeGreaterThan(0)
  })
})
