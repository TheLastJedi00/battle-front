import type {
  AudioManifest,
  KeysplitTable,
  M4aDirectSoundVoice,
  M4aMidiEvent,
  M4aNoiseVoice,
  M4aSquareVoice,
  M4aVoiceDef,
  M4aWaveVoice,
} from './types'
import type { M4aEventSink } from './m4aSequencer'

export type DecodedSampleBuffer = {
  buffer: AudioBuffer
  rawSampleRate: number
}

export type ResolvedPlayableVoice =
  | (M4aDirectSoundVoice & { isDrum?: boolean })
  | (M4aSquareVoice & { isDrum?: boolean })
  | (M4aWaveVoice & { isDrum?: boolean })
  | (M4aNoiseVoice & { isDrum?: boolean })

export function midiNoteToFreq(note: number): number {
  return 440 * Math.pow(2, (note - 69) / 12)
}

export function computePlaybackRate(
  note: number,
  baseKey: number,
  bendSemitones: number,
  fixedPitch = false,
): number {
  if (fixedPitch) return 1
  return Math.pow(2, (note - baseKey + bendSemitones) / 12)
}

function gbaDecayByteToSec(byteVal: number, minSec: number, maxSec: number): number {
  if (byteVal <= 0) return minSec
  if (byteVal >= 255) return maxSec
  const ratio = byteVal / 256
  // Frames to drop to ~5% amplitude: ln(0.05) / ln(ratio)
  const frames = Math.log(0.05) / Math.log(ratio)
  return Math.max(minSec, Math.min(maxSec, frames / 60))
}

export function gbaEnvelopeToSeconds(
  attack: number,
  decay: number,
  sustain: number,
  release: number,
  isPsg = false,
): { attackSec: number; decaySec: number; sustainLevel: number; releaseSec: number } {
  if (isPsg) {
    const attackSec = Math.max(0.004, attack * 0.015)
    const decaySec = Math.max(0.02, decay > 0 ? decay * 0.085 : 0.02)
    const sustainLevel = Math.max(0, Math.min(1, sustain / 15))
    const releaseSec = Math.max(0.018, release > 0 ? release * 0.07 : 0.02)
    return { attackSec, decaySec, sustainLevel, releaseSec }
  }

  const attackSec =
    attack >= 255
      ? 0.004
      : Math.max(0.004, Math.min(2.5, (255 / Math.max(1, attack)) / 60))
  const decaySec = gbaDecayByteToSec(decay, 0.015, 4.0)
  const sustainLevel = Math.max(0, Math.min(1, sustain / 255))
  const releaseSec = gbaDecayByteToSec(release, 0.02, 2.5)
  return { attackSec, decaySec, sustainLevel, releaseSec }
}

/**
 * Analytically computes the exact ADSR envelope gain at `elapsedSec` after noteOn.
 * Used when scheduling lookahead noteOff releases so we never read stale `gain.value`.
 */
export function computeEnvelopeGainAt(
  elapsedSec: number,
  peakGain: number,
  attackSec: number,
  decaySec: number,
  sustainLevel: number,
): number {
  const floor = 0.0001
  const peak = Math.max(floor, peakGain)
  if (elapsedSec <= 0) return floor

  if (elapsedSec < attackSec) {
    return floor + (peak - floor) * (elapsedSec / Math.max(0.0001, attackSec))
  }

  if (sustainLevel >= 0.995 || decaySec <= 0) {
    return peak
  }

  const sustainGain = Math.max(floor, peak * sustainLevel)
  const decayElapsed = elapsedSec - attackSec
  if (decayElapsed >= decaySec) {
    return sustainGain
  }
  return peak * Math.pow(sustainGain / peak, decayElapsed / decaySec)
}

