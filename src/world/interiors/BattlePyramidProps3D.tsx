import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import type { MapData } from '../../logic/types'
import { playerVisual } from '../../player/playerVisual'
import { useWorldStore } from '../../state/worldStore'

function SandstonePillar({ x, z, height = 2.6 }: { x: number; z: number; height?: number }) {
  return (
    <group position={[x + 0.5, 0, z + 0.5]}>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.64, height, 0.64]} />
        <meshStandardMaterial color="#c8a870" roughness={0.84} />
      </mesh>
      <mesh position={[0, height - 0.16, 0]}>
        <boxGeometry args={[0.74, 0.2, 0.74]} />
        <meshStandardMaterial color="#e0c27d" roughness={0.72} />
      </mesh>
    </group>
  )
}

function TorchBrazier({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x + 0.5, 0, z + 0.5]}>
      <mesh position={[0, 0.55, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.22, 1.1, 6]} />
        <meshStandardMaterial color="#6e5435" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.22, 0]}>
        <dodecahedronGeometry args={[0.18, 0]} />
        <meshStandardMaterial color="#ffbe4a" emissive="#ff7f1f" emissiveIntensity={1.6} />
      </mesh>
      <pointLight position={[0, 1.45, 0]} intensity={3.5} distance={6.5} color="#ffb966" />
    </group>
  )
}

function PyramidLanternLight() {
  const lightRef = useRef<THREE.PointLight | null>(null)
  const lightRadius = useWorldStore((s) => s.pyramidSession.lightRadius)

  useFrame(() => {
    if (lightRef.current) {
      lightRef.current.position.set(playerVisual.x, playerVisual.y + 1.4, playerVisual.z + 0.2)
    }
  })

  return (
    <pointLight
      ref={lightRef}
      intensity={14}
      distance={Math.max(4, lightRadius * 1.4)}
      decay={1.6}
      color="#ffe0a6"
    />
  )
}

function BlueExitWarpTile({ x, z }: { x: number; z: number }) {
  const meshRef = useRef<THREE.Mesh | null>(null)
  useFrame((state) => {
    if (meshRef.current) {
      const mat = meshRef.current.material as THREE.MeshStandardMaterial
      mat.emissiveIntensity = 1.2 + Math.sin(state.clock.elapsedTime * 3.5) * 0.45
    }
  })

  return (
    <group position={[x + 0.5, 0.04, z + 0.5]}>
      <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.88, 0.88]} />
        <meshStandardMaterial
          color="#5ec8ff"
          emissive="#1e9bff"
          emissiveIntensity={1.4}
          roughness={0.2}
        />
      </mesh>
      <pointLight position={[0, 0.8, 0]} intensity={5} distance={5} color="#54c4ff" />
    </group>
  )
}

export function BattlePyramidProps3D({ map }: { map: MapData }) {
  const id = map.id ?? ''

  if (id === 'MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_LOBBY') {
    return (
      <group>
        <SandstonePillar x={1} z={3} />
        <SandstonePillar x={13} z={3} />
        <SandstonePillar x={1} z={10} />
        <SandstonePillar x={13} z={10} />
        <TorchBrazier x={4} z={9} />
        <TorchBrazier x={10} z={9} />
      </group>
    )
  }

  if (id === 'MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_FLOOR') {
    return (
      <group>
        <PyramidLanternLight />
        <BlueExitWarpTile x={6} z={1} />
        <SandstonePillar x={0} z={0} height={2.4} />
        <SandstonePillar x={7} z={0} height={2.4} />
      </group>
    )
  }

  if (id === 'MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_TOP') {
    return (
      <group>
        <SandstonePillar x={14} z={6} height={3.1} />
        <SandstonePillar x={20} z={6} height={3.1} />
        <TorchBrazier x={15} z={8} />
        <TorchBrazier x={19} z={8} />
      </group>
    )
  }

  return null
}
