import { describe, expect, it } from 'vitest'
import { CAMERA_ZOOM_MAX, CAMERA_ZOOM_MIN, nextCameraZoom } from './cameraZoom'

describe('nextCameraZoom', () => {
  it('roda para baixo (deltaY > 0) afasta a câmera; para cima aproxima', () => {
    expect(nextCameraZoom(1, 100)).toBeGreaterThan(1)
    expect(nextCameraZoom(1, -100)).toBeLessThan(1)
  })

  it('respeita os limites', () => {
    expect(nextCameraZoom(CAMERA_ZOOM_MAX, 10_000)).toBe(CAMERA_ZOOM_MAX)
    expect(nextCameraZoom(CAMERA_ZOOM_MIN, -10_000)).toBe(CAMERA_ZOOM_MIN)
  })

  it('é multiplicativo e simétrico (afastar e aproximar o mesmo delta volta ao início)', () => {
    expect(nextCameraZoom(nextCameraZoom(1, 120), -120)).toBeCloseTo(1)
  })
})