export function resolveVoiceForNote(
  voicegroups: Record<string, M4aVoiceDef[]>,
  keysplits: Record<string, KeysplitTable>,
  vgName: string,
  program: number,
  note: number,
  voicegroupOffsets?: Record<string, number>,
): ResolvedPlayableVoice | null {
  const group = voicegroups[vgName]
  if (!group || group.length === 0) return null
  const entry = group[program] ?? group[0]
  if (!entry) return null

  if (entry.type === 'keysplit') {
    const sub = voicegroups[entry.subGroup]
    const ks = keysplits[entry.table]
    if (!sub || sub.length === 0) return null
    let subIdx = 0
    if (ks && ks.splits.length > 0) {
      subIdx = ks.splits[ks.splits.length - 1].voiceIndex
      for (const sp of ks.splits) {
        if (note <= sp.maxNote) {
          subIdx = sp.voiceIndex
          break
        }
      }
    }
    const resolved = sub[subIdx] ?? sub[0]
    if (!resolved || resolved.type === 'keysplit' || resolved.type === 'drumset') return null
    return resolved
  }

  if (entry.type === 'drumset') {
    const sub = voicegroups[entry.subGroup]
    if (!sub || sub.length === 0) return null
    const baseOffset = voicegroupOffsets?.[entry.subGroup] ?? 0
    const idx = note - baseOffset
    if (idx < 0 || idx >= sub.length) return null
    const resolved = sub[idx]
    if (!resolved || resolved.type === 'keysplit' || resolved.type === 'drumset') return null
    return { ...resolved, isDrum: true }
  }

  return entry
}

type ChannelState = {
  program: number
  volume: number
  expression: number
  pan: number // -1..1
  pitchBend: number // -8192..8191
  bendRange: number // semitones
  rpnMsb: number
  rpnLsb: number
}

type ActiveVoiceHandle = {
  ch: number
  note: number
  baseKey: number
  rawRateScale: number
  fixedPitch: boolean
  isDrum: boolean
  kind: 'directsound' | 'square' | 'wave' | 'noise'
  source: AudioBufferSourceNode | OscillatorNode
  gain: GainNode
  noteOnTime: number
  attackSec: number
  decaySec: number
  releaseSec: number
  peakGain: number
  sustainLevel: number
  stopped: boolean
}

const DUTY_RATIOS = [0.125, 0.25, 0.5, 0.75]

export class M4aSynthVoicePool implements M4aEventSink {
  private ctx: AudioContext
  private destination: AudioNode
  private manifest: AudioManifest
  private voicegroup: string
  private masterScale: number
  private sampleBuffers: Map<string, DecodedSampleBuffer>
  private channels = new Map<number, ChannelState>()
  private activeVoices: ActiveVoiceHandle[] = []
  private squareWaves = new Map<number, PeriodicWave>()
  private waveBuffers = new Map<string, AudioBuffer>()
  private noiseBuffers = new Map<number, AudioBuffer>()

  constructor(
    ctx: AudioContext,
    destination: AudioNode,
    manifest: AudioManifest,
    voicegroup: string,
    masterVolume: number,
    sampleBuffers: Map<string, DecodedSampleBuffer>,
  ) {
    this.ctx = ctx
    this.destination = destination
    this.manifest = manifest
    this.voicegroup = voicegroup
    this.masterScale = Math.max(0.05, Math.min(1.2, (masterVolume / 127) * 0.42))
    this.sampleBuffers = sampleBuffers
  }

  private getChannel(ch: number): ChannelState {
    let state = this.channels.get(ch)
    if (!state) {
      state = {
        program: 0,
        volume: 100,
        expression: 127,
        pan: 0,
        pitchBend: 0,
        bendRange: 2,
        rpnMsb: 127,
        rpnLsb: 127,
      }
      this.channels.set(ch, state)
    }
    return state
  }

  private getSquareWave(dutyIdx: number): PeriodicWave {
    const idx = ((dutyIdx % 4) + 4) % 4
    let wave = this.squareWaves.get(idx)
    if (!wave) {
      const duty = DUTY_RATIOS[idx]
      const harmonics = 24
      const real = new Float32Array(harmonics + 1)
      const imag = new Float32Array(harmonics + 1)
      for (let n = 1; n <= harmonics; n++) {
        imag[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty)
      }
      wave = this.ctx.createPeriodicWave(real, imag, { disableNormalization: false })
      this.squareWaves.set(idx, wave)
    }
    return wave
  }

