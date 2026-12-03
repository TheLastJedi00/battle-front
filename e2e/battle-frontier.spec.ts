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
          res.url().includes('/sprites/pokeemerald/props/') ||
          res.url().includes('/audio/pokeemerald/'))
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

    // 6. Verify wall-hit and ledge SFX fired during exploration + Battle worker regression check
    const audioHistory = await page.evaluate(() => window.__game!.audio().engine.sfxHistory)
    expect(audioHistory).toContain('wall-hit')
    expect(audioHistory).toContain('ledge')

    const pkmnEvents = await page.evaluate(() => window.__game!.battleSmoke('pkmn'))
    expect(pkmnEvents[0]).toBe('start')
    expect(pkmnEvents[pkmnEvents.length - 1]).toBe('end')

    expect(failedAssets).toEqual([])
    expect(consoleErrors).toEqual([])
  })

  test('NPCs se movem no mapa e interações (placa, Maniacs, Ferry Attendant, Sudowoodo + Old Woman) funcionam como no original', async ({
    page,
  }) => {
    test.setTimeout(150_000)

    const consoleErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })
    page.on('pageerror', (err) => consoleErrors.push(err.message))

    await page.goto('/')
    await expect(page.locator('canvas').first()).toBeVisible()
    await page.waitForFunction(() => Boolean(window.__game?.map() && window.__game.npcs().length === 50))

    // Helper: face a blocked/occupied adjacent target tile by bumping toward it
    const teleportAndFace = async (tx: number, ty: number) => {
      const stand = await page.evaluate(
        ({ targetX, targetY }) => {
          const m = window.__game!.map()!
          const targetElev = m.elevation?.[targetY * m.width + targetX] ?? 3
          const candidates: { x: number; y: number; key: string; dir: string }[] = [
            { x: targetX, y: targetY + 1, key: 'ArrowUp', dir: 'up' },
            { x: targetX, y: targetY - 1, key: 'ArrowDown', dir: 'down' },
            { x: targetX + 1, y: targetY, key: 'ArrowLeft', dir: 'left' },
            { x: targetX - 1, y: targetY, key: 'ArrowRight', dir: 'right' },
          ]
          for (const c of candidates) {
            if (
              c.x >= 0 &&
              c.x < m.width &&
              c.y >= 0 &&
              c.y < m.height &&
              !m.blocked[c.y * m.width + c.x]
            ) {
              const candElev = m.elevation?.[c.y * m.width + c.x] ?? targetElev
              if (targetElev === 0 || candElev === 0 || candElev === targetElev) {
                return c
              }
            }
          }
          return null
        },
        { targetX: tx, targetY: ty },
      )
      expect(stand).not.toBeNull()
      await page.evaluate(({ x, y }) => window.__game!.teleport(x, y), { x: stand!.x, y: stand!.y })
      if (stand!.dir !== 'down') {
        await page.keyboard.down(stand!.key)
        await page.waitForFunction(
          (expectedDir) => window.__game!.player().grid.facing === expectedDir,
          stand!.dir,
          { timeout: 3000 },
        )
        await page.keyboard.up(stand!.key)
        await page.waitForFunction(() => !window.__game!.player().moving)
      }
      return stand!
    }

    // Helper: advance dialogue messages until inactive or choice menu appears, returning seen texts
    const advanceDialogue = async (stopOnChoice = false): Promise<string[]> => {
      const seen: string[] = []
      for (let i = 0; i < 40; i++) {
        const state = await page.evaluate(() => {
          const inter = window.__game!.interaction()
          return {
            active: inter.active,
            mode: inter.mode,
            pageComplete: inter.pageComplete,
            text: (inter.pages[inter.pageIndex] ?? []).join(' '),
          }
        })
        if (!state.active) break
        if (stopOnChoice && state.mode === 'choice') break
        if (state.mode === 'busy') {
          await page.waitForTimeout(150)
          continue
        }
        if (state.text && seen[seen.length - 1] !== state.text) {
          seen.push(state.text)
        }
        await page.keyboard.press('KeyE')
        await page.waitForTimeout(45)
      }
      return seen
    }

    // 1. Verify live NPC movement (patrollers move within their movementRange)
    const initialPatrollers = await page.evaluate(() =>
      window.__game!
        .npcs()
        .filter((n) => n.movementType.startsWith('MOVEMENT_TYPE_WALK_'))
        .map((n) => ({ id: n.id, x: n.x, y: n.y, originX: n.originX, originY: n.originY, rx: n.rangeX, ry: n.rangeY })),
    )
    expect(initialPatrollers.length).toBeGreaterThanOrEqual(4)

    await page.waitForFunction(
      (initial) => {
        const current = window.__game!.npcs()
        let movedCount = 0
        for (const prev of initial) {
          const cur = current.find((n) => n.id === prev.id)
          if (cur && (cur.x !== prev.x || cur.y !== prev.y)) movedCount++
        }
        return movedCount >= 2
      },
      initialPatrollers,
      { timeout: 6000 },
    )

    const afterPatrollers = await page.evaluate(() =>
      window.__game!.npcs().filter((n) => n.movementType.startsWith('MOVEMENT_TYPE_WALK_')),
    )
    for (const n of afterPatrollers) {
      expect(Math.abs(n.x - n.originX)).toBeLessThanOrEqual(n.rangeX)
      expect(Math.abs(n.y - n.originY)).toBeLessThanOrEqual(n.rangeY)
    }

    // 2. Read a Battle Frontier sign (Battle Dome sign)
    const domeSign = await page.evaluate(() =>
      window.__game!.map()!.signs!.find(
        (s) => s.scriptId === 'BattleFrontier_OutsideWest_EventScript_BattleDomeSign',
      ),
    )
    expect(domeSign).toBeDefined()
    await teleportAndFace(domeSign!.x, domeSign!.y)
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('dialogue-box')).toBeVisible()
    const signTexts = await advanceDialogue(false)
    expect(signTexts.join(' ')).toContain('BATTLE DOME')
    await expect(page.getByTestId('dialogue-box')).toBeHidden()

    // 3. Maniac 1 & Maniac 2 duo interaction
    const maniac1 = await page.evaluate(() =>
      window.__game!.npcs().find((n) => n.id === 'LOCALID_FRONTIER_MANIAC_1'),
    )
    expect(maniac1).toBeDefined()
    await teleportAndFace(maniac1!.x, maniac1!.y)
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('dialogue-box')).toBeVisible()
    const maniacTexts = await advanceDialogue(false)
    expect(maniacTexts.join(' ')).toContain('Hey, bro')
    expect(maniacTexts.join(' ')).toContain('lend you POKéMON')
    await expect(page.getByTestId('dialogue-box')).toBeHidden()

    // 4. Ferry Attendant multi-choice menu (SLATEPORT CITY / LILYCOVE CITY / CANCEL)
    const ferry = await page.evaluate(() =>
      window.__game!.npcs().find((n) => n.id === 'LOCALID_FRONTIER_FERRY_ATTENDANT'),
    )
    expect(ferry).toBeDefined()
    await teleportAndFace(ferry!.x, ferry!.y)
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('dialogue-box')).toBeVisible()
    await advanceDialogue(true)
    await expect(page.getByTestId('dialogue-choices')).toBeVisible()
    await expect(page.getByTestId('dialogue-choice-0')).toContainText('SLATEPORT CITY')
    await expect(page.getByTestId('dialogue-choice-1')).toContainText('LILYCOVE CITY')
    await expect(page.getByTestId('dialogue-choice-2')).toContainText('CANCEL')
    await page.getByTestId('dialogue-choice-2').click()
    const cancelTexts = await advanceDialogue(false)
    expect(cancelTexts.join(' ')).toContain('another time')
    await expect(page.getByTestId('dialogue-box')).toBeHidden()

    // 5. Sudowoodo + Wailmer Pail + Old Woman reactive flag + unlocked tile
    const oldWoman = await page.evaluate(() =>
      window.__game!.npcs().find(
        (n) => n.scriptId === 'BattleFrontier_OutsideEast_EventScript_OldWoman',
      ),
    )
    const sudowoodo = await page.evaluate(() =>
      window.__game!.npcs().find((n) => n.id === 'LOCALID_FRONTIER_SUDOWOODO'),
    )
    expect(oldWoman).toBeDefined()
    expect(sudowoodo).toBeDefined()

    // Old Woman before defeating Sudowoodo
    await teleportAndFace(oldWoman!.x, oldWoman!.y)
    await page.keyboard.press('KeyE')
    const oldBefore = await advanceDialogue(false)
    expect(oldBefore.join(' ')).toContain('seems to wiggle')

    // Interact with Sudowoodo -> choose Yes to use Wailmer Pail
    const sudoStand = await teleportAndFace(sudowoodo!.x, sudowoodo!.y)
    await page.keyboard.press('KeyE')
    await expect(page.getByTestId('dialogue-choices')).toBeVisible({ timeout: 5000 })
    await expect(page.getByTestId('dialogue-choice-0')).toContainText('Yes')
    await page.getByTestId('dialogue-choice-0').click()
    const sudoTexts = await advanceDialogue(false)
    expect(sudoTexts.join(' ')).toContain('WAILMER PAIL')
    expect(sudoTexts.join(' ')).toContain('attacked!')
    await expect(page.getByTestId('dialogue-box')).toBeHidden()

    // Verify FLAG_DEFEATED_SUDOWOODO is set and Sudowoodo is hidden
    const afterSudo = await page.evaluate(() => ({
      flags: window.__game!.flags(),
      sudo: window.__game!.npcs().find((n) => n.id === 'LOCALID_FRONTIER_SUDOWOODO'),
    }))
    expect(afterSudo.flags.FLAG_DEFEATED_SUDOWOODO).toBe(true)
    expect(afterSudo.sudo?.hidden).toBe(true)

    // Tile previously occupied by Sudowoodo is now walkable!
    await page.keyboard.down(sudoStand.key)
    await page.waitForFunction(
      ({ tx, ty }) => {
        const p = window.__game!.player().grid.pos
        return p.x === tx && p.y === ty
      },
      { tx: sudowoodo!.x, ty: sudowoodo!.y },
      { timeout: 3000 },
    )
    await page.keyboard.up(sudoStand.key)
    await page.waitForFunction(() => !window.__game!.player().moving)

    // Old Woman dialogue now reflects that Sudowoodo is gone
    await teleportAndFace(oldWoman!.x, oldWoman!.y)
    await page.keyboard.press('KeyE')
    const oldAfter = await advanceDialogue(false)
    expect(oldAfter.join(' ')).toContain('once was an odd tree')

    // Sound toggle & jukebox (8 Battle Frontier tracks) + real audio manifest & cries
    const audioBeforeToggle = await page.evaluate(() => {
      const a = window.__game!.audio()
      return {
        ready: a.ready,
        unlocked: a.unlocked,
        currentTrack: a.currentTrack,
        trackCount: a.tracks.length,
        sfxHistory: a.engine.sfxHistory,
      }
    })
    expect(audioBeforeToggle.ready).toBe(true)
    expect(audioBeforeToggle.unlocked).toBe(true)
    expect(audioBeforeToggle.currentTrack).toBe('mus_b_frontier')
    expect(audioBeforeToggle.trackCount).toBe(8)
    expect(audioBeforeToggle.sfxHistory).toContain('sudowoodo-cry')

    const musicSelect = page.getByTestId('music-select')
    await expect(musicSelect).toBeVisible()
    await musicSelect.selectOption('mus_b_tower')
    expect(await page.evaluate(() => window.__game!.audio().currentTrack)).toBe('mus_b_tower')
    await musicSelect.selectOption('mus_b_pyramid')
    expect(await page.evaluate(() => window.__game!.audio().currentTrack)).toBe('mus_b_pyramid')

    const soundBtn = page.getByTestId('sound-toggle')
    await expect(soundBtn).toContainText('AUDIO ON')
    await soundBtn.click()
    await expect(soundBtn).toContainText('AUDIO OFF')

    expect(consoleErrors).toEqual([])
  })
})
