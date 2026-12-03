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
})
