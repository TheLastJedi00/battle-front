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

test.describe('Lounge 1 (IV Judge) E2E', () => {
  test('entra por (60,44), avalia IVs de METAGROSS com o Breeder e sai para (60,45)', async ({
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

    // Enter Lounge 1 via (60, 44) from (60, 45)
    await page.evaluate(() => window.__game!.teleport(60, 45))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_LOUNGE1')

    // Talk to Breeder at (0, 6) from (1, 6) facing left
    await page.evaluate(() => window.__game!.teleport(1, 6))
    await page.keyboard.down('ArrowLeft')
    await page.waitForFunction(() => window.__game?.player().grid.facing === 'left')
    await page.keyboard.up('ArrowLeft')
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('dialogue-box')).toBeVisible()
    for (let i = 0; i < 16; i++) {
      if (await page.evaluate(() => window.__game!.interaction().mode === 'choice')) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }
    await expect(page.getByTestId('dialogue-choices')).toContainText('METAGROSS')
    // Select METAGROSS (index 0) and confirm through evaluation
    await page.evaluate(() => window.__game!.interaction().confirm())
    let sawFlawless = false
    for (let i = 0; i < 18; i++) {
      const text = await page.getByTestId('dialogue-text').textContent()
      if (text?.includes('flawless')) sawFlawless = true
      if (await page.evaluate(() => window.__game!.interaction().mode === 'choice')) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }
    expect(sawFlawless).toBe(true)
    await page.keyboard.press('Escape')
    for (let i = 0; i < 8; i++) {
      if (!(await page.evaluate(() => window.__game!.interaction().active))) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }

    // Exit back to (60, 45)
    await page.evaluate(() => window.__game!.teleport(4, 9))
    await page.keyboard.down('ArrowDown')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowDown')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_OUTSIDE')
    expect(await page.evaluate(() => window.__game!.player().grid.pos)).toEqual({ x: 60, y: 45 })

    expect(consoleErrors).toEqual([])
  })
})
