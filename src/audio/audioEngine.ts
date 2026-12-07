import { decodePcmWav } from '../logic/pokeemerald/m4aParser'
import { M4aSequencer } from './m4aSequencer'
import { M4aSynthVoicePool, type DecodedSampleBuffer } from './m4aSynth'
import type { AudioManifest, M4aVoiceDef, MusicTrackId, ParsedM4aSong } from './types'

const MANIFEST_URL = '/audio/pokeemerald/audio-manifest.json'

export type AudioEngineDebugState = {
  manifestLoaded: boolean
  contextState: string
  activeTrackId: MusicTrackId | null
  musicRunning: boolean
  cachedSamples: number
  lastSfxId: string | null
  sfxHistory: string[]
}

class GbaAudioEngine {
  private manifest: AudioManifest | null = null
  private manifestPromise: Promise<AudioManifest | null> | null = null

  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private musicGain: GainNode | null = null
  private sfxGain: GainNode | null = null

  private sampleBuffers = new Map<string, DecodedSampleBuffer>()
  private cryBuffers = new Map<string, DecodedSampleBuffer>()
  private pendingDecodes = new Map<string, Promise<DecodedSampleBuffer | null>>()

  private currentMusicSeq: M4aSequencer | null = null
  private currentTrackId: MusicTrackId | null = null
  private desiredTrackId: MusicTrackId = 'mus_b_frontier'
  private activeSfxSeqs = new Set<M4aSequencer>()

  private muted = false
  private musicVolume = 0.55
  private sfxVolume = 0.75
  private unlocked = false
  private playRequestSeq = 0
  private duckTimer: ReturnType<typeof setTimeout> | null = null

  private lastSfxId: string | null = null
  private sfxHistory: string[] = []

