export const CAMERA_FOV = 30
export const CAMERA_OFFSET: [number, number, number] = [0, 14, 12]
export const CAMERA_DAMPING = 6
export const STEP_DURATION_MS = 180
export const FOG_COLOR = '#1d2433'
export const FOG_DENSITY = 0.03

export const LIGHT_DEFAULTS = {
  sunIntensity: 1.8,
  ambient: 0.35,
  sunPosition: [-12, 20, 10] as [number, number, number],
}

export const BLOOM_DEFAULTS = {
  threshold: 1.0,
  intensity: 0.9,
}

export const DOF_DEFAULTS = {
  focalLength: 0.035,
  bokehScale: 2.0,
}

export const DUST_DEFAULTS = {
  count: 160,
  speed: 0.35,
}
