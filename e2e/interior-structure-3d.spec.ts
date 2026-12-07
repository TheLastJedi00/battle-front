import { expect, test, type Page } from '@playwright/test'

/** One representative room per facility (Spec 028). */
const ROOMS: { mapId: string; slug: string; noBackWall?: boolean; counters?: boolean }[] = [
  { mapId: 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY', slug: 'battle-tower-lobby', counters: true },
  { mapId: 'MAP_BATTLE_FRONTIER_BATTLE_DOME_BATTLE_ROOM', slug: 'battle-dome-battle-room' },
  { mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_LOBBY', slug: 'battle-pyramid-lobby', counters: true },
  { mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_LOBBY', slug: 'battle-pike-lobby', counters: true },
  { mapId: 'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_LOBBY', slug: 'battle-factory-lobby', counters: true },
  { mapId: 'MAP_BATTLE_FRONTIER_BATTLE_PALACE_LOBBY', slug: 'battle-palace-lobby', counters: true },
  { mapId: 'MAP_BATTLE_FRONTIER_BATTLE_ARENA_LOBBY', slug: 'battle-arena-lobby', counters: true },
  { mapId: 'MAP_BATTLE_FRONTIER_EXCHANGE_SERVICE_CORNER', slug: 'exchange-service-corner', counters: true },
  { mapId: 'MAP_BATTLE_FRONTIER_RECEPTION_GATE', slug: 'reception-gate', counters: true },
  { mapId: 'MAP_BATTLE_FRONTIER_RANKING_HALL', slug: 'ranking-hall' },
  { mapId: 'MAP_BATTLE_FRONTIER_SCOTTS_HOUSE', slug: 'scotts-house' },
  { mapId: 'MAP_ARTISAN_CAVE_1F', slug: 'artisan-cave-1f', noBackWall: true },
  { mapId: 'MAP_BATTLE_FRONTIER_POKEMON_CENTER_1F', slug: 'pokemon-center-1f', counters: true },
  { mapId: 'MAP_BATTLE_FRONTIER_MART', slug: 'poke-mart', counters: true },
  { mapId: 'MAP_BATTLE_FRONTIER_LOUNGE4', slug: 'lounge-4' },
]

async function waitForMap(page: Page, mapId: string, timeout = 30000) {
  await page.waitForFunction(
    (expected) => {
      const w = window.__game?.world()
      return Boolean(w && w.currentMapId === expected && !w.transitioning && w.status === 'ready')
    },
    mapId,
    { timeout },
  )
}

test.describe('Spec 028 — estrutura 3D dos interiores (paredes, balcões e móveis)', () => {
  test('renderiza paredes em pé, balcões e móveis 3D em um interior de cada facility', async ({
    page,
  }) => {
    test.setTimeout(240000)
    const consoleErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })
    page.on('pageerror', (err) => consoleErrors.push(err.message))

    await page.goto('/')
    await expect(page.locator('canvas').first()).toBeVisible()
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_OUTSIDE')

    for (const room of ROOMS) {
      const json = (await page.evaluate(
        (slug) => fetch(`/maps/interiors/${slug}.json`).then((r) => r.json()),
        room.slug,
      )) as { structure: { counters: unknown[]; furniture: unknown[] } }

      await page.evaluate((mapId) => window.__game!.warpTo({ mapId }), room.mapId)
      await waitForMap(page, room.mapId)
      await page.waitForFunction(
        (mapId) => window.__interiorStructure?.mapId === mapId,
        room.mapId,
      )
      const debug = await page.evaluate(() => window.__interiorStructure!)

      if (room.noBackWall) {
        expect(debug.wallColumns, room.slug).toBe(0)
      } else {
        expect(debug.wallColumns, room.slug).toBeGreaterThan(0)
        expect(debug.facadeQuads, room.slug).toBeGreaterThan(0)
      }
      if (room.counters) expect(debug.counterSegments, room.slug).toBeGreaterThan(0)
      expect(debug.counterSegments, room.slug).toBe(json.structure.counters.length)
      expect(debug.furnitureCount, room.slug).toBe(json.structure.furniture.length)

      await page.waitForTimeout(600)
      await page.screenshot({ path: `test-results/interior-structure-3d/${room.slug}.png` })
    }

    expect(consoleErrors).toEqual([])
  })
})
