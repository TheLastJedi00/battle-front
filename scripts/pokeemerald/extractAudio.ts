import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import type {
  AudioManifest,
  KeysplitTable,
  M4aSampleMeta,
  M4aVoiceDef,
  MusicTrackId,
  MusicTrackMeta,
  ParsedM4aSong,
} from '../../src/audio/types'
import {
  parseDirectSoundDataInc,
  parseKeysplitTables,
  parseMidiCfg,
  parseProgrammableWaveDataInc,
  parseProgrammableWavePcm,
  parseSmfMidi,
  parseVoicegroupInc,
  parseVoicegroupOffsets,
  parseWavMeta,
} from '../../src/logic/pokeemerald/m4aParser'

export const FRONTIER_MUSIC_TRACKS: MusicTrackMeta[] = [
  { id: 'mus_b_frontier', title: 'Battle Frontier' },
  { id: 'mus_b_tower', title: 'Battle Tower' },
  { id: 'mus_b_dome', title: 'Battle Dome' },
  { id: 'mus_b_dome_lobby', title: 'Battle Dome Lobby' },
  { id: 'mus_b_palace', title: 'Battle Palace' },
  { id: 'mus_b_arena', title: 'Battle Arena' },
  { id: 'mus_b_factory', title: 'Battle Factory' },
  { id: 'mus_b_pike', title: 'Battle Pike' },
  { id: 'mus_b_pyramid', title: 'Battle Pyramid' },
  { id: 'mus_b_pyramid_top', title: 'Battle Pyramid Top' },
  { id: 'mus_b_tower_rs', title: 'Battle Frontier Lounge' },
  { id: 'mus_lilycove_museum', title: 'Ranking Hall' },
  { id: 'mus_petalburg_woods', title: 'Artisan Cave' },
  { id: 'mus_poke_center', title: 'Pokémon Center' },
  { id: 'mus_poke_mart', title: 'Poké Mart' },
]

export const FRONTIER_SFX_ENTRIES: Record<string, string> = {
  blip: 'se_select.mid',
  select: 'se_click.mid',
  cancel: 'se_failure.mid',
  'wall-hit': 'se_wall_hit.mid',
  ledge: 'se_ledge.mid',
  'sudowoodo-shake': 'se_sudowoodo_shake.mid',
  water: 'se_m_waterfall.mid',
  door: 'se_door.mid',
  exit: 'se_exit.mid',
  'sliding-door': 'se_sliding_door.mid',
  elevator: 'se_elevator.mid',
  'ding-dong': 'se_ding_dong.mid',
  applause: 'se_applause.mid',
  heal: 'mus_heal.mid',
}

export const FRONTIER_CRY_ENTRIES: Record<string, string> = {
  'zigzagoon-cry': 'zigzagoon.wav',
  'sudowoodo-cry': 'sudowoodo.wav',
  'skitty-cry': 'skitty.wav',
  'meowth-cry': 'meowth.wav',
}

export type AudioExtractionSummary = {
  trackCount: number
  sfxCount: number
  cryCount: number
  sampleCount: number
  waveCount: number
  manifestPath: string
}

function loadAllVoicegroups(repoDir: string): {
  groups: Record<string, M4aVoiceDef[]>
  offsets: Record<string, number>
} {
  const groups: Record<string, M4aVoiceDef[]> = {}
  const offsets: Record<string, number> = {}
  const rootDir = resolve(repoDir, 'sound/voicegroups')
  const scanDir = (dir: string) => {
    if (!existsSync(dir)) return
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) {
        scanDir(full)
      } else if (entry.name.endsWith('.inc')) {
        const src = readFileSync(full, 'utf8')
        Object.assign(groups, parseVoicegroupInc(src))
        Object.assign(offsets, parseVoicegroupOffsets(src))
      }
    }
  }
  scanDir(rootDir)
  return { groups, offsets }
}

