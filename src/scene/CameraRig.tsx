import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { playerVisual } from '../player/playerVisual'
import { nextCameraZoom } from './cameraZoom'
import { CAMERA_DAMPING, CAMERA_FOV, CAMERA_OFFSET } from './constants'

export function CameraRig() {
  const camRef = useRef<THREE.PerspectiveCamera | null>(null)
  const initializedRef = useRef(false)
  // Mouse-wheel zoom scales the fixed 3/4 offset (same angle, closer/farther), clamped.
  const zoomRef = useRef(1)
  const domElement = useThree((s) => s.gl.domElement)

  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      zoomRef.current = nextCameraZoom(zoomRef.current, e.deltaY)
    }
    domElement.addEventListener('wheel', onWheel, { passive: false })
    return () => domElement.removeEventListener('wheel', onWheel)
  }, [domElement])

  useFrame((_, delta) => {
    const cam = camRef.current
    if (!cam) return

    const zoom = zoomRef.current
    const targetX = playerVisual.x + CAMERA_OFFSET[0] * zoom
    const targetY = playerVisual.y + CAMERA_OFFSET[1] * zoom
    const targetZ = playerVisual.z + CAMERA_OFFSET[2] * zoom

    if (!initializedRef.current) {
      cam.position.set(targetX, targetY, targetZ)
      initializedRef.current = true
    } else {
      cam.position.x = THREE.MathUtils.damp(cam.position.x, targetX, CAMERA_DAMPING, delta)
      cam.position.y = THREE.MathUtils.damp(cam.position.y, targetY, CAMERA_DAMPING, delta)
      cam.position.z = THREE.MathUtils.damp(cam.position.z, targetZ, CAMERA_DAMPING, delta)
    }

    cam.lookAt(playerVisual)
  })

  return <PerspectiveCamera ref={camRef} makeDefault fov={CAMERA_FOV} near={0.1} far={200} />
}
