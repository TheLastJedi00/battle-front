import { describe, expect, it } from 'vitest'
import {
  findWarpAt,
  isInteriorMapJson,
  isOutsideMapId,
  OUTSIDE_MAP_ID,
  parseInteriorMap,
  resolveWarpSpawn,
} from './interiorMap'
import type { InteriorMapJson, MapData } from './types'

function makeInteriorFixture(): InteriorMapJson {
  return {
    version: 1,
    id: 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY',
    name: 'BattleFrontier_BattleTowerLobby',
    kind: 'interior',
    musicTrack: 'mus_b_tower',
    tileSize: 16,
    width: 4,
    height: 3,
    spawn: { x: 2, y: 2 },
    spawnElevation: 3,
    ground: Array(12).fill(1),
    overhead: Array(12).fill(0),
    blocked: Array(12).fill(false),
    elevation: Array(12).fill(3),
    behaviors: Array(12).fill(0),
    behaviorConstants: {
      MB_JUMP_EAST: 0x38,
      MB_JUMP_WEST: 0x39,
      MB_JUMP_NORTH: 0x3a,
      MB_JUMP_SOUTH: 0x3b,
      MB_COUNTER: 0x80,
    },
    warps: [
      { x: 2, y: 2, destMap: 'MAP_BATTLE_FRONTIER_OUTSIDE_EAST', destWarpId: 0 },
      { x: 3, y: 2, destMap: 'MAP_BATTLE_FRONTIER_OUTSIDE_EAST', destWarpId: 0 },
    ],
    npcs: [
      {
        id: 'LOCALID_TOWER_ATTENDANT_SINGLES',
        x: 1,
        y: 1,
        elevation: 3,
        spriteKey: 'teala',
        facing: 'down',
        movementType: 'MOVEMENT_TYPE_FACE_DOWN',
        scriptId: 'BattleFrontier_BattleTowerLobby_EventScript_SinglesAttendant',
      },
    ],
    signs: [
      {
        id: 'lobby-sign-0',
        x: 0,
        y: 0,
        scriptId: 'BattleFrontier_BattleTowerLobby_EventScript_RulesBoard',
      },
    ],
    coordEvents: [],
    dialogues: {
      texts: { Test_Text: [['Welcome!']] },
      scripts: { Test_Script: { facePlayer: true, textLabels: ['Test_Text'] } },
    },
    atlas: {
      groundUrl: '/maps/interiors/battle-tower-lobby-ground-atlas.png',
      overheadUrl: '/maps/interiors/battle-tower-lobby-overhead-atlas.png',
      cols: 8,
      rows: 1,
      tilePx: 16,
      paddingPx: 1,
      animations: [],
    },
  }
}