  private getWaveBuffer(waveId: string): AudioBuffer | null {
    let buf = this.waveBuffers.get(waveId)
    if (!buf) {
      const samples = this.manifest.waves[waveId]
      if (!samples || samples.length === 0) return null
      buf = this.ctx.createBuffer(1, samples.length, this.ctx.sampleRate)
      const ch = buf.getChannelData(0)
      for (let i = 0; i < samples.length; i++) {
        ch[i] = samples[i]
      }
      this.waveBuffers.set(waveId, buf)
    }
    return buf
  }

  private getNoiseBuffer(period: number): AudioBuffer {
    const key = period ? 1 : 0
    let buf = this.noiseBuffers.get(key)
    if (!buf) {
      const length = key === 1 ? 127 : 32767
      buf = this.ctx.createBuffer(1, length, 22050)
      const data = buf.getChannelData(0)
      let lfsr = key === 1 ? 0x7f : 0x7fff
      for (let i = 0; i < length; i++) {
        const bit = (lfsr ^ (lfsr >> 1)) & 1
        lfsr = (lfsr >> 1) | (bit << (key === 1 ? 6 : 14))
        data[i] = lfsr & 1 ? 0.65 : -0.65
      }
      this.noiseBuffers.set(key, buf)
    }
    return buf
  }

  handleEvent(ev: M4aMidiEvent, when: number): void {
    const ch = this.getChannel(ev.ch)
    const safeWhen = Math.max(this.ctx.currentTime, when)

    switch (ev.type) {
      case 'program':
        ch.program = ev.program
        break
      case 'cc':
        if (ev.cc === 7) ch.volume = ev.value
        else if (ev.cc === 11) ch.expression = ev.value
        else if (ev.cc === 10) ch.pan = Math.max(-1, Math.min(1, (ev.value - 64) / 64))
        else if (ev.cc === 20) ch.bendRange = Math.max(1, ev.value)
        else if (ev.cc === 101) ch.rpnMsb = ev.value
        else if (ev.cc === 100) ch.rpnLsb = ev.value
        else if (ev.cc === 6 && ch.rpnMsb === 0 && ch.rpnLsb === 0) {
          ch.bendRange = Math.max(1, ev.value)
        } else if (ev.cc === 123) {
          this.releaseChannelNotes(ev.ch, safeWhen)
        }
        break
      case 'pitchBend': {
        ch.pitchBend = ev.value
        const bendSemi = (ch.pitchBend / 8192) * ch.bendRange
        for (const v of this.activeVoices) {
          if (v.stopped || v.ch !== ev.ch || v.fixedPitch || v.isDrum) continue
          if (v.kind === 'directsound' && 'playbackRate' in v.source) {
            const rate = v.rawRateScale * computePlaybackRate(v.note, v.baseKey, bendSemi, false)
            v.source.playbackRate.setValueAtTime(Math.max(0.02, Math.min(16, rate)), safeWhen)
          } else if (v.kind === 'square' && 'frequency' in v.source) {
            v.source.frequency.setValueAtTime(midiNoteToFreq(v.note + bendSemi), safeWhen)
          }
        }
        break
      }
      case 'noteOn':
        this.triggerNoteOn(ev.ch, ch, ev.note, ev.vel, safeWhen)
        break
      case 'noteOff':
        this.triggerNoteOff(ev.ch, ev.note, safeWhen)
        break
    }
  }

