import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DIRECTION_VECTORS } from './grid'

const FRONTIER_JSON_PATH = resolve('public/maps/battle-frontier/frontier.json')
const HAS_IMPORTED_MAP = existsSync(FRONTIER_JSON_PATH)

type RawFrontierJson = {
  version: number
  width: number
  height: number
  spawn: { x: number; y: number }
  spawnElevation: number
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
  npcs: { id: string; x: number; y: number; spriteKey: string }[]
  atlas: {
    animations: { atlasIndex: number; frames: { x: number; y: number }[] }[]
  }
}

describe.skipIf(!HAS_IMPORTED_MAP)('Battle Frontier imported map integrity', () => {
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
})
