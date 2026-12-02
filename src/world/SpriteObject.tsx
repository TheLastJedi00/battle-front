import { useEffect, useMemo, type ReactNode } from 'react'
import * as THREE from 'three'

type SpriteObjectProps = {
  texture: THREE.Texture
  widthTiles: number
  heightTiles: number
  position: [number, number, number]
  children?: ReactNode
}

export function SpriteObject({
  texture,
  widthTiles,
  heightTiles,
  position,
  children,
}: SpriteObjectProps) {
  const geometry = useMemo(() => {
    const geom = new THREE.PlaneGeometry(widthTiles, heightTiles)
    geom.translate(0, heightTiles / 2, 0)
    return geom
  }, [widthTiles, heightTiles])

  const customDepthMaterial = useMemo(
    () =>
      new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking,
        map: texture,
        alphaTest: 0.5,
      }),
    [texture],
  )

  useEffect(() => {
    return () => {
      geometry.dispose()
    }
  }, [geometry])

  useEffect(() => {
    return () => {
      customDepthMaterial.dispose()
    }
  }, [customDepthMaterial])

  return (
    <group position={position}>
      <mesh
        geometry={geometry}
        castShadow
        receiveShadow
        customDepthMaterial={customDepthMaterial}
      >
        <meshStandardMaterial
          map={texture}
          alphaTest={0.5}
          transparent={false}
          roughness={0.85}
          metalness={0.0}
        />
      </mesh>
      {children}
    </group>
  )
}
