export const CAMERA_FOV = 30
export const CAMERA_OFFSET: [number, number, number] = [0, 15, 13]
export const CAMERA_DAMPING = 6
export const STEP_DURATION_MS = 170
export const FOG_COLOR = '#233447'
export const FOG_DENSITY = 0.016

export const LIGHT_DEFAULTS = {
  sunIntensity: 2.0,
  ambient: 0.55,
  sunPosition: [-12, 22, 10] as [number, number, number],
}

export const BLOOM_DEFAULTS = {
  threshold: 1.05,
  intensity: 0.85,
}

export const DOF_DEFAULTS = {
  focalLength: 0.03,
  bokehScale: 1.6,
}

export const DUST_DEFAULTS = {
  count: 200,
  speed: 0.35,
}

export const RELIEF_DEFAULTS = {
  terrainRelief: 1.0,
  buildingRelief: 0.0,
  normalStrength: 1.4,
  textureMode: 'blended' as 'blended' | 'recreated' | 'original',
  grassTufts: true,
  buildings3D: true,
  buildingScaleY: 1.0,
  props3D: true,
  windStrength: 1.0,
}

export const NPC_AUDIO_DEFAULTS = {
  npcMovement: true,
  soundEnabled: true,
  musicVolume: 0.55,
  sfxVolume: 0.75,
  musicTrack: 'mus_b_frontier' as const,
}
