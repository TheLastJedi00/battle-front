import { expect, test } from '@playwright/test'

test.describe('Hub exploration & battle worker E2E', () => {
  test('carrega o mapa sem erros de console, move com setas/WASD, colide e roda motores no worker', async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text())
      }
    })
    page.on('pageerror', (err) => {
      consoleErrors.push(err.message)
    })

    await page.goto('/')
    await expect(page.locator('canvas').first()).toBeVisible()
    await page.waitForFunction(() => {
      const g = window.__game
      const map = g?.map()
      if (!g || !map) return false
      const pos = g.player().grid.pos
      return pos.x === map.spawn.x && pos.y === map.spawn.y
    })

    const initial = await page.evaluate(() => window.__game!.player().grid)
    expect(initial.pos).toEqual({ x: 20, y: 26 })

    // Move up 1 step with ArrowUp
    await page.keyboard.down('ArrowUp')
    await page.waitForTimeout(220)
    await page.keyboard.up('ArrowUp')
    await page.waitForFunction(() => !window.__game!.player().moving)

    const afterUp = await page.evaluate(() => window.__game!.player().grid)
    expect(afterUp.pos.y).toBeLessThan(initial.pos.y)
    expect(afterUp.facing).toBe('up')

    // Move right with WASD (KeyD)
    const beforeRight = afterUp.pos.x
    await page.keyboard.down('KeyD')
    await page.waitForTimeout(220)
    await page.keyboard.up('KeyD')
    await page.waitForFunction(() => !window.__game!.player().moving)

    const afterRight = await page.evaluate(() => window.__game!.player().grid)
    expect(afterRight.pos.x).toBeGreaterThan(beforeRight)
    expect(afterRight.facing).toBe('right')

    // Walk down until hitting the southern collision border (y = 29 is blocked, max free y = 28)
    await page.keyboard.down('ArrowDown')
    await page.waitForTimeout(1400)
    await page.keyboard.up('ArrowDown')
    await page.waitForFunction(() => !window.__game!.player().moving)

    const atBorder = await page.evaluate(() => window.__game!.player().grid)
    expect(atBorder.pos.y).toBe(28)
    expect(atBorder.facing).toBe('down')

    // Smoke test both battle engines inside the Web Worker
    const fakeEvents = await page.evaluate(() => window.__game!.battleSmoke('fake'))
    expect(fakeEvents[0]).toBe('start')
    expect(fakeEvents[fakeEvents.length - 1]).toBe('end')

    const pkmnEvents = await page.evaluate(() => window.__game!.battleSmoke('pkmn'))
    expect(pkmnEvents[0]).toBe('start')
    expect(pkmnEvents[pkmnEvents.length - 1]).toBe('end')

    expect(consoleErrors).toEqual([])
  })
})
