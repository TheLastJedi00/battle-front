/** Fator aplicado a `CAMERA_OFFSET`: 1 = enquadramento padrão; > 1 afasta a câmera. */
export const CAMERA_ZOOM_MIN = 0.7
export const CAMERA_ZOOM_MAX = 2.0
/** Sensibilidade por unidade de `WheelEvent.deltaY` (≈ 12% por "clique" de 100). */
const ZOOM_PER_DELTA = 0.0012

export function nextCameraZoom(current: number, deltaY: number): number {
  const next = current * Math.exp(deltaY * ZOOM_PER_DELTA)
  return Math.min(CAMERA_ZOOM_MAX, Math.max(CAMERA_ZOOM_MIN, next))
}
