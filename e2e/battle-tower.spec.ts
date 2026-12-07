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
      world: {
        currentMapId: window.__game?.world().currentMapId,
        transitioning: window.__game?.world().transitioning,
        visitedMaps: window.__game?.world().visitedMaps,
        towerSession: window.__game?.world().towerSession,
      },
      interaction: {
        active: window.__game?.interaction().active,
        mode: window.__game?.interaction().mode,
      },
      player: window.__game?.player().grid,
    }))
    throw new Error(`waitForMap(${mapId}) failed: ${JSON.stringify(diag)} — ${String(err)}`, {
      cause: err,
    })
  }
}

async function advanceUntilChoice(page: Page, timeout = 20000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const mode = await page.evaluate(() => window.__game?.interaction().mode ?? 'idle')
    if (mode === 'choice') return
    if (mode === 'message') {
      await page.keyboard.press('KeyE')
    }
    await page.waitForTimeout(80)
  }
  const finalMode = await page.evaluate(() => window.__game?.interaction().mode ?? 'idle')
  throw new Error(`Timed out waiting for choice menu (last mode=${finalMode})`)
}

async function advanceUntilIdle(page: Page, timeout = 15000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const active = await page.evaluate(() => window.__game?.interaction().active ?? false)
    if (!active) return
    const mode = await page.evaluate(() => window.__game?.interaction().mode ?? 'idle')
    if (mode === 'message' || mode === 'results') {
      await page.keyboard.press('KeyE')
    }
    await page.waitForTimeout(80)
  }
  throw new Error('Timed out waiting for interaction to become idle')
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
    if (state.mode === 'message') {
      await page.keyboard.press('KeyE')
    }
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

function attachTrackers(page: Page) {
  const consoleErrors: string[] = []
  const failedAssets: string[] = []

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })
  page.on('pageerror', (err) => {
    consoleErrors.push(err.message)
  })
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

  return { consoleErrors, failedAssets }
}

