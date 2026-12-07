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

test.describe('Pokémon Center (1F + 2F) E2E', () => {
  test('entra por (59,51), cura na Enfermeira Joy (MB_COUNTER), fala com Skitty, sobe ao 2F e sai para (59,52)', async ({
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

    // Enter Pokémon Center via (59, 51) from (59, 52)
    await page.evaluate(() => window.__game!.teleport(59, 52))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_POKEMON_CENTER_1F')
    expect(await page.evaluate(() => window.__game!.audio().currentTrack)).toBe('mus_poke_center')

    // Talk to Nurse Joy across MB_COUNTER at (7, 4) facing up
    await page.evaluate(() => window.__game!.teleport(7, 4))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.player().grid.facing === 'up')
    await page.keyboard.up('ArrowUp')
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('dialogue-box')).toBeVisible()
    for (let i = 0; i < 10; i++) {
      if (await page.evaluate(() => window.__game!.interaction().mode === 'choice')) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }
    await expect(page.getByTestId('dialogue-choices')).toBeVisible()
    // Select YES (index 0) to heal
    await page.evaluate(() => window.__game!.interaction().confirm())
    for (let i = 0; i < 25; i++) {
      const active = await page.evaluate(() => window.__game!.interaction().active)
      if (!active) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(140)
    }
    await expect(page.getByTestId('dialogue-box')).toBeHidden()

    // Talk to Skitty at (1, 3) from (1, 4)
    await page.evaluate(() => window.__game!.teleport(1, 4))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.player().grid.facing === 'up')
    await page.keyboard.up('ArrowUp')
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('dialogue-text')).toContainText('SKITTY')
    for (let i = 0; i < 5; i++) {
      if (!(await page.evaluate(() => window.__game!.interaction().active))) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }
    await expect(page.getByTestId('dialogue-box')).toBeHidden()

    // Take escalator to 2F via (1, 6) from (2, 6) walking left
    await page.evaluate(() => window.__game!.teleport(2, 6))
    await page.keyboard.down('ArrowLeft')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowLeft')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_POKEMON_CENTER_2F')

    // Talk to Union Room attendant across MB_COUNTER at (6, 4)
    await page.evaluate(() => window.__game!.teleport(6, 4))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.player().grid.facing === 'up')
    await page.keyboard.up('ArrowUp')
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('dialogue-text')).toContainText('UNION ROOM')
    for (let i = 0; i < 10; i++) {
      if (!(await page.evaluate(() => window.__game!.interaction().active))) break
      await page.evaluate(() => window.__game!.interaction().confirm())
      await page.waitForTimeout(80)
    }

    // Take escalator back down to 1F and exit to (59, 52)
    await page.evaluate(() => window.__game!.teleport(2, 6))
    await page.keyboard.down('ArrowLeft')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowLeft')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_POKEMON_CENTER_1F')

    await page.evaluate(() => window.__game!.teleport(7, 8))
    await page.keyboard.down('ArrowDown')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowDown')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_OUTSIDE')
    const exitPos = await page.evaluate(() => window.__game!.player().grid.pos)
    expect(exitPos).toEqual({ x: 59, y: 52 })
    expect(await page.evaluate(() => window.__game!.audio().currentTrack)).toBe('mus_b_frontier')

    expect(consoleErrors).toEqual([])
  })
})