  private triggerNoteOn(
    chIndex: number,
    ch: ChannelState,
    note: number,
    vel: number,
    when: number,
  ): void {
    const voice = resolveVoiceForNote(
      this.manifest.voicegroups,
      this.manifest.keysplits,
      this.voicegroup,
      ch.program,
      note,
      this.manifest.voicegroupOffsets,
    )
    if (!voice) return

    // Softly cap active voices to keep Web Audio crisp
    if (this.activeVoices.length > 48) {
      const oldest = this.activeVoices.shift()
      if (oldest && !oldest.stopped) {
        this.forceStopVoice(oldest, when)
      }
    }

    const isPsg = voice.type !== 'directsound'
    const env = gbaEnvelopeToSeconds(
      voice.attack,
      voice.decay,
      voice.sustain,
      voice.release,
      isPsg,
    )

    const chGain = (ch.volume / 127) * (ch.expression / 127)
    const velGain = Math.pow(vel / 127, 1.15)
    const psgTrim = isPsg ? 0.32 : 1.0
    const peakGain = Math.max(0.0005, chGain * velGain * this.masterScale * psgTrim)
    const sustainGain = Math.max(0.0001, peakGain * env.sustainLevel)

    const gainNode = this.ctx.createGain()
    // Silence immediately at t=0 so GainNode never starts at default 1.0 during lookahead
    gainNode.gain.setValueAtTime(0, 0)
    gainNode.gain.setValueAtTime(0.0001, when)
    gainNode.gain.linearRampToValueAtTime(peakGain, when + env.attackSec)
    if (env.sustainLevel < 0.995) {
      gainNode.gain.exponentialRampToValueAtTime(sustainGain, when + env.attackSec + env.decaySec)
    }

    const panVal =
      voice.pan > 0 ? Math.max(-1, Math.min(1, ((voice.pan & 0x7f) - 64) / 64)) : ch.pan

    let outNode: AudioNode = gainNode
    if (typeof this.ctx.createStereoPanner === 'function' && Math.abs(panVal) > 0.02) {
      const panner = this.ctx.createStereoPanner()
      panner.pan.setValueAtTime(panVal, when)
      gainNode.connect(panner)
      outNode = panner
    }
    outNode.connect(this.destination)

    const bendSemi = (ch.pitchBend / 8192) * ch.bendRange
    const effectiveNote = voice.isDrum ? voice.baseKey : note

    let source: AudioBufferSourceNode | OscillatorNode | null = null
    let baseKey = voice.baseKey
    let fixedPitch = false
    let rawRateScale = 1

    if (voice.type === 'directsound') {
      const decoded = this.sampleBuffers.get(voice.sampleId)
      const meta = this.manifest.samples[voice.sampleId]
      if (!decoded || !meta) {
        outNode.disconnect()
        return
      }
      const { buffer, rawSampleRate } = decoded
      baseKey = meta.baseKey || voice.baseKey || 60
      fixedPitch = Boolean(voice.fixedPitch)
      rawRateScale = rawSampleRate / buffer.sampleRate

      const src = this.ctx.createBufferSource()
      src.buffer = buffer
      if (meta.looped && buffer.sampleRate > 0) {
        src.loop = true
        src.loopStart = meta.loopStartSample / buffer.sampleRate
        src.loopEnd = Math.min(buffer.duration, meta.loopEndSample / buffer.sampleRate)
      }
      const rate =
        rawRateScale * computePlaybackRate(effectiveNote, baseKey, voice.isDrum ? 0 : bendSemi, fixedPitch)
      src.playbackRate.setValueAtTime(Math.max(0.02, Math.min(16, rate)), when)
      src.connect(gainNode)
      src.start(when)
      source = src
    } else if (voice.type === 'square') {
      const osc = this.ctx.createOscillator()
      osc.setPeriodicWave(this.getSquareWave(voice.dutyCycle))
      const freq = midiNoteToFreq(effectiveNote + (voice.isDrum ? 0 : bendSemi))
      osc.frequency.setValueAtTime(Math.max(25, Math.min(14000, freq)), when)
      if (voice.sweep > 0) {
        const shift = voice.sweep & 0x07
        const negate = (voice.sweep & 0x08) !== 0
        const timeStep = (voice.sweep >> 4) & 0x07
        if (shift > 0 && timeStep > 0) {
          const factor = negate ? 0.5 : 1.8
          osc.frequency.exponentialRampToValueAtTime(
            Math.max(25, Math.min(14000, freq * factor)),
            when + Math.min(0.25, timeStep * 0.03),
          )
        }
      }
      osc.connect(gainNode)
      osc.start(when)
      source = osc
    } else if (voice.type === 'wave') {
      const buf = this.getWaveBuffer(voice.waveId)
      if (!buf) {
        outNode.disconnect()
        return
      }
      const src = this.ctx.createBufferSource()
      src.buffer = buf
      src.loop = true
      const freq = midiNoteToFreq(effectiveNote + (voice.isDrum ? 0 : bendSemi))
      const rate = (freq * buf.length) / buf.sampleRate
      src.playbackRate.setValueAtTime(Math.max(0.05, Math.min(32, rate)), when)
      src.connect(gainNode)
      src.start(when)
      source = src
    } else if (voice.type === 'noise') {
      const buf = this.getNoiseBuffer(voice.period)
      const src = this.ctx.createBufferSource()
      src.buffer = buf
      src.loop = true
      const rate = Math.max(0.08, Math.min(8, Math.pow(2, (effectiveNote - 60) / 14)))
      src.playbackRate.setValueAtTime(rate, when)
      src.connect(gainNode)
      src.start(when)
      source = src
    }

    if (!source) return

    const handle: ActiveVoiceHandle = {
      ch: chIndex,
      note,
      baseKey,
      rawRateScale,
      fixedPitch,
      isDrum: Boolean(voice.isDrum),
      kind: voice.type,
      source,
      gain: gainNode,
      noteOnTime: when,
      attackSec: env.attackSec,
      decaySec: env.decaySec,
      releaseSec: env.releaseSec,
      peakGain,
      sustainLevel: env.sustainLevel,
      stopped: false,
    }

    source.onended = () => {
      handle.stopped = true
      try {
        outNode.disconnect()
      } catch {
        // ignore
      }
      const idx = this.activeVoices.indexOf(handle)
      if (idx !== -1) this.activeVoices.splice(idx, 1)
    }

    this.activeVoices.push(handle)
  }

