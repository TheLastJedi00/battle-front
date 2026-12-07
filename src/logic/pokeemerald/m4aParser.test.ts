import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  decodePcmWav,
  parseDirectSoundDataInc,
  parseKeysplitTables,
  parseMidiCfg,
  parseProgrammableWavePcm,
  parseSmfMidi,
  parseVoicegroupInc,
  parseVoicegroupOffsets,
  parseWavMeta,
} from './m4aParser'

function makeSyntheticMidi(): Uint8Array {
  // Format 1, 1 track, 24 TPQN
  const trackEvents = [
    // t=0: Set Tempo 500000 us/quarter (120 BPM => 24 ticks = 0.5s)
    0x00, 0xff, 0x51, 0x03, 0x07, 0xa1, 0x20,
    // t=0: Program change ch 0 -> prog 57 (trumpet)
    0x00, 0xc0, 57,
    // t=0: CC7 volume = 100
    0x00, 0xb0, 7, 100,
    // t=0: Note On ch 0 note 60 vel 110
    0x00, 0x90, 60, 110,
    // dt=24 (0.5s): Marker '[' (loop start)
    24, 0xff, 0x06, 0x01, 0x5b,
    // dt=0: Note Off ch 0 note 60
    0x00, 0x80, 60, 0,
    // dt=0: Note On ch 0 note 64 vel 100
    0x00, 0x90, 64, 100,
    // dt=24 (1.0s): Pitch bend center+1024 (8192+1024=9216 -> lsb=0, msb=72)
    24, 0xe0, 0x00, 72,
    // dt=24 (1.5s): Note Off note 64 + Marker ']' (loop end)
    24, 0x80, 64, 0,
    0x00, 0xff, 0x06, 0x01, 0x5d,
    // End of track
    0x00, 0xff, 0x2f, 0x00,
  ]

  const header = [
    0x4d, 0x54, 0x68, 0x64, // MThd
    0x00, 0x00, 0x00, 0x06, // len 6
    0x00, 0x01, // format 1
    0x00, 0x01, // 1 track
    0x00, 24, // 24 TPQN
    0x4d, 0x54, 0x72, 0x6b, // MTrk
    (trackEvents.length >> 24) & 0xff,
    (trackEvents.length >> 16) & 0xff,
    (trackEvents.length >> 8) & 0xff,
    trackEvents.length & 0xff,
  ]

  return new Uint8Array([...header, ...trackEvents])
}

