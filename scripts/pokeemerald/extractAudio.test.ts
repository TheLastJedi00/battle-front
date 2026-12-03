import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { AudioManifest } from '../../src/audio/types'
import {
  extractBattleFrontierAudio,
  FRONTIER_CRY_ENTRIES,
  FRONTIER_MUSIC_TRACKS,
  FRONTIER_SFX_ENTRIES,
} from './extractAudio'

describe('extractAudio', () => {
  it('declara as faixas da Battle Frontier, SFX de overworld/interiores e cries', () => {
    expect(FRONTIER_MUSIC_TRACKS.length).toBeGreaterThanOrEqual(9)
    expect(FRONTIER_MUSIC_TRACKS[0].id).toBe('mus_b_frontier')
    expect(FRONTIER_MUSIC_TRACKS.some((t) => t.id === 'mus_b_dome_lobby')).toBe(true)
    for (const sfx of [
      'blip',
      'cancel',
      'ding-dong',
      'door',
      'elevator',
      'exit',
      'ledge',
      'select',
      'sliding-door',
      'sudowoodo-shake',
      'wall-hit',
      'water',
      'applause',
    ]) {
      expect(FRONTIER_SFX_ENTRIES[sfx], `missing SFX ${sfx}`).toBeTruthy()
    }
    expect(FRONTIER_CRY_ENTRIES['sudowoodo-cry']).toBe('sudowoodo.wav')
    expect(FRONTIER_CRY_ENTRIES['zigzagoon-cry']).toBe('zigzagoon.wav')
  })

  const repoDir = resolve('vendor/pokeemerald-expansion')

  it.skipIf(!existsSync(repoDir))(
    'extrai audio-manifest.json válido, samples .wav e cries reais da Battle Frontier',
    () => {
      const tmpOut = mkdtempSync(join(tmpdir(), 'frontier-audio-test-'))
      try {
        const summary = extractBattleFrontierAudio(repoDir, tmpOut, '/audio/pokeemerald')
        const manifestPath = join(tmpOut, 'audio-manifest.json')
        expect(existsSync(manifestPath)).toBe(true)

        const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as AudioManifest
        expect(manifest.version).toBe(1)
        expect(manifest.tracks.length).toBe(FRONTIER_MUSIC_TRACKS.length)

        // Check mus_b_frontier parsed events & loop markers
        const frontier = manifest.music.mus_b_frontier
        expect(frontier).toBeDefined()
        expect(frontier.events.length).toBeGreaterThan(500)
        expect(frontier.loopEndSec).toBeGreaterThan(frontier.loopStartSec)

        // All 8 songs present
        for (const track of FRONTIER_MUSIC_TRACKS) {
          expect(manifest.music[track.id]?.events.length).toBeGreaterThan(100)
          expect(manifest.voicegroups[manifest.music[track.id].voicegroup]).toBeDefined()
        }

        // All 7 SFX present
        for (const sfxId of Object.keys(FRONTIER_SFX_ENTRIES)) {
          expect(manifest.sfx[sfxId]?.events.length).toBeGreaterThan(0)
        }

        // Both real cries copied to disk
        expect(existsSync(join(tmpOut, 'cries', 'zigzagoon.wav'))).toBe(true)
        expect(existsSync(join(tmpOut, 'cries', 'sudowoodo.wav'))).toBe(true)
        expect(manifest.cries['zigzagoon-cry'].url).toBe('/audio/pokeemerald/cries/zigzagoon.wav')
        expect(manifest.cries['sudowoodo-cry'].url).toBe('/audio/pokeemerald/cries/sudowoodo.wav')

        // Every referenced sample .wav exists on disk
        expect(summary.sampleCount).toBeGreaterThan(15)
        for (const sample of Object.values(manifest.samples)) {
          const filename = sample.url.split('/').pop()!
          expect(existsSync(join(tmpOut, 'samples', filename)), `missing ${filename}`).toBe(true)
        }
      } finally {
        rmSync(tmpOut, { recursive: true, force: true })
      }
    },
  )
})