test.describe('Battle Tower Interior E2E (all 7 rooms)', () => {
  test('entra/sai pela porta da ilha e testa balcão, RulesBoard e ResultsBoard', async ({
    page,
  }) => {
    test.setTimeout(90000)
    const { consoleErrors, failedAssets } = attachTrackers(page)

    await page.goto('/')
    await expect(page.locator('canvas').first()).toBeVisible()
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_OUTSIDE')
    await page.keyboard.press('Space')

    // 1. Walk into Battle Tower door (72, 14) from (72, 15) -> Lobby + mus_b_tower
    await page.evaluate(() => window.__game!.teleport(72, 15))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY')

    const lobbyMeta = await page.evaluate(() => {
      const m = window.__game!.map()!
      const a = window.__game!.audio()
      const p = window.__game!.player().grid
      return {
        width: m.width,
        height: m.height,
        kind: m.kind,
        npcs: m.npcs?.length ?? 0,
        track: a.currentTrack,
        pos: p.pos,
        facing: p.facing,
      }
    })
    expect(lobbyMeta.width).toBe(25)
    expect(lobbyMeta.height).toBe(10)
    expect(lobbyMeta.kind).toBe('interior')
    expect(lobbyMeta.npcs).toBe(9)
    expect(lobbyMeta.track).toBe('mus_b_tower')
    expect(lobbyMeta.pos).toEqual({ x: 12, y: 9 })
    expect(lobbyMeta.facing).toBe('up')

    // 2. Exit south from mat (12, 9) -> back outside at (72, 15) facing down + mus_b_frontier
    await page.keyboard.down('ArrowDown')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowDown')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_OUTSIDE')

    const outsideReturn = await page.evaluate(() => ({
      pos: window.__game!.player().grid.pos,
      facing: window.__game!.player().grid.facing,
      track: window.__game!.audio().currentTrack,
    }))
    expect(outsideReturn.pos).toEqual({ x: 72, y: 15 })
    expect(outsideReturn.facing).toBe('down')
    expect(outsideReturn.track).toBe('mus_b_frontier')

    // Re-enter Battle Tower Lobby
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY')

    // 3. Test ResultsBoard at (4, 6) facing up -> ShowSinglesResults (4, 5)
    await page.evaluate(() => window.__game!.teleport(4, 6))
    await faceUpInPlace(page)
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('results-board')).toBeVisible()
    await expect(page.getByTestId('results-board')).toContainText('BATTLE TOWER — SINGLES')
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('results-board')).toBeHidden()
    await advanceUntilIdle(page)

    // 4. Test RulesBoard at (2, 2) facing up -> RulesBoard (2, 1)
    await page.evaluate(() => window.__game!.teleport(2, 2))
    await faceUpInPlace(page)
    await page.keyboard.press('KeyE')
    await advanceUntilChoice(page)
    await expect(page.getByTestId('dialogue-choice-0')).toContainText('BATTLE TOWER')
    await page.getByTestId('dialogue-choice-0').click()
    await advanceUntilChoice(page)
    await page.getByTestId('dialogue-choice-4').click()
    await advanceUntilIdle(page)

    // 5. Test Singles Attendant INFO -> reopens menu -> CANCEL
    await page.evaluate(() => window.__game!.teleport(6, 6))
    await faceUpInPlace(page)
    await page.keyboard.press('KeyE')
    await advanceUntilChoice(page)
    await expect(page.getByTestId('dialogue-choice-1')).toContainText('INFO')
    await page.getByTestId('dialogue-choice-1').click()
    await advanceUntilChoice(page)
    await page.getByTestId('dialogue-choice-2').click()
    await advanceUntilIdle(page)

    expect(failedAssets).toEqual([])
    expect(consoleErrors).toEqual([])
  })

  test('fluxo completo Singles: Lobby -> Elevator -> Corridor -> BattleRoom -> Lobby com SFX', async ({
    page,
  }) => {
    test.setTimeout(90000)
    const { consoleErrors, failedAssets } = attachTrackers(page)

    await page.goto('/')
    await expect(page.locator('canvas').first()).toBeVisible()
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_OUTSIDE')
    await page.keyboard.press('Space')

    await page.evaluate(() =>
      window.__game!.warpTo({
        mapId: 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY',
        warpId: 0,
        sfx: 'door',
      }),
    )
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY')

    // Singles Attendant -> CHALLENGE -> LV. 50
    await page.evaluate(() => window.__game!.teleport(6, 6))
    await faceUpInPlace(page)
    await page.keyboard.press('KeyE')
    await advanceUntilChoice(page)
    await page.getByTestId('dialogue-choice-0').click() // CHALLENGE
    await advanceUntilChoice(page)
    await expect(page.getByTestId('dialogue-choice-0')).toContainText('LV. 50')
    await page.getByTestId('dialogue-choice-0').click()

    await advanceUntilMapLeaves(page, 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_BATTLE_ROOM', 35000)

    const visitedSingles = await page.evaluate(() => window.__game!.world().visitedMaps)
    expect(visitedSingles).toContain('MAP_BATTLE_FRONTIER_BATTLE_TOWER_ELEVATOR')
    expect(visitedSingles).toContain('MAP_BATTLE_FRONTIER_BATTLE_TOWER_CORRIDOR')
    expect(visitedSingles).toContain('MAP_BATTLE_FRONTIER_BATTLE_TOWER_BATTLE_ROOM')

    const sfxAfterElevator = await page.evaluate(() => window.__game!.audio().engine.sfxHistory)
    expect(sfxAfterElevator).toContain('elevator')
    expect(sfxAfterElevator).toContain('ding-dong')

    // Return from BattleRoom to Lobby
    await advanceUntilChoice(page)
    await expect(page.getByTestId('dialogue-choice-0')).toContainText('RETURN TO LOBBY')
    await page.getByTestId('dialogue-choice-0').click()
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY')

    expect(failedAssets).toEqual([])
    expect(consoleErrors).toEqual([])
  })

  test('fluxo completo Multis: Lobby -> Elevator -> MultiPartnerRoom -> Partner1 -> Elevator -> MultiCorridor -> MultiBattleRoom -> Lobby', async ({
    page,
  }) => {
    test.setTimeout(90000)
    const { consoleErrors, failedAssets } = attachTrackers(page)

    await page.goto('/')
    await expect(page.locator('canvas').first()).toBeVisible()
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_OUTSIDE')
    await page.keyboard.press('Space')

    await page.evaluate(() =>
      window.__game!.warpTo({
        mapId: 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY',
        warpId: 0,
        sfx: 'door',
      }),
    )
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY')

    // Multis Attendant -> CHALLENGE -> LV. 50
    await page.evaluate(() => window.__game!.teleport(14, 6))
    await faceUpInPlace(page)
    await page.keyboard.press('KeyE')
    await advanceUntilChoice(page)
    await page.getByTestId('dialogue-choice-0').click() // CHALLENGE
    await advanceUntilChoice(page)
    await page.getByTestId('dialogue-choice-0').click() // LV. 50

    await advanceUntilMapLeaves(page, 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_PARTNER_ROOM', 35000)
    await advanceUntilIdle(page)

    // Verify 9 NPCs in MultiPartnerRoom (1 attendant + 8 partners)
    const salonNpcCount = await page.evaluate(() => window.__game!.npcs().length)
    expect(salonNpcCount).toBe(9)

    // Walk up to Partner1 (SAWYER at (2, 10)) from (2, 11) and select YES
    await page.evaluate(() => window.__game!.teleport(2, 11))
    await faceUpInPlace(page)
    await page.keyboard.press('KeyE')
    await advanceUntilChoice(page)
    await expect(page.getByTestId('dialogue-choice-0')).toContainText('YES')
    await page.getByTestId('dialogue-choice-0').click()

    await advanceUntilMapLeaves(page, 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_PARTNER_ROOM')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_BATTLE_ROOM', 35000)

    const visitedAll = await page.evaluate(() => window.__game!.world().visitedMaps)
    expect(visitedAll).toContain('MAP_BATTLE_FRONTIER_BATTLE_TOWER_ELEVATOR')
    expect(visitedAll).toContain('MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_PARTNER_ROOM')
    expect(visitedAll).toContain('MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_CORRIDOR')
    expect(visitedAll).toContain('MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_BATTLE_ROOM')

    const sessionInMultiBattle = await page.evaluate(() => window.__game!.world().towerSession)
    expect(sessionInMultiBattle.chosenPartnerId).toBe('Partner1')
    expect(sessionInMultiBattle.partnerName).toBe('SAWYER')
    expect(sessionInMultiBattle.partnerSpriteKey).toBe('hiker')

    // Return from MultiBattleRoom to Lobby
    await advanceUntilChoice(page)
    await expect(page.getByTestId('dialogue-choice-0')).toContainText('RETURN TO LOBBY')
    await page.getByTestId('dialogue-choice-0').click()
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY')

    expect(failedAssets).toEqual([])
    expect(consoleErrors).toEqual([])
  })
})
