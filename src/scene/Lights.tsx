import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useVisualControls } from '../debug/visualControls'
import type { MapData } from '../logic/types'
import { playerVisual } from '../player/playerVisual'

const SHADOW_FRUSTUM = 25
const SHADOW_MAP_SIZE = 2048
const TEXEL_SIZE = (SHADOW_FRUSTUM * 2) / SHADOW_MAP_SIZE

type LightsProps = {
  map: MapData
}

export function Lights({ map }: LightsProps) {
  const { sunIntensity, ambient, sunPosition } = useVisualControls()
  const lightRef = useRef<THREE.DirectionalLight | null>(null)
  const targetRef = useRef<THREE.Object3D | null>(null)
  const sunPosRef = useRef<[number, number, number]>(sunPosition)

  const target = useMemo(() => {
    const obj = new THREE.Object3D()
    obj.position.set(map.spawn.x + 0.5, 0, map.spawn.y + 0.5)
    return obj
  }, [map.spawn.x, map.spawn.y])

  useEffect(() => {
    targetRef.current = target
  }, [target])

  useEffect(() => {
    sunPosRef.current = sunPosition
  }, [sunPosition])

  useFrame(() => {
    const light = lightRef.current
    const tgt = targetRef.current
    if (!light || !tgt) return

    const snapX = Math.round(playerVisual.x / TEXEL_SIZE) * TEXEL_SIZE
    const snapZ = Math.round(playerVisual.z / TEXEL_SIZE) * TEXEL_SIZE
    const [sx, sy, sz] = sunPosRef.current

    tgt.position.set(snapX, 0, snapZ)
    tgt.updateMatrixWorld()
    light.position.set(snapX + sx, sy, snapZ + sz)
  })

  const [sx, sy, sz] = sunPosition

  return (
    <>
      <ambientLight intensity={ambient} />
      <hemisphereLight args={['#9fb4ff', '#3a2f25', 0.4]} />
      <primitive object={target} />
      <directionalLight
        ref={lightRef}
        castShadow
        intensity={sunIntensity}
        position={[map.spawn.x + 0.5 + sx, sy, map.spawn.y + 0.5 + sz]}
        target={target}
        shadow-mapSize-width={SHADOW_MAP_SIZE}
        shadow-mapSize-height={SHADOW_MAP_SIZE}
        shadow-bias={-0.0004}
        shadow-normalBias={0.035}
        shadow-camera-left={-SHADOW_FRUSTUM}
        shadow-camera-right={SHADOW_FRUSTUM}
        shadow-camera-top={SHADOW_FRUSTUM}
        shadow-camera-bottom={-SHADOW_FRUSTUM}
        shadow-camera-near={1}
        shadow-camera-far={70}
      />
    </>
  )
}
