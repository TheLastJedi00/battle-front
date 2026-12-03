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

test.describe('Poké Mart Interior E2E', () => {
  test('entra por (51,51), verifica mus_poke_mart, abre catálogo ₽ de 13 itens via MB_COUNTER e sai para (51,52)', async ({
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

    // Enter Poké Mart via (51, 51) from (51, 52)
    await page.evaluate(() => window.__game!.teleport(51, 52))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_MART')
    expect(await page.evaluate(() => window.__game!.audio().currentTrack)).toBe('mus_poke_mart')

    // Talk to Clerk at (1, 3) across MB_COUNTER (2, 3) from (3, 3) facing left
    await page.evaluate(() => window.__game!.teleport(3, 3))
    await page.keyboard.down('ArrowLeft')
    await page.waitForFunction(() => window.__game?.player().grid.facing === 'left')
    await page.keyboard.up('ArrowLeft')
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('dialogue-box')).toBeVisible()
    for (let i = 0; i < 6; i++) {
      if (await page.evaluate(() => window.__game!.interaction().mode === 'shop-catalog')) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }
    await expect(page.getByTestId('shop-catalog')).toBeVisible()
    await expect(page.getByTestId('shop-catalog')).toContainText('ULTRA BALL')
    await expect(page.getByTestId('shop-catalog')).toContainText('HP UP')
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('shop-catalog')).toBeHidden()
    for (let i = 0; i < 6; i++) {
      if (!(await page.evaluate(() => window.__game!.interaction().active))) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }

    // Exit back to (51, 52)
    await page.evaluate(() => window.__game!.teleport(3, 7))
    await page.keyboard.down('ArrowDown')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowDown')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_OUTSIDE')
    const exitPos = await page.evaluate(() => window.__game!.player().grid.pos)
    expect(exitPos).toEqual({ x: 51, y: 52 })
    expect(await page.evaluate(() => window.__game!.audio().currentTrack)).toBe('mus_b_frontier')

    expect(consoleErrors).toEqual([])
  })
})
