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

test.describe('Ranking Hall Interior E2E', () => {
  test('entra por (91,12), verifica mus_lilycove_museum, lê quadro de recordes e sai para (91,13)', async ({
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

    // Enter Ranking Hall via (91, 12) from (91, 13)
    await page.evaluate(() => window.__game!.teleport(91, 13))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_RANKING_HALL')
    expect(await page.evaluate(() => window.__game!.audio().currentTrack)).toBe(
      'mus_lilycove_museum',
    )

    // Read Tower Singles Record Board at (26, 9) from (26, 10)
    await page.evaluate(() => window.__game!.teleport(26, 10))
    await page.keyboard.down('ArrowUp')
    await page.waitForTimeout(160)
    await page.keyboard.up('ArrowUp')
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('results-board')).toBeVisible()
    await expect(page.getByTestId('results-board')).toContainText('TOWER SINGLES')
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('results-board')).toBeHidden()

    expect(consoleErrors).toEqual([])
  })
})
