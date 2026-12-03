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
    }))
    throw new Error(`waitForMap(${mapId}) failed: ${JSON.stringify(diag)}`, { cause: err })
  }
}

async function advanceUntilMode(page: Page, targetMode: string, timeout = 25000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const mode = await page.evaluate(() => window.__game?.interaction().mode ?? 'idle')
    if (mode === targetMode) return
    if (mode === 'message') await page.evaluate(() => window.__game?.interaction().confirm())
    await page.waitForTimeout(40)
  }
  throw new Error(`Timed out waiting for mode=${targetMode}`)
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
  throw new Error(`Timed out waiting to leave ${fromMapId}`)
}

async function faceUpInPlace(page: Page) {
  await page.keyboard.down('ArrowUp')
  await page.waitForTimeout(160)
  await page.keyboard.up('ArrowUp')
  await page.waitForFunction(() => !window.__game?.player().moving)
}

test.describe('Battle Factory Interior E2E (all 3 rooms)', () => {
  test('entra/sai por (11,38), escolhe 3 Rental Pokémon no terminal e chega à BattleRoom com Noland', async ({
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

    // 1. Enter Battle Factory via (11, 38) from (11, 39)
    await page.evaluate(() => window.__game!.teleport(11, 39))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_LOBBY')
    expect(await page.evaluate(() => window.__game!.audio().currentTrack)).toBe('mus_b_factory')

    // 2. Singles Attendant at (4, 7) from (4, 8) -> PreBattleRoom
    await page.evaluate(() => window.__game!.teleport(4, 8))
    await faceUpInPlace(page)
    await page.keyboard.press('KeyE')
    await advanceUntilMode(page, 'choice')
    await page.keyboard.press('KeyE') // CHALLENGE
    await advanceUntilMode(page, 'choice')
    await page.keyboard.press('KeyE') // LV. 50
    await advanceUntilMapLeaves(page, 'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_LOBBY')

    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_PRE_BATTLE_ROOM', 35000)
    await advanceUntilMode(page, 'rental-terminal')
    await expect(page.getByTestId('rental-terminal')).toBeVisible()

    // Select 3 Rental Pokémon and confirm (use DOM click via evaluate for speed under SwiftShader)
    await page.evaluate(() => {
      for (let i = 0; i < 3; i++) {
        ;(document.querySelector(`[data-testid="rental-card-${i}"]`) as HTMLButtonElement)?.click()
      }
    })
    await page.waitForTimeout(100)
    await page.evaluate(() => {
      ;(document.querySelector('[data-testid="rental-confirm"]') as HTMLButtonElement)?.click()
    })

    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_BATTLE_ROOM', 35000)
    const selectedCount = await page.evaluate(
      () => window.__game!.world().factorySession.selectedIds.length,
    )
    expect(selectedCount).toBe(3)
    expect(await page.evaluate(() => window.__game!.npcs().length)).toBe(8)

    // Return to Lobby
    await advanceUntilMode(page, 'choice')
    await page.keyboard.press('KeyE')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_FACTORY_LOBBY')

    expect(failedAssets).toEqual([])
    expect(consoleErrors).toEqual([])
  })
})