  async loadManifest(): Promise<AudioManifest | null> {
    if (this.manifest) return this.manifest
    if (this.manifestPromise) return this.manifestPromise
    if (typeof fetch !== 'function') return null

    this.manifestPromise = fetch(MANIFEST_URL)
      .then(async (res) => {
        if (!res.ok) return null
        const json = (await res.json()) as AudioManifest
        this.manifest = json
        return json
      })
      .catch(() => null)

    const loaded = await this.manifestPromise
    if (loaded && this.unlocked && !this.muted && !this.currentMusicSeq) {
      void this.playMusic(this.desiredTrackId, 0.25)
    }
    return loaded
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    try {
      if (!this.ctx) {
        const Ctor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!Ctor) return null
        const ctx = new Ctor()
        const master = ctx.createGain()
        const music = ctx.createGain()
        const sfx = ctx.createGain()

        master.gain.setValueAtTime(this.muted ? 0 : 1, ctx.currentTime)
        music.gain.setValueAtTime(this.musicVolume, ctx.currentTime)
        sfx.gain.setValueAtTime(this.sfxVolume, ctx.currentTime)

        if (typeof ctx.createDynamicsCompressor === 'function') {
          const comp = ctx.createDynamicsCompressor()
          comp.threshold.setValueAtTime(-12, ctx.currentTime)
          comp.knee.setValueAtTime(12, ctx.currentTime)
          comp.ratio.setValueAtTime(4, ctx.currentTime)
          music.connect(comp)
          sfx.connect(comp)
          comp.connect(master)
        } else {
          music.connect(master)
          sfx.connect(master)
        }
        master.connect(ctx.destination)

        this.ctx = ctx
        this.masterGain = master
        this.musicGain = music
        this.sfxGain = sfx
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {})
      }
      return this.ctx
    } catch {
      return null
    }
  }

  unlock(): boolean {
    this.unlocked = true
    const ctx = this.ensureContext()
    if (ctx && this.manifest && !this.muted && !this.currentMusicSeq) {
      void this.playMusic(this.desiredTrackId, 0.25)
    }
    return Boolean(ctx)
  }

  isUnlocked(): boolean {
    return this.unlocked
  }

  private async decodeAudioUrl(url: string): Promise<DecodedSampleBuffer | null> {
    const ctx = this.ensureContext()
    if (!ctx || typeof fetch !== 'function') return null

    const existing = this.pendingDecodes.get(url)
    if (existing) return existing

    const promise = fetch(url)
      .then(async (res) => {
        if (!res.ok) return null
        const arr = await res.arrayBuffer()
        // Decode 8-bit/16-bit PCM WAV directly so low GBA sample rates (1672–6689 Hz) never fail
        const pcm = decodePcmWav(new Uint8Array(arr))
        if (pcm && pcm.samples.length > 0) {
          let safeRate = Math.max(1000, pcm.sampleRate)
          while (safeRate < 16000) {
            safeRate *= 2
          }
          safeRate = Math.min(96000, safeRate)
          const buffer = ctx.createBuffer(1, pcm.samples.length, safeRate)
          buffer.copyToChannel(pcm.samples as Float32Array<ArrayBuffer>, 0)
          return { buffer, rawSampleRate: pcm.sampleRate }
        }
        const fallback = await ctx.decodeAudioData(arr)
        return { buffer: fallback, rawSampleRate: fallback.sampleRate }
      })
      .catch(() => null)
      .finally(() => {
        this.pendingDecodes.delete(url)
      })

    this.pendingDecodes.set(url, promise)
    return promise
  }

  private collectSampleIdsForSong(song: ParsedM4aSong, manifest: AudioManifest): Set<string> {
    const sampleIds = new Set<string>()
    const visitedGroups = new Set<string>()

    const walkVoice = (voice: M4aVoiceDef) => {
      if (voice.type === 'directsound' && voice.sampleId) {
        sampleIds.add(voice.sampleId)
      } else if (voice.type === 'keysplit' || voice.type === 'drumset') {
        walkGroup(voice.subGroup, null)
      }
    }

    const walkGroup = (vgName: string, programFilter: Set<number> | null) => {
      const key = `${vgName}:${programFilter ? 'filtered' : 'all'}`
      if (visitedGroups.has(key)) return
      visitedGroups.add(key)
      const list = manifest.voicegroups[vgName]
      if (!list) return
      if (programFilter) {
        for (const prog of programFilter) {
          const v = list[prog]
          if (v) walkVoice(v)
        }
      } else {
        for (const v of list) walkVoice(v)
      }
    }

    const usedPrograms = new Set<number>([0])
    for (const ev of song.events) {
      if (ev.type === 'program') usedPrograms.add(ev.program)
    }
    walkGroup(song.voicegroup, usedPrograms)
    return sampleIds
  }

  private async ensureSamplesForSong(song: ParsedM4aSong, manifest: AudioManifest): Promise<void> {
    const ids = this.collectSampleIdsForSong(song, manifest)
    const tasks: Promise<void>[] = []
    for (const id of ids) {
      if (this.sampleBuffers.has(id)) continue
      const meta = manifest.samples[id]
      if (!meta) continue
      tasks.push(
        this.decodeAudioUrl(meta.url).then((buf) => {
          if (buf) this.sampleBuffers.set(id, buf)
        }),
      )
    }
    if (tasks.length > 0) {
      await Promise.all(tasks)
    }
  }

  async playMusic(trackId: MusicTrackId, fadeSec = 0.25): Promise<void> {
    this.desiredTrackId = trackId
    const reqId = ++this.playRequestSeq

    if (!this.unlocked) return

    const manifest = this.manifest ?? (await this.loadManifest())
    if (!manifest || reqId !== this.playRequestSeq) return

    const song = manifest.music[trackId]
    if (!song) return

    const ctx = this.ensureContext()
    if (!ctx || !this.musicGain) return

    await this.ensureSamplesForSong(song, manifest)
    if (reqId !== this.playRequestSeq) return

    // Stop previous track smoothly
    if (this.currentMusicSeq) {
      this.currentMusicSeq.stop(Math.min(0.28, fadeSec))
      this.currentMusicSeq = null
    }

    if (this.muted) {
      this.currentTrackId = trackId
      return
    }

    const sink = new M4aSynthVoicePool(
      ctx,
      this.musicGain,
      manifest,
      song.voicegroup,
      song.masterVolume,
      this.sampleBuffers,
    )
    const seq = new M4aSequencer(song, sink, () => ctx.currentTime, {
      loop: true,
      lookaheadSec: 0.14,
      intervalMs: 35,
    })

    const now = ctx.currentTime
    if (fadeSec > 0.02) {
      this.musicGain.gain.cancelScheduledValues(now)
      this.musicGain.gain.setValueAtTime(0.001, now)
      this.musicGain.gain.linearRampToValueAtTime(this.musicVolume, now + fadeSec)
    } else {
      this.musicGain.gain.setValueAtTime(this.musicVolume, now)
    }

    this.currentMusicSeq = seq
    this.currentTrackId = trackId
    seq.start(now + 0.02)
  }

  stopMusic(fadeSec = 0.2): void {
    this.playRequestSeq++
    if (this.currentMusicSeq) {
      this.currentMusicSeq.stop(fadeSec)
      this.currentMusicSeq = null
    }
  }

  duckMusic(durationMs = 850): void {
    if (!this.ctx || !this.musicGain || this.muted) return
    const now = this.ctx.currentTime
    const ducked = Math.max(0.01, this.musicVolume * 0.32)
    try {
      this.musicGain.gain.cancelScheduledValues(now)
      this.musicGain.gain.setValueAtTime(Math.max(0.001, this.musicGain.gain.value), now)
      this.musicGain.gain.linearRampToValueAtTime(ducked, now + 0.07)
    } catch {
      // ignore
    }

    if (this.duckTimer !== null) clearTimeout(this.duckTimer)
    this.duckTimer = setTimeout(() => {
      this.duckTimer = null
      if (!this.ctx || !this.musicGain || this.muted) return
      const restoreNow = this.ctx.currentTime
      try {
        this.musicGain.gain.cancelScheduledValues(restoreNow)
        this.musicGain.gain.setValueAtTime(Math.max(0.001, this.musicGain.gain.value), restoreNow)
        this.musicGain.gain.linearRampToValueAtTime(this.musicVolume, restoreNow + 0.32)
      } catch {
        // ignore
      }
    }, durationMs)
  }

  playSfx(sfxId: string): void {
    this.lastSfxId = sfxId
    this.sfxHistory.push(sfxId)
    if (this.sfxHistory.length > 30) {
      this.sfxHistory.shift()
    }

    if (this.muted || !this.unlocked) return
    const manifest = this.manifest
    const ctx = this.ensureContext()
    if (!manifest || !ctx || !this.sfxGain) return

    // Direct PCM Pokémon cries (zigzagoon.wav, sudowoodo.wav)
    const cryMeta = manifest.cries[sfxId]
    if (cryMeta) {
      this.duckMusic(900)
      void this.playCryBuffer(sfxId, cryMeta.url)
      return
    }

    // M4A MIDI SFX (se_select, se_wall_hit, se_ledge, se_sudowoodo_shake, etc.)
    const song = manifest.sfx[sfxId]
    if (!song) return

    void this.ensureSamplesForSong(song, manifest).then(() => {
      if (this.muted || !this.ctx || !this.sfxGain) return
      const sink = new M4aSynthVoicePool(
        this.ctx,
        this.sfxGain,
        manifest,
        song.voicegroup,
        song.masterVolume,
        this.sampleBuffers,
      )
      const seq = new M4aSequencer(song, sink, () => this.ctx!.currentTime, {
        loop: false,
        lookaheadSec: 0.1,
        intervalMs: 25,
        onEnded: () => {
          this.activeSfxSeqs.delete(seq)
        },
      })
      this.activeSfxSeqs.add(seq)
      seq.start(this.ctx.currentTime + 0.005)
    })
  }

  private async playCryBuffer(cryId: string, url: string): Promise<void> {
    let entry = this.cryBuffers.get(cryId)
    if (!entry) {
      const decoded = await this.decodeAudioUrl(url)
      if (!decoded) return
      this.cryBuffers.set(cryId, decoded)
      entry = decoded
    }
    if (this.muted || !this.ctx || !this.sfxGain) return
    try {
      const src = this.ctx.createBufferSource()
      const gain = this.ctx.createGain()
      src.buffer = entry.buffer
      src.playbackRate.setValueAtTime(
        Math.max(0.05, entry.rawSampleRate / entry.buffer.sampleRate),
        this.ctx.currentTime,
      )
      gain.gain.setValueAtTime(0.85, this.ctx.currentTime)
      src.connect(gain)
      gain.connect(this.sfxGain)
      src.start(this.ctx.currentTime)
    } catch {
      // ignore
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime
      this.masterGain.gain.cancelScheduledValues(now)
      this.masterGain.gain.setValueAtTime(muted ? 0 : 1, now)
    }
    if (muted) {
      this.stopMusic(0.08)
    } else if (this.unlocked) {
      void this.playMusic(this.desiredTrackId, 0.2)
    }
  }

  setMusicVolume(volume: number): void {
    this.musicVolume = Math.max(0, Math.min(1, volume))
    if (this.ctx && this.musicGain && !this.muted) {
      this.musicGain.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime)
    }
  }

  setSfxVolume(volume: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, volume))
    if (this.ctx && this.sfxGain) {
      this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime)
    }
  }

  getDebugState(): AudioEngineDebugState {
    return {
      manifestLoaded: Boolean(this.manifest),
      contextState: this.ctx?.state ?? 'uninitialized',
      activeTrackId: this.currentTrackId,
      musicRunning: Boolean(this.currentMusicSeq?.isRunning()),
      cachedSamples: this.sampleBuffers.size,
      lastSfxId: this.lastSfxId,
      sfxHistory: [...this.sfxHistory],
    }
  }
}

export const audioEngine = new GbaAudioEngine()
