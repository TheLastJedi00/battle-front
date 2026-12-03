import { useGLTF } from '@react-three/drei'
import { Suspense, useMemo } from 'react'
import * as THREE from 'three'
import type { BuildingPlacement } from '../../logic/types'
import { BUILDING_REGISTRY } from './registry'

type GlbBuildingOverrideProps = {
  url: string
  w: number
  h: number
}

function GlbBuildingOverride({ url, w, h }: GlbBuildingOverrideProps) {
  const gltf = useGLTF(url)
  const fitted = useMemo(() => {
    const clone = gltf.scene.clone(true)
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true
        child.receiveShadow = true
      }
    })
    const box = new THREE.Box3().setFromObject(clone)
    const size = new THREE.Vector3()
    const center = new THREE.Vector3()
    box.getSize(size)
    box.getCenter(center)

    const scaleX = size.x > 0.001 ? w / size.x : 1
    const scaleZ = size.z > 0.001 ? h / size.z : 1
    const uniformScale = Math.min(scaleX, scaleZ)
    clone.scale.setScalar(uniformScale)
    clone.position.set(
      -center.x * uniformScale,
      -box.min.y * uniformScale,
      -center.z * uniformScale,
    )
    return clone
  }, [gltf.scene, w, h])

  return <primitive object={fitted} />
}

type BuildingAnchorProps = {
  building: BuildingPlacement
  terrainRelief: number
  normalStrength: number
  buildingScaleY: number
}

export function BuildingAnchor({
  building,
  terrainRelief,
  normalStrength,
  buildingScaleY,
}: BuildingAnchorProps) {
  const Component = BUILDING_REGISTRY[building.kind]
  const posX = building.x + building.w / 2
  const posY = building.baseY * terrainRelief
  const posZ = building.y + building.h / 2

  return (
    <group
      name={`building-${building.id}`}
      position={[posX, posY, posZ]}
      scale={[1, buildingScaleY, 1]}
    >
      {building.glbUrl ? (
        <Suspense fallback={<Component building={building} normalStrength={normalStrength} />}>
          <GlbBuildingOverride url={building.glbUrl} w={building.w} h={building.h} />
        </Suspense>
      ) : (
        <Component building={building} normalStrength={normalStrength} />
      )}
    </group>
  )
}
