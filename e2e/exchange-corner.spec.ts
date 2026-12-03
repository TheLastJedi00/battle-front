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

async function advanceUntilMode(page: Page, targetMode: string, timeout = 20000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const mode = await page.evaluate(() => window.__game?.interaction().mode ?? 'idle')
    if (mode === targetMode) return
    if (mode === 'message') await page.evaluate(() => window.__game?.interaction().confirm())
    await page.waitForTimeout(40)
  }
  throw new Error(`Timed out waiting for mode=${targetMode}`)
}

async function faceUpInPlace(page: Page) {
  await page.keyboard.down('ArrowUp')
  await page.waitForTimeout(160)
  await page.keyboard.up('ArrowUp')
  await page.waitForFunction(() => !window.__game?.player().moving)
}

test.describe('Exchange Service Corner E2E', () => {
  test('entra por (66,28), interage via MB_COUNTER com VitaminClerk, resgata item BP e sai', async ({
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
    await page.keyboard.press('Space')

    // Enter Exchange Service Corner via (66, 28) from (66, 29)
    await page.evaluate(() => window.__game!.teleport(66, 29))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game?.world().transitioning === true)
    await page.keyboard.up('ArrowUp')
    await waitForMap(page, 'MAP_BATTLE_FRONTIER_EXCHANGE_SERVICE_CORNER')
    expect(await page.evaluate(() => window.__game!.audio().currentTrack)).toBe('mus_b_tower_rs')

    // Interact via MB_COUNTER (9, 6) from (9, 7) -> VitaminClerk (9, 5)
    const bpBefore = await page.evaluate(() => window.__game!.world().battlePoints)
    await page.evaluate(() => window.__game!.teleport(9, 7))
    await faceUpInPlace(page)
    await page.keyboard.press('KeyE')
    await advanceUntilMode(page, 'shop-catalog')
    await expect(page.getByTestId('shop-catalog')).toBeVisible()
    await expect(page.getByTestId('shop-catalog')).toContainText('PROTEIN')

    // Buy Protein (1 BP)
    await page.evaluate(() => {
      ;(document.querySelector('[data-testid="shop-buy-0"]') as HTMLButtonElement)?.click()
    })
    await page.waitForTimeout(80)
    const bpAfter = await page.evaluate(() => window.__game!.world().battlePoints)
    expect(bpAfter).toBe(bpBefore - 1)

    await page.keyboard.press('Escape')
    await advanceUntilMode(page, 'idle')

    expect(consoleErrors).toEqual([])
  })
})
