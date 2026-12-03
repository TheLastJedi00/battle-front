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
      pos: window.__game?.player().grid.pos,
    }))
    throw new Error(`waitForMap(${mapId}) failed: ${JSON.stringify(diag)}`, { cause: err })
  }
}

async function advanceUntilChoice(page: Page, timeout = 25000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const mode = await page.evaluate(() => window.__game?.interaction().mode ?? 'idle')
    if (mode === 'choice') return
    if (mode === 'message') await page.evaluate(() => window.__game?.interaction().confirm())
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

test.describe('Battle Pike Interior E2E (all 6 rooms)', () => {
  test('entra/sai por (42,27), percorre Corridor -> ThreePathRoom (HintGiver) -> RoomWildMons -> ThreePathRoom -> RoomNormal -> RoomFinal -> Lobby', async ({
    page,
  }) => {
    test.setTimeout(150000)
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

    // 1. Enter Battle Pike via (42, 27) from (42, 28)
    await page.evaluate(() => window.__game!.teleport(42, 28))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_LOBBY')
    expect(await page.evaluate(() => window.__game!.audio().currentTrack)).toBe('mus_b_pike')

    // 2. Start challenge at Attendant (5, 5) from (5, 6) -> Corridor -> ThreePathRoom
    await page.evaluate(() => window.__game!.teleport(5, 6))
    await faceUpInPlace(page)
    await page.keyboard.press('KeyE')
    await advanceUntilChoice(page)
    await page.keyboard.press('KeyE') // CHALLENGE
    await advanceUntilChoice(page)
    await page.keyboard.press('KeyE') // LV. 50
    await advanceUntilMapLeaves(page, 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_LOBBY')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_THREE_PATH_ROOM', 35000)

    // Talk to HintGiver at (8, 5) from (8, 6)
    await page.evaluate(() => window.__game!.teleport(8, 6))
    await faceUpInPlace(page)
    await page.keyboard.press('KeyE')
    await advanceUntilIdle(page)

    // Room 1: Pick Center curtain (6, 3) from (6, 4) -> RoomNormal (preset 1 center = HEAL_FULL)
    await page.evaluate(() => window.__game!.teleport(6, 4))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_ROOM_NORMAL', 35000)

    // Exit RoomNormal at (4, 3) from (4, 4) -> Room 2 ThreePathRoom
    await page.evaluate(() => window.__game!.teleport(4, 4))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_THREE_PATH_ROOM', 35000)

    // Room 2: Pick Left curtain (2, 3) from (2, 4) -> RoomWildMons (preset 2 left = WILD_MONS)
    await page.evaluate(() => window.__game!.teleport(2, 4))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_ROOM_WILD_MONS', 35000)

    // Exit RoomWildMons at (4, 3) -> RoomFinal -> congrats -> Lobby
    await page.evaluate(() => window.__game!.teleport(4, 4))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_ROOM_FINAL', 35000)
    await advanceUntilMapLeaves(page, 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_ROOM_FINAL')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_BATTLE_PIKE_LOBBY', 35000)

    const visited = await page.evaluate(() => window.__game!.world().visitedMaps)
    expect(visited).toContain('MAP_BATTLE_FRONTIER_BATTLE_PIKE_CORRIDOR')
    expect(visited).toContain('MAP_BATTLE_FRONTIER_BATTLE_PIKE_THREE_PATH_ROOM')
    expect(visited).toContain('MAP_BATTLE_FRONTIER_BATTLE_PIKE_ROOM_WILD_MONS')
    expect(visited).toContain('MAP_BATTLE_FRONTIER_BATTLE_PIKE_ROOM_NORMAL')
    expect(visited).toContain('MAP_BATTLE_FRONTIER_BATTLE_PIKE_ROOM_FINAL')

    expect(failedAssets).toEqual([])
    expect(consoleErrors).toEqual([])
  })
})
