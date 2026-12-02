import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { playerVisual } from '../player/playerVisual'
import { CAMERA_DAMPING, CAMERA_FOV, CAMERA_OFFSET } from './constants'

export function CameraRig() {
  const camRef = useRef<THREE.PerspectiveCamera | null>(null)
  const initializedRef = useRef(false)

  useFrame((_, delta) => {
    const cam = camRef.current
    if (!cam) return

    const targetX = playerVisual.x + CAMERA_OFFSET[0]
    const targetY = playerVisual.y + CAMERA_OFFSET[1]
    const targetZ = playerVisual.z + CAMERA_OFFSET[2]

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
