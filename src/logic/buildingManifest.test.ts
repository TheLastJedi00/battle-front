import { describe, expect, it } from 'vitest'
import { BATTLE_FRONTIER_BUILDINGS } from './buildingManifest'

const MAP_WIDTH = 128
const MAP_HEIGHT = 72

describe('BATTLE_FRONTIER_BUILDINGS manifest', () => {
  it('lists all 24 Battle Frontier buildings and cave portals with unique ids', () => {
    expect(BATTLE_FRONTIER_BUILDINGS.length).toBe(24)
    const ids = BATTLE_FRONTIER_BUILDINGS.map((b) => b.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('includes all 7 iconic Battle Facilities plus civic buildings, cottages and caves', () => {
    const ids = new Set(BATTLE_FRONTIER_BUILDINGS.map((b) => b.id))
    const required = [
      'reception-gate',
      'pokemon-center',
      'poke-mart',
      'battle-tower',
      'battle-dome',
      'battle-palace',
      'battle-arena',
      'battle-factory',
      'battle-pike',
      'battle-pyramid',
      'ranking-hall',
      'exchange-corner',
      'scotts-house',
      'lounge-1',
      'lounge-2',
      'lounge-3',
      'lounge-4',
      'lounge-5',
      'lounge-6',
      'lounge-7',
      'lounge-8',
      'lounge-9',
      'artisan-cave-west',
      'artisan-cave-east',
    ]
    for (const id of required) {
      expect(ids.has(id)).toBe(true)
    }
  })

  it('keeps every footprint within the 128x72 map bounds with valid dimensions', () => {
    for (const b of BATTLE_FRONTIER_BUILDINGS) {
      expect(b.w).toBeGreaterThanOrEqual(2)
      expect(b.h).toBeGreaterThanOrEqual(2)
      expect(b.x).toBeGreaterThanOrEqual(0)
      expect(b.y).toBeGreaterThanOrEqual(0)
      expect(b.x + b.w).toBeLessThanOrEqual(MAP_WIDTH)
      expect(b.y + b.h).toBeLessThanOrEqual(MAP_HEIGHT)
    }
  })

  it('places every door inside or on the south edge of its building footprint', () => {
    for (const b of BATTLE_FRONTIER_BUILDINGS) {
      expect(b.doorX).toBeGreaterThanOrEqual(b.x)
      expect(b.doorX).toBeLessThan(b.x + b.w)
      expect(b.doorY).toBeGreaterThanOrEqual(b.y)
      expect(b.doorY).toBeLessThan(b.y + b.h)
    }
  })

  it('has no overlapping building footprints', () => {
    for (let i = 0; i < BATTLE_FRONTIER_BUILDINGS.length; i++) {
      const a = BATTLE_FRONTIER_BUILDINGS[i]
      for (let j = i + 1; j < BATTLE_FRONTIER_BUILDINGS.length; j++) {
        const b = BATTLE_FRONTIER_BUILDINGS[j]
        const overlapX = a.x < b.x + b.w && a.x + a.w > b.x
        const overlapY = a.y < b.y + b.h && a.y + a.h > b.y
        expect(overlapX && overlapY, `Overlap between ${a.id} and ${b.id}`).toBe(false)
      }
    }
  })
})
