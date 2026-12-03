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

test.describe('Lounge 5 (Nature Girl) E2E', () => {
  test('entra por (78,51), consulta a NatureGirl e sai para (78,52)', async ({ page }) => {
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

    // Enter Lounge 5 via (78, 51) from (78, 52)
    await page.evaluate(() => window.__game!.teleport(78, 52))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_LOUNGE5')

    // Talk to NatureGirl at (12, 4) from (11, 4) facing right
    await page.evaluate(() => window.__game!.teleport(11, 4))
    await page.keyboard.down('ArrowRight')
    await page.waitForFunction(() => window.__game?.player().grid.facing === 'right')
    await page.keyboard.up('ArrowRight')
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('dialogue-box')).toBeVisible()
    for (let i = 0; i < 8; i++) {
      if (await page.evaluate(() => window.__game!.interaction().mode === 'choice')) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }
    await expect(page.getByTestId('dialogue-choices')).toContainText('ADAMANT')
    await page.evaluate(() => window.__game!.interaction().confirm())
    await expect(page.getByTestId('dialogue-text')).toContainText('Hmhm')
    for (let i = 0; i < 12; i++) {
      if (await page.evaluate(() => window.__game!.interaction().mode === 'choice')) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }
    await page.keyboard.press('Escape')
    for (let i = 0; i < 6; i++) {
      if (!(await page.evaluate(() => window.__game!.interaction().active))) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }

    // Exit back to (78, 52)
    await page.evaluate(() => window.__game!.teleport(1, 7))
    await page.keyboard.down('ArrowDown')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowDown')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_OUTSIDE')
    expect(await page.evaluate(() => window.__game!.player().grid.pos)).toEqual({ x: 78, y: 52 })

    expect(consoleErrors).toEqual([])
  })
})