describe('interiorMap', () => {
  it('valida e parseia InteriorMapJson preservando kind, musicTrack, warps, signs e MB_COUNTER', () => {
    const raw = makeInteriorFixture()
    expect(isInteriorMapJson(raw)).toBe(true)
    expect(isInteriorMapJson({ version: 2 })).toBe(false)

    const parsed = parseInteriorMap(raw)
    expect(parsed.id).toBe('MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY')
    expect(parsed.kind).toBe('interior')
    expect(parsed.musicTrack).toBe('mus_b_tower')
    expect(parsed.behaviorConstants?.MB_COUNTER).toBe(0x80)
    expect(parsed.warps).toHaveLength(2)
    expect(parsed.npcs).toHaveLength(1)
    expect(parsed.signs).toHaveLength(1)
  })

  it('copia structure em cópia profunda e mantém undefined quando ausente', () => {
    const raw = makeInteriorFixture()
    expect(parseInteriorMap(raw).structure).toBeUndefined()

    raw.structure = {
      cellKinds: [...Array(4).fill('wall'), ...Array(8).fill('floor')],
      wallHeights: [1, 1, 1, 1],
      counters: [{ cells: [{ x: 1, y: 1 }], height: 0.9 }],
      furniture: [
        {
          id: 'furn-0-2',
          kind: 'table',
          height: 0.6,
          cells: [{ x: 0, y: 2 }],
          minX: 0,
          minY: 2,
          maxX: 0,
          maxY: 2,
        },
      ],
      floorFillSlot: 1,
    }
    const parsed = parseInteriorMap(raw)
    expect(parsed.structure).toEqual(raw.structure)
    expect(parsed.structure).not.toBe(raw.structure)
    expect(parsed.structure!.cellKinds).not.toBe(raw.structure.cellKinds)
    expect(parsed.structure!.counters[0].cells[0]).not.toBe(raw.structure.counters[0].cells[0])
    expect(parsed.structure!.furniture[0].cells).not.toBe(raw.structure.furniture[0].cells)
  })

  it('rejeita structure com cellKinds de comprimento inválido', () => {
    const raw = makeInteriorFixture()
    raw.structure = {
      cellKinds: ['floor'],
      wallHeights: [0, 0, 0, 0],
      counters: [],
      furniture: [],
      floorFillSlot: 1,
    }
    expect(() => parseInteriorMap(raw)).toThrow(/structure/)
  })

  it('findWarpAt localiza o warp exato no tile ou retorna null', () => {
    const parsed = parseInteriorMap(makeInteriorFixture())
    expect(findWarpAt(parsed, { x: 2, y: 2 })?.destMap).toBe('MAP_BATTLE_FRONTIER_OUTSIDE_EAST')
    expect(findWarpAt(parsed, { x: 0, y: 0 })).toBeNull()
  })

  it('resolveWarpSpawn calcula spawn de entrada no interior e retorno 1 tile abaixo da porta externa', () => {
    expect(isOutsideMapId('MAP_BATTLE_FRONTIER_OUTSIDE_EAST')).toBe(true)
    expect(isOutsideMapId('MAP_BATTLE_FRONTIER_OUTSIDE_WEST')).toBe(true)
    expect(isOutsideMapId(OUTSIDE_MAP_ID)).toBe(true)
    expect(isOutsideMapId('MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY')).toBe(false)

    const lobby = parseInteriorMap(makeInteriorFixture())
    const enterSpawn = resolveWarpSpawn(
      'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY',
      lobby,
      0,
      OUTSIDE_MAP_ID,
    )
    expect(enterSpawn).toEqual({ pos: { x: 2, y: 2 }, facing: 'up', elevation: 3 })

    // Exterior map containing Battle Tower door warp at (72, 14)
    const outsideMap: MapData = {
      id: OUTSIDE_MAP_ID,
      kind: 'exterior',
      width: 128,
      height: 72,
      ground: Array(128 * 72).fill(1),
      blocked: Array(128 * 72).fill(false),
      elevation: Array(128 * 72).fill(3),
      objects: [],
      warps: [
        { x: 72, y: 14, destMap: 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY', destWarpId: 0 },
      ],
      spawn: { x: 26, y: 60 },
    }
    const exitSpawn = resolveWarpSpawn(
      'MAP_BATTLE_FRONTIER_OUTSIDE_EAST',
      outsideMap,
      0,
      'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY',
    )
    // Spawns 1 tile south of the door (72, 15) facing down so player doesn't re-enter immediately
    expect(exitSpawn).toEqual({ pos: { x: 72, y: 15 }, facing: 'down', elevation: 3 })

    // Explicit coordinates override warp lookup
    const explicit = resolveWarpSpawn('MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY', lobby, 0, OUTSIDE_MAP_ID, {
      x: 1,
      y: 2,
      facing: 'right',
    })
    expect(explicit).toEqual({ pos: { x: 1, y: 2 }, facing: 'right', elevation: 3 })
  })

  it('resolveWarpSpawn conecta Artisan Cave West(39,55) ↔ B1F(8,48) ↔ 1F(6,5) ↔ East(84,7)', () => {
    const outside: MapData = {
      id: OUTSIDE_MAP_ID,
      kind: 'exterior',
      width: 128,
      height: 72,
      ground: Array(128 * 72).fill(1),
      blocked: Array(128 * 72).fill(false),
      elevation: Array(128 * 72).fill(3),
      objects: [],
      warps: [
        { x: 39, y: 55, destMap: 'MAP_ARTISAN_CAVE_B1F', destWarpId: 0 },
        { x: 84, y: 7, destMap: 'MAP_ARTISAN_CAVE_1F', destWarpId: 0 },
      ],
      spawn: { x: 26, y: 60 },
    }
    const cave1F: MapData = {
      id: 'MAP_ARTISAN_CAVE_1F',
      kind: 'interior',
      width: 21,
      height: 22,
      ground: Array(21 * 22).fill(1),
      blocked: Array(21 * 22).fill(false),
      elevation: Array(21 * 22).fill(3),
      objects: [],
      warps: [
        { x: 10, y: 17, destMap: 'MAP_BATTLE_FRONTIER_OUTSIDE_EAST', destWarpId: 13 },
        { x: 6, y: 5, destMap: 'MAP_ARTISAN_CAVE_B1F', destWarpId: 1 },
      ],
      spawn: { x: 10, y: 17 },
    }
    const caveB1F: MapData = {
      id: 'MAP_ARTISAN_CAVE_B1F',
      kind: 'interior',
      width: 46,
      height: 54,
      ground: Array(46 * 54).fill(1),
      blocked: Array(46 * 54).fill(false),
      elevation: Array(46 * 54).fill(3),
      objects: [],
      warps: [
        { x: 8, y: 48, destMap: 'MAP_BATTLE_FRONTIER_OUTSIDE_WEST', destWarpId: 10 },
        { x: 38, y: 5, destMap: 'MAP_ARTISAN_CAVE_1F', destWarpId: 1 },
      ],
      spawn: { x: 8, y: 48 },
    }

    expect(resolveWarpSpawn('MAP_ARTISAN_CAVE_B1F', caveB1F, 0, OUTSIDE_MAP_ID).pos).toEqual({
      x: 8,
      y: 48,
    })
    expect(resolveWarpSpawn('MAP_ARTISAN_CAVE_1F', cave1F, 1, 'MAP_ARTISAN_CAVE_B1F').pos).toEqual({
      x: 6,
      y: 5,
    })
    expect(resolveWarpSpawn('MAP_ARTISAN_CAVE_B1F', caveB1F, 1, 'MAP_ARTISAN_CAVE_1F').pos).toEqual({
      x: 38,
      y: 5,
    })
    expect(
      resolveWarpSpawn('MAP_BATTLE_FRONTIER_OUTSIDE_EAST', outside, 13, 'MAP_ARTISAN_CAVE_1F'),
    ).toEqual({ pos: { x: 84, y: 8 }, facing: 'down', elevation: 3 })
    expect(
      resolveWarpSpawn('MAP_BATTLE_FRONTIER_OUTSIDE_WEST', outside, 10, 'MAP_ARTISAN_CAVE_B1F'),
    ).toEqual({ pos: { x: 39, y: 56 }, facing: 'down', elevation: 3 })
  })
})
