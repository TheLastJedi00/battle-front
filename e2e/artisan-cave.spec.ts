import { expect, test, type Page } from '@playwright/test'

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

test.describe('Artisan Cave (1F + B1F) E2E', () => {
  test('atravessa a caverna West (39,55) -> B1F -> coleta HP UP -> escada (38,5) -> 1F -> sai Leste (84,8)', async ({
    page,
  }) => {
    test.setTimeout(90000)
    const consoleErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })
    page.on('pageerror', (err) => consoleErrors.push(err.message))

    await page.goto('/')
    await expect(page.locator('canvas').first()).toBeVisible()
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_OUTSIDE')
    await page.waitForFunction(() => {
      const m = window.__game?.map()
      const p = window.__game?.player().grid.pos
      return Boolean(m && p && p.x === m.spawn.x && p.y === m.spawn.y)
    })

    // Enter West cave mouth (39, 55) from (39, 56) -> ArtisanCave_B1F
    await page.evaluate(() => window.__game!.teleport(39, 56))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_ARTISAN_CAVE_B1F')
    expect(await page.evaluate(() => window.__game!.audio().currentTrack)).toBe(
      'mus_petalburg_woods',
    )

    // Collect visible HP UP Poké Ball at (32, 38) from (32, 39)
    await page.evaluate(() => window.__game!.teleport(32, 39))
    await page.keyboard.down('ArrowUp')
    await page.waitForTimeout(160)
    await page.keyboard.up('ArrowUp')
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('dialogue-box')).toBeVisible()
    await expect(page.getByTestId('dialogue-text')).toContainText('HP UP')
    for (let i = 0; i < 8; i++) {
      const active = await page.evaluate(() => window.__game!.interaction().active)
      if (!active) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }
    await expect(page.getByTestId('dialogue-box')).toBeHidden()

    // Climb ladder at (38, 5) from (38, 6) -> ArtisanCave_1F
    await page.evaluate(() => window.__game!.teleport(38, 6))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_ARTISAN_CAVE_1F')

    // Exit East cave mouth at (10, 17) -> Outside East (84, 8)
    await page.evaluate(() => window.__game!.teleport(10, 17))
    await page.keyboard.down('ArrowDown')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowDown')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_OUTSIDE')
    const exitPos = await page.evaluate(() => window.__game!.player().grid.pos)
    expect(exitPos).toEqual({ x: 84, y: 8 })
    expect(await page.evaluate(() => window.__game!.audio().currentTrack)).toBe('mus_b_frontier')

    expect(consoleErrors).toEqual([])
  })
})
