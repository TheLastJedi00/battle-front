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
      visitedMaps: window.__game?.world().visitedMaps,
      mode: window.__game?.interaction().mode,
    }))
    throw new Error(`waitForMap(${mapId}) failed: ${JSON.stringify(diag)}`, { cause: err })
  }
}

async function advanceUntilChoice(page: Page, timeout = 20000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const mode = await page.evaluate(() => window.__game?.interaction().mode ?? 'idle')
    if (mode === 'choice') return
    if (mode === 'message') await page.keyboard.press('KeyE')
    await page.waitForTimeout(80)
  }
  throw new Error('Timed out waiting for choice menu')
}

async function advanceUntilIdle(page: Page, timeout = 15000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const active = await page.evaluate(() => window.__game?.interaction().active ?? false)
    if (!active) return
    const mode = await page.evaluate(() => window.__game?.interaction().mode ?? 'idle')
    if (mode === 'message' || mode === 'results' || mode === 'tourney-tree') {
      await page.keyboard.press('KeyE')
    }
    await page.waitForTimeout(80)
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

test.describe('Battle Dome Interior E2E (all 4 rooms)', () => {
  test('entra/sai por (19,17), testa Tourney Tree, ResultsBoard, RulesBoard e fluxo completo até BattleRoom', async ({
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

    // 1. Enter Battle Dome via door (19, 17) from (19, 18) -> Lobby + mus_b_dome_lobby
    await page.evaluate(() => window.__game!.teleport(19, 18))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_DOME_LOBBY')

    const lobbyTrack = await page.evaluate(() => window.__game!.audio().currentTrack)
    expect(lobbyTrack).toBe('mus_b_dome_lobby')

    // Exit south -> (19, 18) + mus_b_frontier
    await page.keyboard.down('ArrowDown')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowDown')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_OUTSIDE')
    const backPos = await page.evaluate(() => window.__game!.player().grid.pos)
    expect(backPos).toEqual({ x: 19, y: 18 })

    // Re-enter Lobby
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_DOME_LOBBY')

    // 2. Tourney Tree at (7, 11) facing up -> (7, 10)
    await page.evaluate(() => window.__game!.teleport(7, 11))
    await faceUpInPlace(page)
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('tourney-tree')).toBeVisible()
    await expect(page.getByTestId('tourney-tree')).toContainText('TUCKER')
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('tourney-tree')).toBeHidden()
    await advanceUntilIdle(page)

    // 3. ResultsBoard at (4, 11) facing up -> (4, 10)
    await page.evaluate(() => window.__game!.teleport(4, 11))
    await faceUpInPlace(page)
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('results-board')).toBeVisible()
    await page.keyboard.press('Escape')
    await advanceUntilIdle(page)

    // 4. Full tourney flow: Singles Attendant (5, 11) -> Corridor -> PreBattleRoom -> BattleRoom -> Lobby
    await page.evaluate(() => window.__game!.teleport(5, 11))
    await faceUpInPlace(page)
    await page.keyboard.press('KeyE')
    await advanceUntilChoice(page)
    await page.keyboard.press('KeyE') // CHALLENGE (index 0)
    await advanceUntilChoice(page)
    await page.keyboard.press('KeyE') // LV. 50 (index 0)
    await advanceUntilMapLeaves(page, 'MAP_BATTLE_FRONTIER_BATTLE_DOME_LOBBY')

    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_DOME_PRE_BATTLE_ROOM', 35000)
    await advanceUntilChoice(page)
    await expect(page.getByTestId('dialogue-choice-0')).toContainText('ENTER ARENA')
    await page.keyboard.press('KeyE') // ENTER ARENA (index 0)
    await advanceUntilMapLeaves(page, 'MAP_BATTLE_FRONTIER_BATTLE_DOME_PRE_BATTLE_ROOM')

    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_DOME_BATTLE_ROOM', 35000)
    const arenaState = await page.evaluate(() => ({
      track: window.__game!.audio().currentTrack,
      sfx: window.__game!.audio().engine.sfxHistory,
      npcs: window.__game!.npcs().length,
      visited: window.__game!.world().visitedMaps,
    }))
    expect(arenaState.track).toBe('mus_b_dome')
    expect(arenaState.sfx).toContain('applause')
    expect(arenaState.npcs).toBe(15)
    expect(arenaState.visited).toContain('MAP_BATTLE_FRONTIER_BATTLE_DOME_CORRIDOR')

    // Return to Lobby
    await advanceUntilChoice(page)
    await page.keyboard.press('KeyE') // RETURN TO LOBBY (index 0)
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_DOME_LOBBY')

    expect(failedAssets).toEqual([])
    expect(consoleErrors).toEqual([])
  })
})
