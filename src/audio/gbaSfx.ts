import type { GbaSfxId } from '../logic/npcScripts'
import { useAudioStore } from '../state/audioStore'
import { audioEngine } from './audioEngine'

export function setGbaSfxEnabled(next: boolean): void {
  useAudioStore.getState().setMuted(!next)
}

export function isGbaSfxEnabled(): boolean {
  return !useAudioStore.getState().muted
}

export function playGbaSfx(id: GbaSfxId): void {
  audioEngine.playSfx(id)
}