  private triggerNoteOff(chIndex: number, note: number, when: number): void {
    for (const v of this.activeVoices) {
      if (v.stopped || v.ch !== chIndex || v.note !== note) continue
      this.releaseVoice(v, when)
      break
    }
  }

  private releaseChannelNotes(chIndex: number, when: number): void {
    for (const v of this.activeVoices) {
      if (!v.stopped && v.ch === chIndex) {
        this.releaseVoice(v, when)
      }
    }
  }

  private releaseVoice(v: ActiveVoiceHandle, when: number): void {
    if (v.stopped) return
    v.stopped = true
    try {
      const tOff = Math.max(v.noteOnTime + 0.004, when)
      const rel = Math.max(0.015, v.releaseSec)
      const levelAtOff = computeEnvelopeGainAt(
        tOff - v.noteOnTime,
        v.peakGain,
        v.attackSec,
        v.decaySec,
        v.sustainLevel,
      )
      v.gain.gain.cancelScheduledValues(tOff)
      v.gain.gain.linearRampToValueAtTime(Math.max(0.0001, levelAtOff), tOff)
      v.gain.gain.exponentialRampToValueAtTime(0.0001, tOff + rel)
      v.source.stop(tOff + rel + 0.02)
    } catch {
      // ignore already stopped
    }
  }

  private forceStopVoice(v: ActiveVoiceHandle, when: number): void {
    if (v.stopped) return
    v.stopped = true
    try {
      const tStop = Math.max(v.noteOnTime + 0.004, when)
      const levelAtStop = computeEnvelopeGainAt(
        tStop - v.noteOnTime,
        v.peakGain,
        v.attackSec,
        v.decaySec,
        v.sustainLevel,
      )
      v.gain.gain.cancelScheduledValues(tStop)
      v.gain.gain.linearRampToValueAtTime(Math.max(0.0001, levelAtStop), tStop)
      v.gain.gain.exponentialRampToValueAtTime(0.0001, tStop + 0.03)
      v.source.stop(tStop + 0.04)
    } catch {
      // ignore
    }
  }

  stopAll(fadeSec = 0.04): void {
    const now = this.ctx.currentTime
    const voices = [...this.activeVoices]
    this.activeVoices = []
    for (const v of voices) {
      if (v.stopped) continue
      v.stopped = true
      try {
        const elapsed = Math.max(0, now - v.noteOnTime)
        const levelNow = computeEnvelopeGainAt(
          elapsed,
          v.peakGain,
          v.attackSec,
          v.decaySec,
          v.sustainLevel,
        )
        const fade = Math.max(0.015, fadeSec)
        v.gain.gain.cancelScheduledValues(now)
        v.gain.gain.setValueAtTime(Math.max(0.0001, levelNow), now)
        v.gain.gain.exponentialRampToValueAtTime(0.0001, now + fade)
        v.source.stop(now + fade + 0.015)
      } catch {
        // ignore
      }
    }
  }
}
