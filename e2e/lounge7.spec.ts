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

test.describe('Lounge 7 (Move Tutors BP) E2E', () => {
  test('entra por (5,20), abre catálogo BP do LeftMoveTutor e sai para (5,21)', async ({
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

    // Enter Lounge 7 via (5, 20) from (5, 21)
    await page.evaluate(() => window.__game!.teleport(5, 21))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_LOUNGE7')

    // Talk to LeftMoveTutor at (2, 5) from (3, 5) facing left
    await page.evaluate(() => window.__game!.teleport(3, 5))
    await page.keyboard.down('ArrowLeft')
    await page.waitForFunction(() => window.__game?.player().grid.facing === 'left')
    await page.keyboard.up('ArrowLeft')
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('dialogue-box')).toBeVisible()
    for (let i = 0; i < 25; i++) {
      if (await page.evaluate(() => window.__game!.interaction().mode === 'shop-catalog')) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }
    await expect(page.getByTestId('shop-catalog')).toBeVisible()
    await expect(page.getByTestId('shop-catalog')).toContainText('SOFTBOILED')
    await expect(page.getByTestId('shop-catalog')).toContainText('SWORDS DANCE')
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('shop-catalog')).toBeHidden()
    for (let i = 0; i < 8; i++) {
      if (!(await page.evaluate(() => window.__game!.interaction().active))) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }

    // Exit back to (5, 21)
    await page.evaluate(() => window.__game!.teleport(4, 9))
    await page.keyboard.down('ArrowDown')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowDown')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_OUTSIDE')
    expect(await page.evaluate(() => window.__game!.player().grid.pos)).toEqual({ x: 5, y: 21 })

    expect(consoleErrors).toEqual([])
  })
})
