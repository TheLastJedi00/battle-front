import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useVisualControls } from '../../debug/visualControls'
import type { MapData } from '../../logic/types'
import { dustFragmentShader, dustVertexShader } from './dustShader'

type DustProps = {
  map: MapData
}

function deterministicRand(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

export function Dust({ map }: DustProps) {
  const { count, speed } = useVisualControls()
  const materialRef = useRef<THREE.ShaderMaterial | null>(null)

  const geometry = useMemo(() => {
    const geom = new THREE.BufferGeometry()
    const safeCount = Math.max(0, Math.floor(count))
    const positions = new Float32Array(safeCount * 3)
    const seeds = new Float32Array(safeCount)

    for (let i = 0; i < safeCount; i++) {
      positions[i * 3] = deterministicRand(i * 3 + 1) * map.width
      positions[i * 3 + 1] = 0.2 + deterministicRand(i * 3 + 2) * 3.8
      positions[i * 3 + 2] = deterministicRand(i * 3 + 3) * map.height
      seeds[i] = deterministicRand(i * 7 + 11)
    }

    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geom.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))
    return geom
  }, [count, map.width, map.height])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSpeed: { value: speed },
      uSize: { value: 4.5 },
      uColor: { value: new THREE.Color('#d8e6ff') },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  useEffect(() => {
    return () => {
      geometry.dispose()
    }
  }, [geometry])

  useFrame((state) => {
    const mat = materialRef.current
    if (!mat) return
    mat.uniforms.uTime.value = state.clock.elapsedTime
    mat.uniforms.uSpeed.value = speed
  })

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={materialRef}
        vertexShader={dustVertexShader}
        fragmentShader={dustFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        fog={false}
      />
    </points>
  )
}
