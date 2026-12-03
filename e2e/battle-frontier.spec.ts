import { expect, test } from '@playwright/test'

test.describe('Battle Frontier E2E (pokeemerald-expansion)', () => {
  test('carrega West+East, colide com NPC, atravessa fronteira West->East e pula ledge de 2 tiles', async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    const failedAssets: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text())
      }
    })
    page.on('pageerror', (err) => {
      consoleErrors.push(err.message)
    })
    page.on('response', (res) => {
      if (
        res.status() >= 400 &&
        (res.url().includes('/sprites/pokeemerald/buildings/') ||
          res.url().includes('/sprites/pokeemerald/props/'))
      ) {
        failedAssets.push(`${res.status()} ${res.url()}`)
      }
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
        buildings: m.buildings?.length ?? 0,
        props: m.props?.length ?? 0,
        entranceArches: m.props?.filter((p) => p.kind === 'entrance-arch').length ?? 0,
        arenaArches: m.props?.filter((p) => p.kind === 'arena-arch').length ?? 0,
        flags: m.props?.filter((p) => p.kind === 'flag').length ?? 0,
      }
    })
    expect(meta.width).toBeGreaterThan(80)
    expect(meta.height).toBeGreaterThan(50)
    expect(meta.warps).toBeGreaterThanOrEqual(7)
    expect(meta.npcs).toBeGreaterThan(20)
    expect(meta.terrainKinds).toBe(meta.width * meta.height)
    expect(meta.terrainHeights).toBe(meta.width * meta.height)
    expect(meta.animations).toBeGreaterThan(0)
    expect(meta.buildings).toBe(24)
    expect(meta.props).toBeGreaterThan(400)
    expect(meta.entranceArches).toBe(3)
    expect(meta.arenaArches).toBe(1)
    expect(meta.flags).toBeGreaterThan(15)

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
      const liveNpcs = window.__game!.npcs()
      for (const npc of liveNpcs) {
        if (npc.hidden || !npc.movementType.startsWith('MOVEMENT_TYPE_FACE_')) continue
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

    // 4. Tour iconic 3D buildings across terraces & verify building wall collision preserved
    const landmarkTour = [
      { name: 'reception-gate', x: 26, y: 66 },
      { name: 'pokemon-center', x: 59, y: 53 },
      { name: 'battle-tower', x: 72, y: 16 },
      { name: 'battle-dome', x: 19, y: 19 },
      { name: 'battle-pike', x: 42, y: 29 },
      { name: 'battle-pyramid', x: 114, y: 16 },
    ]
    for (const spot of landmarkTour) {
      await page.evaluate(({ x, y }) => window.__game!.teleport(x, y), spot)
      await page.waitForTimeout(160)
    }

    // Walking straight into Pokemon Center wall (60, 51) from (60, 52) must stay blocked
    await page.evaluate(() => window.__game!.teleport(60, 52))
    await page.keyboard.down('ArrowUp')
    await page.waitForTimeout(220)
    await page.keyboard.up('ArrowUp')
    await page.waitForFunction(() => !window.__game!.player().moving)
    const againstBuildingWall = await page.evaluate(() => window.__game!.player().grid)
    expect(againstBuildingWall.pos).toEqual({ x: 60, y: 52 })
    expect(againstBuildingWall.facing).toBe('up')

    // 5. Walk physically UNDERNEATH the north entrance arch & Battle Arena gate arch + verify pillar collision
    await page.evaluate(() => window.__game!.teleport(26, 60))
    await page.keyboard.down('ArrowUp')
    await page.waitForTimeout(380)
    await page.keyboard.up('ArrowUp')
    await page.waitForFunction(() => !window.__game!.player().moving)
    const underNorthArch = await page.evaluate(() => window.__game!.player().grid.pos)
    expect(underNorthArch.x).toBe(26)
    expect(underNorthArch.y).toBeLessThan(60)

    // Pillar at (24, 60) must stay blocked when walking left from (25, 60)
    await page.evaluate(() => window.__game!.teleport(25, 60))
    await page.keyboard.down('ArrowLeft')
    await page.waitForTimeout(220)
    await page.keyboard.up('ArrowLeft')
    await page.waitForFunction(() => !window.__game!.player().moving)
    const againstPillar = await page.evaluate(() => window.__game!.player().grid.pos)
    expect(againstPillar).toEqual({ x: 25, y: 60 })

    // Walk underneath Battle Arena dojo gate arch from (95, 39) northward
    await page.evaluate(() => window.__game!.teleport(95, 39))
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.__game!.player().grid.pos.y <= 37, { timeout: 4000 })
    await page.keyboard.up('ArrowUp')
    await page.waitForFunction(() => !window.__game!.player().moving)
    const underArenaArch = await page.evaluate(() => window.__game!.player().grid.pos)
    expect(underArenaArch.x).toBe(95)
    expect(underArenaArch.y).toBeLessThanOrEqual(37)

    // 6. Battle worker regression check
    const pkmnEvents = await page.evaluate(() => window.__game!.battleSmoke('pkmn'))
    expect(pkmnEvents[0]).toBe('start')
    expect(pkmnEvents[pkmnEvents.length - 1]).toBe('end')

    expect(failedAssets).toEqual([])
    expect(consoleErrors).toEqual([])
  })
})
