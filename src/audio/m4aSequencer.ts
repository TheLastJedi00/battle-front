import type { M4aMidiEvent, ParsedM4aSong } from './types'

export type M4aEventSink = {
  handleEvent: (ev: M4aMidiEvent, when: number) => void
  stopAll: (fadeSec?: number) => void
}

export type M4aSequencerOptions = {
  loop?: boolean
  lookaheadSec?: number
  intervalMs?: number
  onEnded?: () => void
}

export class M4aSequencer {
  private song: ParsedM4aSong
  private sink: M4aEventSink
  private getNow: () => number
  private loop: boolean
  private lookaheadSec: number
  private intervalMs: number
  private onEnded?: () => void

  private running = false
  private timer: ReturnType<typeof setInterval> | null = null
  private originAudioTime = 0
  private eventIndex = 0
  private loopStartIndex = 0

  constructor(
    song: ParsedM4aSong,
    sink: M4aEventSink,
    getNow: () => number,
    options: M4aSequencerOptions = {},
  ) {
    this.song = song
    this.sink = sink
    this.getNow = getNow
    this.loop = options.loop ?? true
    this.lookaheadSec = options.lookaheadSec ?? 0.14
    this.intervalMs = options.intervalMs ?? 35
    this.onEnded = options.onEnded

    // Precompute index of first event at or after loopStartSec
    this.loopStartIndex = 0
    for (let i = 0; i < song.events.length; i++) {
      if (song.events[i].t >= song.loopStartSec - 0.00001) {
        this.loopStartIndex = i
        break
      }
    }
  }

  start(startAudioTime?: number): void {
    if (this.running) return
    this.running = true
    this.originAudioTime = startAudioTime ?? this.getNow()
    this.eventIndex = 0
    this.pump()
    this.timer = setInterval(() => this.pump(), this.intervalMs)
  }

  stop(fadeSec = 0.04): void {
    if (!this.running) return
    this.running = false
    if (this.timer !== null) {
      clearInterval(this.timer)
      this.timer = null
    }
    this.sink.stopAll(fadeSec)
  }

  isRunning(): boolean {
    return this.running
  }

  pump(): void {
    if (!this.running) return

    const now = this.getNow()
    const horizon = now + this.lookaheadSec
    const events = this.song.events
    const loopEnd = this.song.loopEndSec > this.song.loopStartSec ? this.song.loopEndSec : this.song.durationSec
    const loopLen = Math.max(0.05, loopEnd - this.song.loopStartSec)

    let guard = 0
    while (guard < 512) {
      guard++

      if (this.eventIndex >= events.length) {
        if (this.loop && loopEnd > 0) {
          const wrapTime = this.originAudioTime + loopEnd
          if (wrapTime <= horizon) {
            this.originAudioTime = wrapTime - this.song.loopStartSec
            this.eventIndex = this.loopStartIndex
            continue
          }
          break
        } else {
          // One-shot SFX: finish shortly after durationSec
          const endTime = this.originAudioTime + Math.max(this.song.durationSec, 0.05) + 0.18
          if (now >= endTime) {
            this.running = false
            if (this.timer !== null) {
              clearInterval(this.timer)
              this.timer = null
            }
            this.onEnded?.()
          }
          break
        }
      }

      const ev = events[this.eventIndex]
      if (this.loop && ev.t > loopEnd + 0.0001) {
        const wrapTime = this.originAudioTime + loopEnd
        if (wrapTime <= horizon) {
          this.originAudioTime = wrapTime - this.song.loopStartSec
          this.eventIndex = this.loopStartIndex
          continue
        }
        break
      }

      const evAudioTime = this.originAudioTime + ev.t
      if (evAudioTime > horizon) {
        break
      }

      this.sink.handleEvent(ev, evAudioTime)
      this.eventIndex++

      // If this was the last event before loopEnd and loopEnd is already within horizon, let next iteration wrap
      if (this.loop && this.eventIndex >= events.length && this.originAudioTime + loopEnd <= horizon) {
        this.originAudioTime = this.originAudioTime + loopLen
        this.eventIndex = this.loopStartIndex
      }
    }
  }
}
