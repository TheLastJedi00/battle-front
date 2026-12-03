import { expect, test } from '@playwright/test'

test.describe('Battle Frontier E2E (pokeemerald-expansion)', () => {
  test('carrega West+East, colide com NPC, atravessa fronteira West->East e pula ledge de 2 tiles', async ({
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

    // Verify Battle Frontier metadata loaded
    const meta = await page.evaluate(() => {
      const m = window.__game!.map()!
      return {
        width: m.width,
        height: m.height,
        westWidth: m.westWidth ?? 56,
        warps: m.warps?.length ?? 0,
        npcs: m.npcs?.length ?? 0,
        terrainKinds: m.terrainKinds?.length ?? 0,
        terrainHeights: m.terrainHeights?.length ?? 0,
        animations: m.atlas?.animations.length ?? 0,
      }
    })
    expect(meta.width).toBeGreaterThan(80)
    expect(meta.height).toBeGreaterThan(50)
    expect(meta.warps).toBeGreaterThanOrEqual(7)
    expect(meta.npcs).toBeGreaterThan(20)
    expect(meta.terrainKinds).toBe(meta.width * meta.height)
    expect(meta.terrainHeights).toBe(meta.width * meta.height)
    expect(meta.animations).toBeGreaterThan(0)

    // 1. Test West -> East stitched seam crossing
    const seamY = await page.evaluate(() => {
      const m = window.__game!.map()!
      const ww = m.westWidth ?? 56
      for (let y = 30; y < m.height - 5; y++) {
        const iLeft = y * m.width + (ww - 1)
        const iRight = y * m.width + ww
        if (!m.blocked[iLeft] && !m.blocked[iRight] && m.elevation![iLeft] === m.elevation![iRight]) {
          return y
        }
      }
      return -1
    })
    expect(seamY).toBeGreaterThan(0)

    await page.evaluate(
      ({ x, y }) => window.__game!.teleport(x, y),
      { x: meta.westWidth - 1, y: seamY },
    )
    await page.keyboard.down('ArrowRight')
    await page.waitForTimeout(240)
    await page.keyboard.up('ArrowRight')
    await page.waitForFunction(() => !window.__game!.player().moving)

    const crossedPos = await page.evaluate(() => window.__game!.player().grid.pos)
    expect(crossedPos.x).toBeGreaterThanOrEqual(meta.westWidth)

    // 2. Test collision against a static NPC tile
    const npcSpot = await page.evaluate(() => {
      const m = window.__game!.map()!
      for (const npc of m.npcs ?? []) {
        const leftX = npc.x - 1
        if (leftX >= 0 && !m.blocked[npc.y * m.width + leftX]) {
          return { startX: leftX, startY: npc.y, npcX: npc.x, npcY: npc.y }
        }
      }
      return null
    })
    expect(npcSpot).not.toBeNull()

    await page.evaluate(
      ({ x, y }) => window.__game!.teleport(x, y),
      { x: npcSpot!.startX, y: npcSpot!.startY },
    )
    await page.keyboard.down('ArrowRight')
    await page.waitForTimeout(240)
    await page.keyboard.up('ArrowRight')
    await page.waitForFunction(() => !window.__game!.player().moving)

    const againstNpc = await page.evaluate(() => window.__game!.player().grid)
    expect(againstNpc.pos).toEqual({ x: npcSpot!.startX, y: npcSpot!.startY })
    expect(againstNpc.facing).toBe('right')

    // 3. Test 2-tile ledge jump (MB_JUMP_SOUTH) and blocked reverse climb
    const ledgeSpot = await page.evaluate(() => {
      const m = window.__game!.map()!
      const mbSouth = m.behaviorConstants?.MB_JUMP_SOUTH ?? 0x3b
      for (let y = 1; y < m.height - 1; y++) {
        for (let x = 0; x < m.width; x++) {
          if (
            m.behaviors?.[y * m.width + x] === mbSouth &&
            !m.blocked[(y - 1) * m.width + x] &&
            !m.blocked[(y + 1) * m.width + x]
          ) {
            return { x, aboveY: y - 1, belowY: y + 1 }
          }
        }
      }
      return null
    })
    expect(ledgeSpot).not.toBeNull()

    await page.evaluate(
      ({ x, y }) => window.__game!.teleport(x, y),
      { x: ledgeSpot!.x, y: ledgeSpot!.aboveY },
    )
    await page.keyboard.down('ArrowDown')
    await page.waitForTimeout(120)
    await page.keyboard.up('ArrowDown')
    await page.waitForFunction(() => !window.__game!.player().moving)

    const afterJump = await page.evaluate(() => window.__game!.player().grid)
    expect(afterJump.pos).toEqual({ x: ledgeSpot!.x, y: ledgeSpot!.belowY })

    // Try climbing back up -> blocked
    await page.keyboard.down('ArrowUp')
    await page.waitForTimeout(220)
    await page.keyboard.up('ArrowUp')
    await page.waitForFunction(() => !window.__game!.player().moving)

    const blockedClimb = await page.evaluate(() => window.__game!.player().grid)
    expect(blockedClimb.pos).toEqual({ x: ledgeSpot!.x, y: ledgeSpot!.belowY })
    expect(blockedClimb.facing).toBe('up')

    // 4. Battle worker regression check
    const pkmnEvents = await page.evaluate(() => window.__game!.battleSmoke('pkmn'))
    expect(pkmnEvents[0]).toBe('start')
    expect(pkmnEvents[pkmnEvents.length - 1]).toBe('end')

    expect(consoleErrors).toEqual([])
  })
})
