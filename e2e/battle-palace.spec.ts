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

test.describe('Battle Palace Interior E2E (all 3 rooms)', () => {
  test('entra por (101,56), percorre Corridor zen -> BattleRoom com Spenser e volta ao Lobby', async ({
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

    // Enter Battle Palace via (101, 56) from (101, 57)
    await page.evaluate(() => window.__game!.teleport(101, 57))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_PALACE_LOBBY')
    expect(await page.evaluate(() => window.__game!.audio().currentTrack)).toBe('mus_b_palace')

    // Singles Attendant (5, 6) from (5, 7) -> Corridor -> BattleRoom -> Lobby
    await page.evaluate(() => window.__game!.teleport(5, 7))
    await faceUpInPlace(page)
    await page.keyboard.press('KeyE')
    await advanceUntilChoice(page)
    await page.keyboard.press('KeyE') // CHALLENGE
    await advanceUntilChoice(page)
    await page.keyboard.press('KeyE') // LV. 50
    await advanceUntilMapLeaves(page, 'MAP_BATTLE_FRONTIER_BATTLE_PALACE_LOBBY')

    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_PALACE_BATTLE_ROOM', 35000)
    const visited = await page.evaluate(() => window.__game!.world().visitedMaps)
    expect(visited).toContain('MAP_BATTLE_FRONTIER_BATTLE_PALACE_CORRIDOR')

    await advanceUntilChoice(page)
    await page.keyboard.press('KeyE') // RETURN TO LOBBY
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_PALACE_LOBBY')

    expect(failedAssets).toEqual([])
    expect(consoleErrors).toEqual([])
  })
})
