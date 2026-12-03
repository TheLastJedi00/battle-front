import { create } from 'zustand'
import { audioEngine } from '../audio/audioEngine'
import type { MusicTrackId, MusicTrackMeta } from '../audio/types'

const DEFAULT_TRACKS: MusicTrackMeta[] = [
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

export type AudioStoreState = {
  ready: boolean
  unlocked: boolean
  muted: boolean
  musicVolume: number
  sfxVolume: number
  currentTrack: MusicTrackId
  tracks: MusicTrackMeta[]
  bootstrap: () => Promise<void>
  unlock: () => void
  setTrack: (trackId: MusicTrackId) => void
  setMuted: (muted: boolean) => void
  toggleMuted: () => void
  setMusicVolume: (volume: number) => void
  setSfxVolume: (volume: number) => void
  playSfx: (sfxId: string) => void
}

export const useAudioStore = create<AudioStoreState>((set, get) => ({
  ready: false,
  unlocked: false,
  muted: false,
  musicVolume: 0.55,
  sfxVolume: 0.75,
  currentTrack: 'mus_b_frontier',
  tracks: DEFAULT_TRACKS,

  async bootstrap() {
    const manifest = await audioEngine.loadManifest()
    if (manifest) {
      set({
        ready: true,
        tracks: manifest.tracks.length > 0 ? manifest.tracks : DEFAULT_TRACKS,
      })
    }
  },

  unlock() {
    if (get().unlocked) return
    audioEngine.unlock()
    set({ unlocked: true })
    if (!get().muted) {
      void audioEngine.playMusic(get().currentTrack, 0.25)
    }
  },

  setTrack(trackId) {
    if (get().currentTrack === trackId && audioEngine.getDebugState().musicRunning) return
    set({ currentTrack: trackId })
    if (!get().unlocked) {
      audioEngine.unlock()
      set({ unlocked: true })
    }
    if (!get().muted) {
      void audioEngine.playMusic(trackId, 0.3)
    }
  },

  setMuted(muted) {
    audioEngine.setMuted(muted)
    set({ muted })
  },

  toggleMuted() {
    const next = !get().muted
    if (!next && !get().unlocked) {
      audioEngine.unlock()
      set({ unlocked: true })
    }
    audioEngine.setMuted(next)
    set({ muted: next })
  },

  setMusicVolume(volume) {
    const clamped = Math.max(0, Math.min(1, volume))
    audioEngine.setMusicVolume(clamped)
    set({ musicVolume: clamped })
  },

  setSfxVolume(volume) {
    const clamped = Math.max(0, Math.min(1, volume))
    audioEngine.setSfxVolume(clamped)
    set({ sfxVolume: clamped })
  },

  playSfx(sfxId) {
    audioEngine.playSfx(sfxId)
  },
}))
