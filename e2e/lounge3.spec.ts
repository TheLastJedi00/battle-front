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

test.describe('Lounge 3 (Gambler BP) E2E', () => {
  test('entra por (121,31), aposta 5 BP com o Gambler e sai para (121,32)', async ({ page }) => {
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

    const initialBp = await page.evaluate(() => window.__game!.world().battlePoints)

    // Enter Lounge 3 via (121, 31) from (121, 32)
    await page.evaluate(() => window.__game!.teleport(121, 32))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_LOUNGE3')

    // Talk to Gambler at (4, 6) from (4, 7) facing up and wager 5 BP
    await page.evaluate(() => window.__game!.teleport(4, 7))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.player().grid.facing === 'up')
    await page.keyboard.up('ArrowUp')
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('dialogue-box')).toBeVisible()
    for (let i = 0; i < 30; i++) {
      if (await page.evaluate(() => window.__game!.interaction().mode === 'choice')) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }
    await expect(page.getByTestId('dialogue-choices')).toContainText('5 BP')
    await page.evaluate(() => window.__game!.interaction().confirm())
    for (let i = 0; i < 16; i++) {
      if (!(await page.evaluate(() => window.__game!.interaction().active))) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }
    await expect(page.getByTestId('dialogue-box')).toBeHidden()
    expect(await page.evaluate(() => window.__game!.world().battlePoints)).toBe(initialBp - 5)

    // Exit back to (121, 32)
    await page.evaluate(() => window.__game!.teleport(4, 9))
    await page.keyboard.down('ArrowDown')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowDown')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_OUTSIDE')
    expect(await page.evaluate(() => window.__game!.player().grid.pos)).toEqual({ x: 121, y: 32 })

    expect(consoleErrors).toEqual([])
  })
})
