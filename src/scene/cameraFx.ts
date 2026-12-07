type CameraShakeState = {
  intensity: number
  endAtMs: number
}

const shakeState: CameraShakeState = {
  intensity: 0,
  endAtMs: 0,
}

export function triggerCameraShake(intensity: number, durationMs: number): void {
  shakeState.intensity = Math.max(0, intensity)
  shakeState.endAtMs = performance.now() + Math.max(0, durationMs)
}

export function sampleCameraShake(nowMs: number, elapsedSec: number): [number, number] {
  if (nowMs >= shakeState.endAtMs || shakeState.intensity <= 0) {
    return [0, 0]
  }
  const amp = shakeState.intensity
  return [
    Math.sin(elapsedSec * 46) * amp * 0.4,
    Math.cos(elapsedSec * 62) * amp,
  ]
}
