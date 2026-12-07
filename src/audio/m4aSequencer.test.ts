import { describe, expect, it, vi } from 'vitest'
import { M4aSequencer, type M4aEventSink } from './m4aSequencer'
import {
  computeEnvelopeGainAt,
  computePlaybackRate,
  gbaEnvelopeToSeconds,
  midiNoteToFreq,
  resolveVoiceForNote,
} from './m4aSynth'
import type { KeysplitTable, M4aVoiceDef, ParsedM4aSong } from './types'

describe('m4aSynth math & voice resolution', () => {
  it('calcula midiNoteToFreq e computePlaybackRate corretamente', () => {
    expect(midiNoteToFreq(69)).toBeCloseTo(440, 3)
    expect(midiNoteToFreq(57)).toBeCloseTo(220, 3)
    // One octave above baseKey -> 2x playbackRate
    expect(computePlaybackRate(72, 60, 0, false)).toBeCloseTo(2, 4)
    // Fixed pitch (no resample) -> always 1
    expect(computePlaybackRate(72, 60, 2, true)).toBe(1)
    // +12 semitones pitch bend -> 2x
    expect(computePlaybackRate(60, 60, 12, false)).toBeCloseTo(2, 4)
  })

  it('converte envelopes GBA M4A (0..255) para tempos seguros em segundos', () => {
    const fast = gbaEnvelopeToSeconds(255, 0, 255, 0)
    expect(fast.attackSec).toBeGreaterThanOrEqual(0.002)
    expect(fast.attackSec).toBeLessThan(0.03)
    expect(fast.sustainLevel).toBeCloseTo(1, 3)
    expect(fast.releaseSec).toBeGreaterThanOrEqual(0.015)

    const perc = gbaEnvelopeToSeconds(255, 220, 0, 200)
    expect(perc.sustainLevel).toBe(0)
    expect(perc.decaySec).toBeGreaterThan(0.05)
    expect(perc.releaseSec).toBeGreaterThan(0.05)
  })

  it('resolveVoiceForNote resolve directsound, keysplit e drumset (keysplit_all)', () => {
    const voicegroups: Record<string, M4aVoiceDef[]> = {
      vg_main: [
        { type: 'drumset', subGroup: 'vg_drums' },
        { type: 'keysplit', subGroup: 'vg_trumpet_ks', table: 'ks_trumpet' },
        {
          type: 'directsound',
          baseKey: 60,
          pan: 0,
          sampleId: 'harp',
          attack: 255,
          decay: 240,
          sustain: 50,
          release: 200,
        },
      ],
      vg_trumpet_ks: [
        {
          type: 'directsound',
          baseKey: 60,
          pan: 0,
          sampleId: 'trumpet_low',
          attack: 255,
          decay: 0,
          sustain: 255,
          release: 180,
        },
        {
          type: 'directsound',
          baseKey: 72,
          pan: 0,
          sampleId: 'trumpet_high',
          attack: 255,
          decay: 0,
          sustain: 255,
          release: 180,
        },
      ],
      vg_drums: Array.from({ length: 40 }, (_, i) => ({
        type: 'directsound' as const,
        baseKey: 60,
        pan: 0,
        sampleId: `drum_${i}`,
        attack: 255,
        decay: 0,
        sustain: 255,
        release: 0,
      })),
    }

    const keysplits: Record<string, KeysplitTable> = {
      ks_trumpet: {
        minNote: 36,
        splits: [
          { voiceIndex: 0, maxNote: 66 },
          { voiceIndex: 1, maxNote: 108 },
        ],
      },
    }

    const lowTrumpet = resolveVoiceForNote(voicegroups, keysplits, 'vg_main', 1, 60)
    expect(lowTrumpet?.type === 'directsound' && lowTrumpet.sampleId).toBe('trumpet_low')

    const highTrumpet = resolveVoiceForNote(voicegroups, keysplits, 'vg_main', 1, 75)
    expect(highTrumpet?.type === 'directsound' && highTrumpet.sampleId).toBe('trumpet_high')

    const snare = resolveVoiceForNote(voicegroups, keysplits, 'vg_main', 0, 38)
    expect(snare?.type === 'directsound' && snare.sampleId).toBe('drum_38')

    // Drumset with base note offset (e.g. voice_group frlg_drumset, 36): note 40 -> index 4
    const offsetSnare = resolveVoiceForNote(voicegroups, keysplits, 'vg_main', 0, 40, {
      vg_drums: 36,
    })
    expect(offsetSnare?.type === 'directsound' && offsetSnare.sampleId).toBe('drum_4')
    expect(
      resolveVoiceForNote(voicegroups, keysplits, 'vg_main', 0, 30, { vg_drums: 36 }),
    ).toBeNull()
  })

  it('computeEnvelopeGainAt calcula envelope ADSR contínuo sem saltos para release no lookahead', () => {
    // Before note start -> floor
    expect(computeEnvelopeGainAt(0, 0.2, 0.01, 0.5, 0.5)).toBeCloseTo(0.0001, 5)
    // Halfway through attack -> ~0.1
    expect(computeEnvelopeGainAt(0.005, 0.2, 0.01, 0.5, 0.5)).toBeCloseTo(0.1, 2)
    // At end of attack -> peak 0.2
    expect(computeEnvelopeGainAt(0.01, 0.2, 0.01, 0.5, 0.5)).toBeCloseTo(0.2, 4)
    // Mid decay -> strictly between peak (0.2) and sustain (0.1)
    const mid = computeEnvelopeGainAt(0.26, 0.2, 0.01, 0.5, 0.5)
    expect(mid).toBeGreaterThan(0.1)
    expect(mid).toBeLessThan(0.2)
    // Past decay -> sustain (0.1)
    expect(computeEnvelopeGainAt(1.0, 0.2, 0.01, 0.5, 0.5)).toBeCloseTo(0.1, 4)
  })
})