function makeSyntheticWav(): Uint8Array {
  const buf = new ArrayBuffer(12 + 24 + 68 + 16)
  const v = new DataView(buf)
  const writeTag = (off: number, tag: string) => {
    for (let i = 0; i < 4; i++) v.setUint8(off + i, tag.charCodeAt(i))
  }
  writeTag(0, 'RIFF')
  v.setUint32(4, buf.byteLength - 8, true)
  writeTag(8, 'WAVE')

  // fmt chunk (16 bytes)
  writeTag(12, 'fmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true) // PCM
  v.setUint16(22, 1, true) // mono
  v.setUint32(24, 13379, true) // GBA sample rate
  v.setUint32(28, 13379, true)
  v.setUint16(32, 1, true)
  v.setUint16(34, 8, true)

  // smpl chunk (60 bytes: 36 header + 24 loop)
  const smplOff = 36
  writeTag(smplOff, 'smpl')
  v.setUint32(smplOff + 4, 60, true)
  v.setUint32(smplOff + 8 + 12, 60, true) // midiUnityNote
  v.setUint32(smplOff + 8 + 28, 1, true) // numSampleLoops
  v.setUint32(smplOff + 8 + 36 + 8, 1200, true) // loop start
  v.setUint32(smplOff + 8 + 36 + 12, 4800, true) // loop end

  // data chunk (8 bytes)
  const dataOff = smplOff + 68
  writeTag(dataOff, 'data')
  v.setUint32(dataOff + 4, 8, true)

  return new Uint8Array(buf)
}

describe('m4aParser', () => {
  it('parseSmfMidi decodifica tempos, eventos e marcadores de loop [ e ]', () => {
    const song = parseSmfMidi(makeSyntheticMidi(), 'test_song', 'b_frontier', 94)
    expect(song.id).toBe('test_song')
    expect(song.voicegroup).toBe('b_frontier')
    expect(song.masterVolume).toBe(94)
    expect(song.loopStartSec).toBeCloseTo(0.5, 4)
    expect(song.loopEndSec).toBeCloseTo(1.5, 4)
    expect(song.durationSec).toBeCloseTo(1.5, 4)
    expect(song.events.some((e) => e.type === 'program' && e.program === 57)).toBe(true)
    expect(song.events.some((e) => e.type === 'noteOn' && e.note === 60 && e.vel === 110)).toBe(true)
    expect(song.events.some((e) => e.type === 'pitchBend' && e.value === 1024)).toBe(true)
  })

  it('parseWavMeta lê fmt e smpl (sampleRate, baseKey, loopStart/End)', () => {
    const meta = parseWavMeta(makeSyntheticWav())
    expect(meta.sampleRate).toBe(13379)
    expect(meta.baseKey).toBe(60)
    expect(meta.looped).toBe(true)
    expect(meta.loopStartSample).toBe(1200)
    expect(meta.loopEndSample).toBe(4800)

    const realWav = resolve(
      'vendor/pokeemerald-expansion/sound/direct_sound_samples/sc88pro_french_horn_60.wav',
    )
    if (existsSync(realWav)) {
      const realMeta = parseWavMeta(readFileSync(realWav))
      expect(realMeta.sampleRate).toBeGreaterThan(8000)
      expect(realMeta.baseKey).toBe(60)
      expect(realMeta.looped).toBe(true)
      expect(realMeta.loopEndSample).toBeGreaterThan(realMeta.loopStartSample)
    }
  })

  it('parseKeysplitTables, parseVoicegroupInc, parseDirectSoundDataInc, parseMidiCfg e parseProgrammableWavePcm funcionam', () => {
    const ks = parseKeysplitTables(`
keysplit trumpet, 36
\tsplit 0, 66
\tsplit 1, 84
\tsplit 2, 108
`)
    expect(ks['keysplit_trumpet']).toEqual({
      minNote: 36,
      splits: [
        { voiceIndex: 0, maxNote: 66 },
        { voiceIndex: 1, maxNote: 84 },
        { voiceIndex: 2, maxNote: 108 },
      ],
    })

    const vgs = parseVoicegroupInc(`
voice_group demo_vg
\tvoice_directsound 60, 0, DirectSoundWaveData_sc88pro_harp, 255, 242, 51, 242
\tvoice_directsound_no_resample 60, 0, DirectSoundWaveData_kick, 255, 0, 255, 0
\tvoice_square_1 60, 0, 0, 2, 0, 0, 15, 0
\tvoice_square_2_alt 60, 0, 3, 0, 2, 4, 0
\tvoice_programmable_wave_alt 60, 0, ProgrammableWaveData_3, 0, 7, 15, 1
\tvoice_noise_alt 60, 0, 1, 0, 1, 7, 1
\tvoice_keysplit voicegroup_trumpet_keysplit, keysplit_trumpet
\tvoice_keysplit_all voicegroup_frlg_drumset
`)
    expect(vgs['voicegroup_demo_vg']).toHaveLength(8)
    expect(vgs['voicegroup_demo_vg'][0]).toMatchObject({
      type: 'directsound',
      sampleId: 'DirectSoundWaveData_sc88pro_harp',
      fixedPitch: false,
    })
    expect(vgs['voicegroup_demo_vg'][1]).toMatchObject({
      type: 'directsound',
      sampleId: 'DirectSoundWaveData_kick',
      fixedPitch: true,
    })
    expect(vgs['voicegroup_demo_vg'][2]).toMatchObject({ type: 'square', dutyCycle: 2 })
    expect(vgs['voicegroup_demo_vg'][3]).toMatchObject({ type: 'square', dutyCycle: 3 })
    expect(vgs['voicegroup_demo_vg'][4]).toMatchObject({
      type: 'wave',
      waveId: 'ProgrammableWaveData_3',
    })
    expect(vgs['voicegroup_demo_vg'][5]).toMatchObject({ type: 'noise', period: 1 })
    expect(vgs['voicegroup_demo_vg'][6]).toEqual({
      type: 'keysplit',
      subGroup: 'voicegroup_trumpet_keysplit',
      table: 'keysplit_trumpet',
    })
    expect(vgs['voicegroup_demo_vg'][7]).toEqual({
      type: 'drumset',
      subGroup: 'voicegroup_frlg_drumset',
    })

    const ds = parseDirectSoundDataInc(`
DirectSoundWaveData_sc88pro_harp::
\t.incbin "sound/direct_sound_samples/sc88pro_harp.bin"
`)
    expect(ds['DirectSoundWaveData_sc88pro_harp']).toBe('sound/direct_sound_samples/sc88pro_harp.wav')

    const cfg = parseMidiCfg(`
mus_b_frontier.mid:            -E -R50 -G_b_frontier -V094
se_wall_hit.mid:               -E -R50 -G_rs_sfx_1 -P2
`)
    expect(cfg['mus_b_frontier.mid']).toEqual({ voicegroup: 'voicegroup_b_frontier', volume: 94 })
    expect(cfg['se_wall_hit.mid']).toEqual({ voicegroup: 'voicegroup_rs_sfx_1', volume: 127 })

    const pcm = new Uint8Array(16).fill(0x0f) // alternates 0 and 15
    const wave = parseProgrammableWavePcm(pcm)
    expect(wave).toHaveLength(32)
    expect(wave[0]).toBeCloseTo(-1, 3)
    expect(wave[1]).toBeCloseTo(1, 3)

    // Drumset base note offset (e.g. voice_group frlg_drumset, 36)
    const offsets = parseVoicegroupOffsets(`
voice_group frlg_drumset, 36
\tvoice_directsound_no_resample 64, 64, DirectSoundWaveData_kick, 255, 0, 255, 0
voice_group route110_drumset, 40
`)
    expect(offsets).toEqual({
      voicegroup_frlg_drumset: 36,
      voicegroup_route110_drumset: 40,
    })

    // Direct 8-bit PCM WAV decoding (works even for 1672 Hz GBA samples)
    const wavBytes = makeSyntheticWav()
    // Fill 8 bytes of data chunk with [128, 255, 0, 128, ...]
    const dataPos = wavBytes.length - 8
    wavBytes[dataPos] = 128
    wavBytes[dataPos + 1] = 255
    wavBytes[dataPos + 2] = 0
    const decoded = decodePcmWav(wavBytes)
    expect(decoded).not.toBeNull()
    expect(decoded!.sampleRate).toBe(13379)
    expect(decoded!.samples[0]).toBeCloseTo(0, 3)
    expect(decoded!.samples[1]).toBeGreaterThan(0.98)
    expect(decoded!.samples[2]).toBeCloseTo(-1, 3)
  })
})
