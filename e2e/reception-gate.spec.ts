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

test.describe('Reception Gate Interior E2E (bidirectional traversal)', () => {
  test('entra pelo sul (26,65), conversa com Scott e atravessa saindo pelo norte em (26,60)', async ({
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

    // Enter Reception Gate from south door (26, 65) standing at (26, 66)
    await page.evaluate(() => window.__game!.teleport(26, 66))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_RECEPTION_GATE')
    expect(await page.evaluate(() => window.__game!.player().grid.pos)).toEqual({ x: 4, y: 13 })

    // Talk to Scott at (4, 5) from (4, 6)
    await page.evaluate(() => window.__game!.teleport(4, 6))
    await page.keyboard.down('ArrowUp')
    await page.waitForTimeout(160)
    await page.keyboard.up('ArrowUp')
    await page.keyboard.press('KeyE')
    await page.waitForFunction(() => window.__game?.interaction().active === true)
    while (await page.evaluate(() => window.__game!.interaction().active)) {
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(40)
    }

    // Walk through north exit (4, 1) from (4, 2) -> exits outside at (26, 60) facing up!
    await page.evaluate(() => window.__game!.teleport(4, 2))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_OUTSIDE')
    const northOut = await page.evaluate(() => window.__game!.player().grid)
    expect(northOut.pos).toEqual({ x: 26, y: 60 })
    expect(northOut.facing).toBe('up')

    expect(consoleErrors).toEqual([])
  })
})
