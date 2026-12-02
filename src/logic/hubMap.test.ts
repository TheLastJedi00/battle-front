import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DIRECTION_VECTORS, isBlocked } from './grid'
import { parseTiledMap, type TiledMapJson } from './tiledMap'

describe('hub.json map integrity', () => {
  const raw = readFileSync(resolve('public/maps/hub.json'), 'utf8')
  const json = JSON.parse(raw) as TiledMapJson

  it('parseia sem erro e spawn não está bloqueado', () => {
    const map = parseTiledMap(json)
    expect(map.width).toBe(40)
    expect(map.height).toBe(30)
    expect(isBlocked(map, map.spawn)).toBe(false)
  })

  it('tem caminho livre do spawn até um tile adjacente a cada construção', () => {
    const map = parseTiledMap(json)
    const buildings = map.objects.filter((o) => o.kind === 'building')
    expect(buildings.length).toBe(4)

    const visited = new Set<string>()
    const queue = [map.spawn]
    visited.add(`${map.spawn.x},${map.spawn.y}`)

    while (queue.length > 0) {
      const curr = queue.shift()!
      for (const delta of Object.values(DIRECTION_VECTORS)) {
        const next = { x: curr.x + delta.x, y: curr.y + delta.y }
        const key = `${next.x},${next.y}`
        if (!visited.has(key) && !isBlocked(map, next)) {
          visited.add(key)
          queue.push(next)
        }
      }
    }

    for (const b of buildings) {
      let reachable = false
      for (let x = b.x; x < b.x + b.w; x++) {
        if (visited.has(`${x},${b.y - 1}`) || visited.has(`${x},${b.y + b.h}`)) {
          reachable = true
        }
      }
      for (let y = b.y; y < b.y + b.h; y++) {
        if (visited.has(`${b.x - 1},${y}`) || visited.has(`${b.x + b.w},${y}`)) {
          reachable = true
        }
      }
      expect(reachable, `building ${b.variant} should be reachable`).toBe(true)
    }
  })
})
