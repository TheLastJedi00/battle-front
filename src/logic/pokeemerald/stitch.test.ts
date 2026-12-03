import { describe, expect, it } from 'vitest'
import {
  SECONDARY_EAST_OFFSET,
  stitchHorizontalMaps,
  type RawPokeMapInput,
} from './stitch'

describe('stitchHorizontalMaps', () => {
  it('costura West + East com eastOffsetY, preenche bordas bloqueadas, separa tileset secundário e ajusta warps/npcs', () => {
    const west: RawPokeMapInput = {
      width: 2,
      height: 2,
      cells: [
        { metatileId: 1, collision: 0, elevation: 3 },
        { metatileId: 0x201, collision: 0, elevation: 3 },
        { metatileId: 2, collision: 1, elevation: 3 },
        { metatileId: 0x202, collision: 0, elevation: 3 },
      ],
      borderMetatiles: [10, 11, 12, 13],
      borderWidth: 2,
      borderHeight: 2,
      warps: [{ x: 1, y: 1, destMap: 'MAP_BATTLE_TOWER', destWarpId: 0 }],
      npcs: [
        {
          id: 'w-1',
          x: 0,
          y: 0,
          elevation: 3,
          graphicsId: 'OBJ_EVENT_GFX_MAN_1',
          movementType: 'MOVEMENT_TYPE_WANDER_AROUND',
          movementRangeX: 2,
          movementRangeY: 1,
          scriptId: 'West_Script_1',
        },
      ],
      signs: [{ id: 'west-sign-0', x: 1, y: 0, scriptId: 'West_Sign_0' }],
    }

    const east: RawPokeMapInput = {
      width: 2,
      height: 2,
      cells: [
        { metatileId: 5, collision: 0, elevation: 3 },
        { metatileId: 0x201, collision: 0, elevation: 4 },
        { metatileId: 6, collision: 0, elevation: 3 },
        { metatileId: 0x205, collision: 1, elevation: 4 },
      ],
      borderMetatiles: [20, 21, 22, 23],
      borderWidth: 2,
      borderHeight: 2,
      warps: [{ x: 0, y: 1, destMap: 'MAP_BATTLE_ARENA', destWarpId: 0 }],
      npcs: [
        {
          id: 'e-1',
          x: 1,
          y: 0,
          elevation: 4,
          graphicsId: 'OBJ_EVENT_GFX_GIRL_1',
          movementType: 'MOVEMENT_TYPE_FACE_LEFT',
          movementRangeX: 1,
          movementRangeY: 1,
          scriptId: 'East_Script_1',
        },
      ],
      signs: [{ id: 'east-sign-0', x: 0, y: 0, scriptId: 'East_Sign_0' }],
    }

    // East starts 1 tile higher than West (eastOffsetY = -1)
    const stitched = stitchHorizontalMaps(west, east, -1)

    // Total width = 2 + 2 = 4, total height = max(1+2, 0+2) = 3
    expect(stitched.width).toBe(4)
    expect(stitched.height).toBe(3)
    expect(stitched.westOrigin).toEqual({ x: 0, y: 1 })
    expect(stitched.eastOrigin).toEqual({ x: 2, y: 0 })

    // Top-left (0, 0) is above West -> border tile, blocked
    expect(stitched.cells[0 * 4 + 0].collision).toBe(1)
    // West (0, 0) lands at (0, 1) with primary metatile 1 unchanged
    expect(stitched.cells[1 * 4 + 0].metatileId).toBe(1)
    // West (1, 0) secondary metatile 0x201 stays 0x201 (513)
    expect(stitched.cells[1 * 4 + 1].metatileId).toBe(0x201)

    // East (0, 0) lands at (2, 0) with primary metatile 5 unchanged
    expect(stitched.cells[0 * 4 + 2].metatileId).toBe(5)
    // East (1, 0) secondary metatile 0x201 gets shifted to SECONDARY_EAST_OFFSET + 1 (1025)
    expect(stitched.cells[0 * 4 + 3].metatileId).toBe(SECONDARY_EAST_OFFSET + 1)

    // Bottom-right (3, 2) is below East -> border tile, blocked
    expect(stitched.cells[2 * 4 + 3].collision).toBe(1)

    // Warps shifted into global coords
    expect(stitched.warps).toEqual([
      { x: 1, y: 2, destMap: 'MAP_BATTLE_TOWER', destWarpId: 0 },
      { x: 2, y: 1, destMap: 'MAP_BATTLE_ARENA', destWarpId: 0 },
    ])

    // NPCs shifted into global coords with movement ranges and scriptId preserved
    expect(stitched.npcs).toEqual([
      {
        id: 'w-1',
        x: 0,
        y: 1,
        elevation: 3,
        graphicsId: 'OBJ_EVENT_GFX_MAN_1',
        movementType: 'MOVEMENT_TYPE_WANDER_AROUND',
        movementRangeX: 2,
        movementRangeY: 1,
        scriptId: 'West_Script_1',
      },
      {
        id: 'e-1',
        x: 3,
        y: 0,
        elevation: 4,
        graphicsId: 'OBJ_EVENT_GFX_GIRL_1',
        movementType: 'MOVEMENT_TYPE_FACE_LEFT',
        movementRangeX: 1,
        movementRangeY: 1,
        scriptId: 'East_Script_1',
      },
    ])

    // Signs shifted into global coords
    expect(stitched.signs).toEqual([
      { id: 'west-sign-0', x: 1, y: 1, scriptId: 'West_Sign_0' },
      { id: 'east-sign-0', x: 2, y: 0, scriptId: 'East_Sign_0' },
    ])
  })
})
