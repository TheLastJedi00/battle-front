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

test.describe('Lounge 2 (Frontier Tips) E2E', () => {
  test('entra por (45,44), abre menu de dicas do FrontierManiac e sai para (45,45)', async ({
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

    // Enter Lounge 2 via (45, 44) from (45, 45)
    await page.evaluate(() => window.__game!.teleport(45, 45))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_LOUNGE2')

    // Talk to FrontierManiac at (8, 4) from (7, 4) facing right
    await page.evaluate(() => window.__game!.teleport(7, 4))
    await page.keyboard.down('ArrowRight')
    await page.waitForFunction(() => window.__game?.player().grid.facing === 'right')
    await page.keyboard.up('ArrowRight')
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('dialogue-box')).toBeVisible()
    for (let i = 0; i < 16; i++) {
      if (await page.evaluate(() => window.__game!.interaction().mode === 'choice')) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }
    await expect(page.getByTestId('dialogue-choices')).toContainText('BATTLE TOWER')
    await expect(page.getByTestId('dialogue-choices')).toContainText('BATTLE PYRAMID')
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('dialogue-box')).toBeHidden()

    // Exit back to (45, 45)
    await page.evaluate(() => window.__game!.teleport(1, 7))
    await page.keyboard.down('ArrowDown')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowDown')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_OUTSIDE')
    expect(await page.evaluate(() => window.__game!.player().grid.pos)).toEqual({ x: 45, y: 45 })

    expect(consoleErrors).toEqual([])
  })
})
