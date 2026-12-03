import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { InteriorMapJson } from '../../src/logic/types'
import {
  BATTLE_TOWER_INTERIOR_SPECS,
  BATTLE_TOWER_PARTNER_ROSTER,
  extractAllBattleTowerInteriors,
} from './extractInteriorMap'

describe('extractInteriorMap', () => {
  it('declara todas as 7 salas da Battle Tower e os 8 parceiros do Multi Salon', () => {
    expect(BATTLE_TOWER_INTERIOR_SPECS).toHaveLength(7)
    expect(BATTLE_TOWER_INTERIOR_SPECS.map((s) => s.mapId)).toEqual([
      'MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY',
      'MAP_BATTLE_FRONTIER_BATTLE_TOWER_ELEVATOR',
      'MAP_BATTLE_FRONTIER_BATTLE_TOWER_CORRIDOR',
      'MAP_BATTLE_FRONTIER_BATTLE_TOWER_BATTLE_ROOM',
      'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_PARTNER_ROOM',
      'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_CORRIDOR',
      'MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_BATTLE_ROOM',
    ])
    expect(BATTLE_TOWER_PARTNER_ROSTER).toHaveLength(8)
  })

  const repoDir = resolve('vendor/pokeemerald-expansion')

  it.skipIf(!existsSync(repoDir))(
    'extrai BattleTowerLobby (25x10, 9 NPCs, 5 signs, MB_COUNTER, atlas e diálogos) + demais 6 salas',
    () => {
      const tmpMaps = mkdtempSync(join(tmpdir(), 'frontier-interiors-maps-'))
      const tmpSprites = mkdtempSync(join(tmpdir(), 'frontier-interiors-sprites-'))
      try {
        const summaries = extractAllBattleTowerInteriors(repoDir, tmpMaps, tmpSprites)
        expect(summaries).toHaveLength(7)

        const lobbyPath = join(tmpMaps, 'battle-tower-lobby.json')
        expect(existsSync(lobbyPath)).toBe(true)
        const lobby = JSON.parse(readFileSync(lobbyPath, 'utf8')) as InteriorMapJson

        expect(lobby.version).toBe(1)
        expect(lobby.id).toBe('MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY')
        expect(lobby.kind).toBe('interior')
        expect(lobby.width).toBe(25)
        expect(lobby.height).toBe(10)
        expect(lobby.musicTrack).toBe('mus_b_tower')
        expect(lobby.npcs).toHaveLength(9)
        expect(lobby.warps).toHaveLength(3)
        expect(lobby.signs).toHaveLength(5)

        // MB_COUNTER must be detected at the 4 reception counters (y=6, x=6,10,14,18)
        const mbCounter = lobby.behaviorConstants?.MB_COUNTER ?? 0x80
        expect(lobby.behaviors.filter((b) => b === mbCounter).length).toBeGreaterThanOrEqual(4)

        // Atlas PNG files generated on disk
        expect(existsSync(join(tmpMaps, 'battle-tower-lobby-ground-atlas.png'))).toBe(true)
        expect(existsSync(join(tmpMaps, 'battle-tower-lobby-overhead-atlas.png'))).toBe(true)

        // Dialogues extracted from BattleFrontier_BattleTowerLobby/scripts.inc
        expect(lobby.dialogues.texts['BattleFrontier_BattleTowerLobby_Text_RulesAreListed']).toBeDefined()
        expect(
          lobby.dialogues.texts['BattleFrontier_BattleTowerLobby_Text_WelcomSingleBattle'],
        ).toBeDefined()

        // MultiPartnerRoom has 9 NPCs (1 attendant + 8 partner trainers with resolved spriteKeys)
        const partnerRoom = JSON.parse(
          readFileSync(join(tmpMaps, 'battle-tower-multi-partner-room.json'), 'utf8'),
        ) as InteriorMapJson
        expect(partnerRoom.npcs).toHaveLength(9)
        for (const npc of partnerRoom.npcs) {
          expect(npc.spriteKey).not.toContain('var_')
          expect(existsSync(join(tmpSprites, `${npc.spriteKey}.png`))).toBe(true)
        }
      } finally {
        rmSync(tmpMaps, { recursive: true, force: true })
        rmSync(tmpSprites, { recursive: true, force: true })
      }
    },
  )
})
