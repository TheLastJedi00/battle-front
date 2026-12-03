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

test.describe('Lounges 4, 8 & 9 (100% Battle Frontier Coverage) E2E', () => {
  test('visita Lounge 4 (53,44), Lounge 8 (70,51) e Lounge 9 (77,45), interage com NPCs e retorna à ilha', async ({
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

    // 1. Lounge 4 via (53, 44) from (53, 45)
    await page.evaluate(() => window.__game!.teleport(53, 45))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_LOUNGE4')
    await page.evaluate(() => window.__game!.teleport(1, 5))
    await page.keyboard.down('ArrowLeft')
    await page.waitForFunction(() => window.__game?.player().grid.facing === 'left')
    await page.keyboard.up('ArrowLeft')
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('dialogue-box')).toBeVisible()
    for (let i = 0; i < 8; i++) {
      if (!(await page.evaluate(() => window.__game!.interaction().active))) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }
    await page.evaluate(() => window.__game!.teleport(4, 9))
    await page.keyboard.down('ArrowDown')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowDown')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_OUTSIDE')
    expect(await page.evaluate(() => window.__game!.player().grid.pos)).toEqual({ x: 53, y: 45 })

    // 2. Lounge 8 via (70, 51) from (70, 52)
    await page.evaluate(() => window.__game!.teleport(70, 52))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_LOUNGE8')
    await page.evaluate(() => window.__game!.teleport(7, 4))
    await page.keyboard.down('ArrowRight')
    await page.waitForFunction(() => window.__game?.player().grid.facing === 'right')
    await page.keyboard.up('ArrowRight')
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('dialogue-text')).toContainText('FRONTIER')
    for (let i = 0; i < 8; i++) {
      if (!(await page.evaluate(() => window.__game!.interaction().active))) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }
    await page.evaluate(() => window.__game!.teleport(4, 9))
    await page.keyboard.down('ArrowDown')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowDown')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_OUTSIDE')
    expect(await page.evaluate(() => window.__game!.player().grid.pos)).toEqual({ x: 70, y: 52 })

    // 3. Lounge 9 via (77, 45) from (77, 46)
    await page.evaluate(() => window.__game!.teleport(77, 46))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_LOUNGE9')
    await page.evaluate(() => window.__game!.teleport(6, 4))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.player().grid.facing === 'up')
    await page.keyboard.up('ArrowUp')
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('dialogue-text')).toContainText('hello')
    for (let i = 0; i < 6; i++) {
      if (!(await page.evaluate(() => window.__game!.interaction().active))) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }
    await page.evaluate(() => window.__game!.teleport(1, 9))
    await page.keyboard.down('ArrowDown')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowDown')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_OUTSIDE')
    expect(await page.evaluate(() => window.__game!.player().grid.pos)).toEqual({ x: 77, y: 46 })

    expect(consoleErrors).toEqual([])
  })
})
