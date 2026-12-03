import { PerspectiveCamera } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { playerVisual } from '../player/playerVisual'
import { sampleCameraShake } from './cameraFx'
import { nextCameraZoom } from './cameraZoom'
import { CAMERA_DAMPING, CAMERA_FOV, CAMERA_OFFSET } from './constants'

type CameraRigProps = {
  mapId?: string
  isInterior?: boolean
}

export function CameraRig({ mapId, isInterior = false }: CameraRigProps) {
  const camRef = useRef<THREE.PerspectiveCamera | null>(null)
  const initializedRef = useRef(false)
  const zoomRef = useRef(1)
  const domElement = useThree((s) => s.gl.domElement)

  // Snap camera immediately on map transitions so it never flies across coordinates
  useEffect(() => {
    initializedRef.current = false
  }, [mapId])

  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      zoomRef.current = nextCameraZoom(zoomRef.current, e.deltaY)
    }
    domElement.addEventListener('wheel', onWheel, { passive: false })
    return () => domElement.removeEventListener('wheel', onWheel)
  }, [domElement])

  useFrame((state, delta) => {
    const cam = camRef.current
    if (!cam) return

    const baseScale = isInterior ? 0.82 : 1.0
    const zoom = zoomRef.current * baseScale
    const [shakeX, shakeY] = sampleCameraShake(performance.now(), state.clock.elapsedTime)

    const targetX = playerVisual.x + CAMERA_OFFSET[0] * zoom + shakeX
    const targetY = playerVisual.y + CAMERA_OFFSET[1] * zoom + shakeY
    const targetZ = playerVisual.z + CAMERA_OFFSET[2] * zoom

    if (!initializedRef.current) {
      cam.position.set(targetX, targetY, targetZ)
      initializedRef.current = true
    } else {
      cam.position.x = THREE.MathUtils.damp(cam.position.x, targetX, CAMERA_DAMPING, delta)
      cam.position.y = THREE.MathUtils.damp(cam.position.y, targetY, CAMERA_DAMPING, delta)
      cam.position.z = THREE.MathUtils.damp(cam.position.z, targetZ, CAMERA_DAMPING, delta)
    }

    cam.lookAt(playerVisual.x + shakeX * 0.5, playerVisual.y + shakeY * 0.5, playerVisual.z)
  })

  return <PerspectiveCamera ref={camRef} makeDefault fov={CAMERA_FOV} near={0.1} far={200} />
}