describe('M4aSequencer', () => {
  it('toca intro uma vez e repete apenas o trecho [loopStartSec..loopEndSec] quando loop=true', () => {
    const song: ParsedM4aSong = {
      id: 'loop_test',
      voicegroup: 'vg_main',
      masterVolume: 100,
      durationSec: 1.0,
      loopStartSec: 0.5,
      loopEndSec: 1.0,
      events: [
        { t: 0.0, ch: 0, type: 'noteOn', note: 60, vel: 100 }, // intro only
        { t: 0.5, ch: 0, type: 'noteOn', note: 64, vel: 100 }, // loop body
        { t: 0.75, ch: 0, type: 'noteOff', note: 64 },
      ],
    }

    const dispatched: { note: number; when: number }[] = []
    const sink: M4aEventSink = {
      handleEvent(ev, when) {
        if (ev.type === 'noteOn') {
          dispatched.push({ note: ev.note, when })
        }
      },
      stopAll: vi.fn(),
    }

    let now = 0
    const seq = new M4aSequencer(song, sink, () => now, { loop: true, lookaheadSec: 0.2 })
    seq.start(0)

    // Step simulated clock across 1.7 seconds (intro 0..0.5, loop1 0.5..1.0, loop2 1.0..1.5, loop3 1.5..1.7)
    for (let t = 0; t <= 1.7; t += 0.1) {
      now = t
      seq.pump()
    }
    seq.stop()

    const introHits = dispatched.filter((d) => d.note === 60)
    const loopHits = dispatched.filter((d) => d.note === 64)
    expect(introHits).toHaveLength(1)
    expect(loopHits.length).toBeGreaterThanOrEqual(3)
    expect(loopHits[0].when).toBeCloseTo(0.5, 3)
    expect(loopHits[1].when).toBeCloseTo(1.0, 3)
    expect(loopHits[2].when).toBeCloseTo(1.5, 3)
  })

  it('encerra e chama onEnded quando loop=false (SFX one-shot)', () => {
    const song: ParsedM4aSong = {
      id: 'sfx_test',
      voicegroup: 'vg_sfx',
      masterVolume: 100,
      durationSec: 0.2,
      loopStartSec: 0,
      loopEndSec: 0.2,
      events: [{ t: 0.0, ch: 0, type: 'noteOn', note: 72, vel: 100 }],
    }

    const onEnded = vi.fn()
    const sink: M4aEventSink = {
      handleEvent: vi.fn(),
      stopAll: vi.fn(),
    }

    let now = 0
    const seq = new M4aSequencer(song, sink, () => now, {
      loop: false,
      lookaheadSec: 0.1,
      onEnded,
    })
    seq.start(0)
    seq.pump()
    expect(onEnded).not.toHaveBeenCalled()

    now = 0.5
    seq.pump()
    expect(onEnded).toHaveBeenCalledTimes(1)
  })
})
