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

test.describe("Scott's House Interior E2E", () => {
  test('entra por (44,5), recebe boas-vindas +3 BP de Scott, abre menu na 2ª conversa e sai para (44,6)', async ({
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

    const initialBp = await page.evaluate(() => window.__game!.world().battlePoints)

    // Enter Scott's House via (44, 5) from (44, 6)
    await page.evaluate(() => window.__game!.teleport(44, 6))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_SCOTTS_HOUSE')
    expect(await page.evaluate(() => window.__game!.audio().currentTrack)).toBe('mus_b_tower_rs')

    // First conversation with Scott at (2, 3) from (2, 4) -> +3 BP
    await page.evaluate(() => window.__game!.teleport(2, 4))
    await page.keyboard.down('ArrowUp')
    await page.waitForTimeout(160)
    await page.keyboard.up('ArrowUp')
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('dialogue-box')).toBeVisible()
    for (let i = 0; i < 45; i++) {
      const active = await page.evaluate(() => window.__game!.interaction().active)
      if (!active) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(100)
    }
    await expect(page.getByTestId('dialogue-box')).toBeHidden()
    expect(await page.evaluate(() => window.__game!.world().battlePoints)).toBe(initialBp + 3)

    // Second conversation -> milestone choice menu
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('dialogue-box')).toBeVisible()
    for (let i = 0; i < 8; i++) {
      const hasChoice = await page.evaluate(() => window.__game!.interaction().mode === 'choice')
      if (hasChoice) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }
    await expect(page.getByTestId('dialogue-choices')).toBeVisible()
    await expect(page.getByTestId('dialogue-choices')).toContainText('SILVER SYMBOLS')
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('dialogue-box')).toBeHidden()

    // Exit back to (44, 6)
    await page.evaluate(() => window.__game!.teleport(2, 7))
    await page.keyboard.down('ArrowDown')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowDown')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_OUTSIDE')
    const exitPos = await page.evaluate(() => window.__game!.player().grid.pos)
    expect(exitPos).toEqual({ x: 44, y: 6 })

    expect(consoleErrors).toEqual([])
  })
})
