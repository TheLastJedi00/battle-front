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

test.describe('Lounge 6 (Skitty <-> Meowth Trade) E2E', () => {
  test('entra por (61,8), conclui a troca com Trader, valida fala pós-troca e sai para (61,9)', async ({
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

    // Enter Lounge 6 via (61, 8) from (61, 9)
    await page.evaluate(() => window.__game!.teleport(61, 9))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_LOUNGE6')

    // Talk to Trader at (2, 4) from (3, 4) facing left -> accept trade (YES)
    await page.evaluate(() => window.__game!.teleport(3, 4))
    await page.keyboard.down('ArrowLeft')
    await page.waitForFunction(() => window.__game?.player().grid.facing === 'left')
    await page.keyboard.up('ArrowLeft')
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('dialogue-box')).toBeVisible()
    for (let i = 0; i < 12; i++) {
      if (await page.evaluate(() => window.__game!.interaction().mode === 'choice')) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }
    await expect(page.getByTestId('dialogue-choices')).toContainText('YES')
    await page.evaluate(() => window.__game!.interaction().confirm())
    for (let i = 0; i < 18; i++) {
      if (!(await page.evaluate(() => window.__game!.interaction().active))) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }
    await expect(page.getByTestId('dialogue-box')).toBeHidden()

    // Second talk -> post-trade delighted dialogue
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('dialogue-text')).toContainText('SKITTY')
    for (let i = 0; i < 6; i++) {
      if (!(await page.evaluate(() => window.__game!.interaction().active))) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }

    // Exit back to (61, 9)
    await page.evaluate(() => window.__game!.teleport(4, 9))
    await page.keyboard.down('ArrowDown')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowDown')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_OUTSIDE')
    expect(await page.evaluate(() => window.__game!.player().grid.pos)).toEqual({ x: 61, y: 9 })

    expect(consoleErrors).toEqual([])
  })
})
