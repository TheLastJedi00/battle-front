import { folder, useControls } from 'leva'
import type { MusicTrackId } from '../audio/types'
import {
  BLOOM_DEFAULTS,
  DOF_DEFAULTS,
  DUST_DEFAULTS,
  FOG_COLOR,
  FOG_DENSITY,
  LIGHT_DEFAULTS,
  NPC_AUDIO_DEFAULTS,
  RELIEF_DEFAULTS,
} from '../scene/constants'
import type { TextureMode } from '../world/terrainTextures'

export function useVisualControls() {
  return useControls({
    'Relevo 3D': folder({
      terrainRelief: { value: RELIEF_DEFAULTS.terrainRelief, min: 0, max: 2, step: 0.05 },
      buildingRelief: { value: RELIEF_DEFAULTS.buildingRelief, min: 0, max: 1.5, step: 0.05 },
      normalStrength: { value: RELIEF_DEFAULTS.normalStrength, min: 0, max: 3, step: 0.1 },
      textureMode: {
        value: RELIEF_DEFAULTS.textureMode as TextureMode,
        options: {
          'Mesclado (GBA + Recriado)': 'blended' as TextureMode,
          'Recriado (Pixel Art 3D)': 'recreated' as TextureMode,
          'Original GBA': 'original' as TextureMode,
        },
      },
      grassTufts: { value: RELIEF_DEFAULTS.grassTufts },
      buildings3D: { value: RELIEF_DEFAULTS.buildings3D },
      buildingScaleY: { value: RELIEF_DEFAULTS.buildingScaleY, min: 0.5, max: 1.5, step: 0.05 },
      props3D: { value: RELIEF_DEFAULTS.props3D },
      windStrength: { value: RELIEF_DEFAULTS.windStrength, min: 0, max: 2, step: 0.1 },
    }),
    Luz: folder({
      sunIntensity: { value: LIGHT_DEFAULTS.sunIntensity, min: 0, max: 5, step: 0.05 },
      ambient: { value: LIGHT_DEFAULTS.ambient, min: 0, max: 2, step: 0.05 },
      sunPosition: { value: LIGHT_DEFAULTS.sunPosition, step: 0.5 },
    }),
    Névoa: folder({
      fogColor: { value: FOG_COLOR },
      fogDensity: { value: FOG_DENSITY, min: 0, max: 0.1, step: 0.002 },
    }),
    Bloom: folder({
      threshold: { value: BLOOM_DEFAULTS.threshold, min: 0, max: 2, step: 0.05 },
      intensity: { value: BLOOM_DEFAULTS.intensity, min: 0, max: 3, step: 0.05 },
    }),
    DoF: folder({
      focalLength: { value: DOF_DEFAULTS.focalLength, min: 0.005, max: 0.2, step: 0.005 },
      bokehScale: { value: DOF_DEFAULTS.bokehScale, min: 0, max: 8, step: 0.1 },
    }),
    Partículas: folder({
      count: { value: DUST_DEFAULTS.count, min: 0, max: 500, step: 10 },
      speed: { value: DUST_DEFAULTS.speed, min: 0, max: 2, step: 0.05 },
    }),
    'NPCs & Áudio': folder({
      npcMovement: { value: NPC_AUDIO_DEFAULTS.npcMovement },
      soundEnabled: { value: NPC_AUDIO_DEFAULTS.soundEnabled },
      musicVolume: { value: NPC_AUDIO_DEFAULTS.musicVolume, min: 0, max: 1, step: 0.05 },
      sfxVolume: { value: NPC_AUDIO_DEFAULTS.sfxVolume, min: 0, max: 1, step: 0.05 },
      musicTrack: {
        value: NPC_AUDIO_DEFAULTS.musicTrack as MusicTrackId,
        options: {
          'Battle Frontier': 'mus_b_frontier' as MusicTrackId,
          'Battle Tower': 'mus_b_tower' as MusicTrackId,
          'Battle Dome': 'mus_b_dome' as MusicTrackId,
          'Battle Dome Lobby': 'mus_b_dome_lobby' as MusicTrackId,
          'Battle Palace': 'mus_b_palace' as MusicTrackId,
          'Battle Arena': 'mus_b_arena' as MusicTrackId,
          'Battle Factory': 'mus_b_factory' as MusicTrackId,
          'Battle Pike': 'mus_b_pike' as MusicTrackId,
          'Battle Pyramid': 'mus_b_pyramid' as MusicTrackId,
          'Battle Pyramid Top': 'mus_b_pyramid_top' as MusicTrackId,
          'Battle Frontier Lounge': 'mus_b_tower_rs' as MusicTrackId,
          'Ranking Hall': 'mus_lilycove_museum' as MusicTrackId,
          'Artisan Cave': 'mus_petalburg_woods' as MusicTrackId,
          'Pokémon Center': 'mus_poke_center' as MusicTrackId,
          'Poké Mart': 'mus_poke_mart' as MusicTrackId,
        },
      },
    }),
  })
}
