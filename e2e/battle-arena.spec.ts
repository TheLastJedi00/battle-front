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

async function advanceUntilChoice(page: Page, timeout = 25000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const mode = await page.evaluate(() => window.__game?.interaction().mode ?? 'idle')
    if (mode === 'choice') return
    if (mode === 'message') await page.evaluate(() => window.__game?.interaction().confirm())
    await page.waitForTimeout(40)
  }
  throw new Error('Timed out waiting for choice')
}

async function advanceUntilMapLeaves(page: Page, fromMapId: string, timeout = 20000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const state = await page.evaluate(() => ({
      mapId: window.__game?.world().currentMapId,
      transitioning: window.__game?.world().transitioning,
      mode: window.__game?.interaction().mode,
    }))
    if (state.mapId !== fromMapId || state.transitioning) return
    if (state.mode === 'message') await page.evaluate(() => window.__game?.interaction().confirm())
    await page.waitForTimeout(40)
  }
  throw new Error(`Timed out leaving ${fromMapId}`)
}

async function faceUpInPlace(page: Page) {
  await page.keyboard.down('ArrowUp')
  await page.waitForTimeout(160)
  await page.keyboard.up('ArrowUp')
  await page.waitForFunction(() => !window.__game?.player().moving)
}

test.describe('Battle Arena Interior E2E (all 3 rooms)', () => {
  test('entra por (95,29), percorre Corridor -> BattleRoom com Greta e volta ao Lobby', async ({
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

    // Enter Battle Arena via (95, 29) from (95, 30)
    await page.evaluate(() => window.__game!.teleport(95, 30))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_ARENA_LOBBY')
    expect(await page.evaluate(() => window.__game!.audio().currentTrack)).toBe('mus_b_arena')

    // Attendant (7, 7) from (7, 8) -> Corridor -> BattleRoom (9 NPCs) -> Lobby
    await page.evaluate(() => window.__game!.teleport(7, 8))
    await faceUpInPlace(page)
    await page.keyboard.press('KeyE')
    await advanceUntilChoice(page)
    await page.keyboard.press('KeyE') // CHALLENGE
    await advanceUntilChoice(page)
    await page.keyboard.press('KeyE') // LV. 50
    await advanceUntilMapLeaves(page, 'MAP_BATTLE_FRONTIER_BATTLE_ARENA_LOBBY')

    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_ARENA_BATTLE_ROOM', 35000)
    expect(await page.evaluate(() => window.__game!.npcs().length)).toBe(9)
    expect(await page.evaluate(() => window.__game!.world().visitedMaps)).toContain(
      'MAP_BATTLE_FRONTIER_BATTLE_ARENA_CORRIDOR',
    )

    await advanceUntilChoice(page)
    await page.keyboard.press('KeyE') // RETURN TO LOBBY
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_ARENA_LOBBY')

    expect(failedAssets).toEqual([])
    expect(consoleErrors).toEqual([])
  })
})