export function extractBattleFrontierAudio(
  repoDir: string,
  outAudioDir: string,
  publicBaseUrl = '/audio/pokeemerald',
): AudioExtractionSummary {
  const samplesOutDir = resolve(outAudioDir, 'samples')
  const criesOutDir = resolve(outAudioDir, 'cries')
  mkdirSync(samplesOutDir, { recursive: true })
  mkdirSync(criesOutDir, { recursive: true })

  const midiDir = resolve(repoDir, 'sound/songs/midi')
  const midiCfg = parseMidiCfg(readFileSync(resolve(midiDir, 'midi.cfg'), 'utf8'))
  const { groups: allVoicegroups, offsets: allVoicegroupOffsets } = loadAllVoicegroups(repoDir)
  const allKeysplits = parseKeysplitTables(
    readFileSync(resolve(repoDir, 'sound/keysplit_tables.inc'), 'utf8'),
  )
  const directSoundMap = parseDirectSoundDataInc(
    readFileSync(resolve(repoDir, 'sound/direct_sound_data.inc'), 'utf8'),
  )
  const waveDataMap = parseProgrammableWaveDataInc(
    readFileSync(resolve(repoDir, 'sound/programmable_wave_data.inc'), 'utf8'),
  )

  const music = {} as Record<MusicTrackId, ParsedM4aSong>
  const sfx: Record<string, ParsedM4aSong> = {}
  const neededVoicegroups = new Set<string>()
  const usedProgramsByGroup = new Map<string, Set<number>>()

  const registerSong = (song: ParsedM4aSong) => {
    neededVoicegroups.add(song.voicegroup)
    let set = usedProgramsByGroup.get(song.voicegroup)
    if (!set) {
      set = new Set<number>([0]) // default program 0 if a channel omits programChange
      usedProgramsByGroup.set(song.voicegroup, set)
    }
    for (const ev of song.events) {
      if (ev.type === 'program') {
        set.add(ev.program)
      }
    }
  }

  for (const track of FRONTIER_MUSIC_TRACKS) {
    const midFile = `${track.id}.mid`
    const cfg = midiCfg[midFile] ?? { voicegroup: `voicegroup_${track.id.replace(/^mus_/, '')}`, volume: 96 }
    const bytes = readFileSync(resolve(midiDir, midFile))
    const parsed = parseSmfMidi(bytes, track.id, cfg.voicegroup, cfg.volume)
    music[track.id] = parsed
    registerSong(parsed)
  }

  for (const [sfxId, midFile] of Object.entries(FRONTIER_SFX_ENTRIES)) {
    const cfg = midiCfg[midFile] ?? { voicegroup: 'voicegroup_rs_sfx_1', volume: 100 }
    const bytes = readFileSync(resolve(midiDir, midFile))
    const parsed = parseSmfMidi(bytes, sfxId, cfg.voicegroup, cfg.volume)
    sfx[sfxId] = parsed
    registerSong(parsed)
  }

  // Recursively collect voicegroups, keysplits, samples, and programmable waves
  const includedVoicegroups: Record<string, M4aVoiceDef[]> = {}
  const includedVoicegroupOffsets: Record<string, number> = {}
  const includedKeysplits: Record<string, KeysplitTable> = {}
  const includedSamples: Record<string, M4aSampleMeta> = {}
  const includedWaves: Record<string, number[]> = {}
  const copiedFiles = new Set<string>()

  const collectVoice = (voice: M4aVoiceDef) => {
    if (voice.type === 'directsound') {
      if (!voice.sampleId || includedSamples[voice.sampleId]) return
      const relPath = directSoundMap[voice.sampleId]
      if (!relPath) return
      const srcPath = resolve(repoDir, relPath)
      if (!existsSync(srcPath)) return
      const fileName = basename(srcPath)
      if (!copiedFiles.has(fileName)) {
        copyFileSync(srcPath, resolve(samplesOutDir, fileName))
        copiedFiles.add(fileName)
      }
      const meta = parseWavMeta(readFileSync(srcPath))
      includedSamples[voice.sampleId] = {
        url: `${publicBaseUrl}/samples/${fileName}`,
        sampleRate: meta.sampleRate,
        baseKey: meta.baseKey,
        loopStartSample: meta.loopStartSample,
        loopEndSample: meta.loopEndSample,
        looped: meta.looped,
      }
    } else if (voice.type === 'wave') {
      if (!voice.waveId || includedWaves[voice.waveId]) return
      const relPath = waveDataMap[voice.waveId]
      if (!relPath) return
      const srcPath = resolve(repoDir, relPath)
      if (!existsSync(srcPath)) return
      includedWaves[voice.waveId] = parseProgrammableWavePcm(readFileSync(srcPath))
    } else if (voice.type === 'keysplit') {
      if (allKeysplits[voice.table]) {
        includedKeysplits[voice.table] = allKeysplits[voice.table]
      }
      includeVoicegroup(voice.subGroup, null)
    } else if (voice.type === 'drumset') {
      includeVoicegroup(voice.subGroup, null)
    }
  }

  const includeVoicegroup = (vgName: string, programFilter: Set<number> | null) => {
    const raw = allVoicegroups[vgName]
    if (!raw) return
    if (!includedVoicegroups[vgName]) {
      includedVoicegroups[vgName] = raw
      if (allVoicegroupOffsets[vgName] !== undefined) {
        includedVoicegroupOffsets[vgName] = allVoicegroupOffsets[vgName]
      }
    }
    if (programFilter) {
      for (const prog of programFilter) {
        const v = raw[prog]
        if (v) collectVoice(v)
      }
    } else {
      for (const v of raw) {
        collectVoice(v)
      }
    }
  }

  for (const vgName of neededVoicegroups) {
    includeVoicegroup(vgName, usedProgramsByGroup.get(vgName) ?? null)
  }

  // Extract authentic Pokémon cries (.wav)
  const cries: Record<string, { url: string; sampleRate: number }> = {}
  for (const [cryId, fileName] of Object.entries(FRONTIER_CRY_ENTRIES)) {
    const srcPath = resolve(repoDir, 'sound/direct_sound_samples/cries', fileName)
    if (!existsSync(srcPath)) continue
    copyFileSync(srcPath, resolve(criesOutDir, fileName))
    const meta = parseWavMeta(readFileSync(srcPath))
    cries[cryId] = {
      url: `${publicBaseUrl}/cries/${fileName}`,
      sampleRate: meta.sampleRate,
    }
  }

  const manifest: AudioManifest = {
    version: 1,
    tracks: FRONTIER_MUSIC_TRACKS,
    music,
    sfx,
    cries,
    voicegroups: includedVoicegroups,
    voicegroupOffsets: includedVoicegroupOffsets,
    keysplits: includedKeysplits,
    samples: includedSamples,
    waves: includedWaves,
  }

  const manifestPath = resolve(outAudioDir, 'audio-manifest.json')
  writeFileSync(manifestPath, `${JSON.stringify(manifest)}\n`, 'utf8')

  return {
    trackCount: FRONTIER_MUSIC_TRACKS.length,
    sfxCount: Object.keys(sfx).length,
    cryCount: Object.keys(cries).length,
    sampleCount: Object.keys(includedSamples).length,
    waveCount: Object.keys(includedWaves).length,
    manifestPath,
  }
}
