import type { GbaSfxId } from '../logic/npcScripts'

let audioCtx: AudioContext | null = null
let enabled = true

function getAudioContext(): AudioContext | null {
  if (!enabled || typeof window === 'undefined') return null
  try {
    if (!audioCtx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return null
      audioCtx = new Ctor()
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {})
    }
    return audioCtx
  } catch {
    return null
  }
}

export function setGbaSfxEnabled(next: boolean): void {
  enabled = next
}

export function isGbaSfxEnabled(): boolean {
  return enabled
}

function playTone(
  ctx: AudioContext,
  type: OscillatorType,
  freqStart: number,
  freqEnd: number,
  startOffset: number,
  duration: number,
  gainPeak: number,
): void {
  const now = ctx.currentTime + startOffset
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freqStart, now)
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration)
  }

  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.01, duration * 0.25))
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + duration + 0.01)
}

export function playGbaSfx(id: GbaSfxId): void {
  const ctx = getAudioContext()
  if (!ctx) return

  try {
    switch (id) {
      case 'blip':
        playTone(ctx, 'square', 880, 1180, 0, 0.055, 0.06)
        break
      case 'select':
        playTone(ctx, 'square', 660, 740, 0, 0.035, 0.05)
        break
      case 'cancel':
        playTone(ctx, 'square', 520, 320, 0, 0.06, 0.055)
        break
      case 'sudowoodo-shake':
        // 4 rhythmic shrub-shake pulses matching right-down-left-down x2
        for (let i = 0; i < 4; i++) {
          playTone(ctx, 'triangle', 190 + (i % 2) * 55, 110, i * 0.19, 0.11, 0.11)
        }
        break
      case 'water':
        for (let i = 0; i < 5; i++) {
          playTone(ctx, 'sine', 780 + i * 90, 420 + i * 40, i * 0.09, 0.08, 0.05)
        }
        break
      case 'zigzagoon-cry':
        playTone(ctx, 'square', 520, 920, 0, 0.09, 0.07)
        playTone(ctx, 'square', 860, 440, 0.095, 0.11, 0.07)
        playTone(ctx, 'square', 640, 1080, 0.21, 0.12, 0.06)
        break
    }
  } catch {
    // Ignore Web Audio errors in headless or restricted contexts
  }
}
