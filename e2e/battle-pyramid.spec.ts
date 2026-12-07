import { expect, test, type Page } from '@playwright/test'

async function waitForMap(page: Page, mapId: string, timeout = 30000) {
  try {
    await page.waitForFunction(
      (expected) => {
        const w = window.__game?.world()
        return Boolean(w && w.currentMapId === expected && !w.transitioning && w.status === 'ready')
      },
      mapId,
      { timeout },
    )
  } catch (err) {
    const diag = await page.evaluate(() => ({
      currentMapId: window.__game?.world().currentMapId,
      mode: window.__game?.interaction().mode,
      pos: window.__game?.player().grid.pos,
    }))
    throw new Error(`waitForMap(${mapId}) failed: ${JSON.stringify(diag)}`, { cause: err })
  }
}

async function advanceUntilChoice(page: Page, timeout = 35000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const mode = await page.evaluate(() => window.__game?.interaction().mode ?? 'idle')
    if (mode === 'choice') return
    if (mode === 'message') {
      await page.evaluate(() => window.__game?.interaction().confirm())
    }
    await page.waitForTimeout(40)
  }
  throw new Error('Timed out waiting for choice menu')
}

async function advanceUntilIdle(page: Page, timeout = 20000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const active = await page.evaluate(() => window.__game?.interaction().active ?? false)
    if (!active) return
    const mode = await page.evaluate(() => window.__game?.interaction().mode ?? 'idle')
    if (mode === 'message' || mode === 'results') {
      await page.evaluate(() => window.__game?.interaction().confirm())
    }
    await page.waitForTimeout(40)
  }
  throw new Error('Timed out waiting for idle')
}

async function advanceUntilMapLeaves(page: Page, fromMapId: string, timeout = 15000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const state = await page.evaluate(() => ({
      mapId: window.__game?.world().currentMapId,
      transitioning: window.__game?.world().transitioning,
      mode: window.__game?.interaction().mode,
    }))
    if (state.mapId !== fromMapId || state.transitioning) return
    if (state.mode === 'message') await page.keyboard.press('KeyE')
    await page.waitForTimeout(80)
  }
  throw new Error(`Timed out waiting to leave ${fromMapId}`)
}

async function faceUpInPlace(page: Page) {
  await page.keyboard.down('ArrowUp')
  await page.waitForTimeout(160)
  await page.keyboard.up('ArrowUp')
  await page.waitForFunction(() => !window.__game?.player().moving)
}

test.describe('Battle Pyramid Interior E2E (all 3 rooms)', () => {
  test('entra/sai por (114,14), aumenta lanterna no andar escuro, sobe ao Top com Brandon (coord_event) e volta ao Lobby', async ({
    page,
  }) => {
    test.setTimeout(120000)
    const consoleErrors: string[] = []
    const failedAssets: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })
    page.on('pageerror', (err) => consoleErrors.push(err.message))
    page.on('response', (res) => {
      if (
        res.status() >= 400 &&
        (res.url().includes('/maps/interiors/') ||
          res.url().includes('/sprites/pokeemerald/') ||
          res.url().includes('/audio/pokeemerald/'))
      ) {
        failedAssets.push(`${res.status()} ${res.url()}`)
      }
    })

    await page.goto('/')
    await expect(page.locator('canvas').first()).toBeVisible()
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_OUTSIDE')
    await page.keyboard.press('Space')

    // 1. Enter Battle Pyramid via (114, 14) from (114, 15)
    await page.evaluate(() => window.__game!.teleport(114, 15))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_LOBBY')

    expect(await page.evaluate(() => window.__game!.audio().currentTrack)).toBe('mus_b_pyramid')

    // Exit south -> (114, 15)
    await page.keyboard.down('ArrowDown')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowDown')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_OUTSIDE')
    expect(await page.evaluate(() => window.__game!.player().grid.pos)).toEqual({ x: 114, y: 15 })

    // Re-enter Lobby
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_LOBBY')

    // 2. ResultsBoard at (5, 13) facing up
    await page.evaluate(() => window.__game!.teleport(5, 13))
    await faceUpInPlace(page)
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('results-board')).toBeVisible()
    await page.keyboard.press('Escape')
    await advanceUntilIdle(page)

    // 3. Start quest via Attendant at (7, 13) -> Floor
    await page.evaluate(() => window.__game!.teleport(7, 13))
    await faceUpInPlace(page)
    await page.keyboard.press('KeyE')
    await advanceUntilChoice(page)
    await page.keyboard.press('KeyE') // CHALLENGE
    await advanceUntilChoice(page)
    await page.keyboard.press('KeyE') // LV. 50
    await advanceUntilMapLeaves(page, 'MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_LOBBY')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_FLOOR')

    // Talk to Guide1 at (2, 4) from (2, 5) -> lightRadius increases!
    const radiusBefore = await page.evaluate(() => window.__game!.world().pyramidSession.lightRadius)
    await page.evaluate(() => window.__game!.teleport(2, 5))
    await faceUpInPlace(page)
    await page.keyboard.press('KeyE')
    await advanceUntilIdle(page)
    const radiusAfter = await page.evaluate(() => window.__game!.world().pyramidSession.lightRadius)
    expect(radiusAfter).toBeGreaterThan(radiusBefore)

    // Step onto blue exit warp (6, 1) from (6, 2) -> BattlePyramidTop (mus_b_pyramid_top)
    await page.evaluate(() => window.__game!.teleport(6, 2))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_TOP')
    expect(await page.evaluate(() => window.__game!.audio().currentTrack)).toBe('mus_b_pyramid_top')

    // Step onto coord_event (17, 9) from (17, 10) -> triggers Pyramid King Brandon!
    await page.evaluate(() => window.__game!.teleport(17, 10))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.interaction().active === true)
    await page.keyboard.up('ArrowUp')
    await advanceUntilChoice(page)
    await expect(page.getByTestId('dialogue-choice-0')).toContainText('RETURN TO LOBBY')
    await page.keyboard.press('KeyE')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_LOBBY')

    expect(failedAssets).toEqual([])
    expect(consoleErrors).toEqual([])
  })
})
