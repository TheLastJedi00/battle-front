import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useVisualControls } from '../debug/visualControls'
import type { MapData } from '../logic/types'

type LightsProps = {
  map: MapData
}

export function Lights({ map }: LightsProps) {
  const { sunIntensity, ambient, sunPosition } = useVisualControls()
  const centerX = map.width / 2
  const centerZ = map.height / 2

  const target = useMemo(() => {
    const obj = new THREE.Object3D()
    obj.position.set(centerX, 0, centerZ)
    return obj
  }, [centerX, centerZ])

  useEffect(() => {
    target.position.set(centerX, 0, centerZ)
    target.updateMatrixWorld()
  }, [target, centerX, centerZ])

  const [sx, sy, sz] = sunPosition

  return (
    <>
      <ambientLight intensity={ambient} />
      <hemisphereLight args={['#9fb4ff', '#3a2f25', 0.4]} />
      <primitive object={target} />
      <directionalLight
        castShadow
        intensity={sunIntensity}
        position={[centerX + sx, sy, centerZ + sz]}
        target={target}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0005}
        shadow-camera-left={-25}
        shadow-camera-right={25}
        shadow-camera-top={25}
        shadow-camera-bottom={-25}
        shadow-camera-near={1}
        shadow-camera-far={80}
      />
    </>
  )
}
