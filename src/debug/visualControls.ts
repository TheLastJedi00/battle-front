import { folder, useControls } from 'leva'
import {
  BLOOM_DEFAULTS,
  DOF_DEFAULTS,
  DUST_DEFAULTS,
  FOG_COLOR,
  FOG_DENSITY,
  LIGHT_DEFAULTS,
} from '../scene/constants'

export function useVisualControls() {
  return useControls({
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
  })
}
