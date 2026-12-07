import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import type { MapData } from '../../logic/types'
import { useNpcStore } from '../../state/npcStore'

/** Top of the extruded healing machine (generic furniture height, Spec 028). */
const MACHINE_TOP = 0.75

type Props = {
  map: MapData
}

export function PokemonCenterProps3D({ map }: Props) {
  const is2F = map.id === 'MAP_BATTLE_FRONTIER_POKEMON_CENTER_2F'
  const healing = useNpcStore((s) => Boolean(s.flags['FLAG_POKECENTER_HEALING']))
  const ballLightRef = useRef<THREE.PointLight>(null)

  useFrame((state) => {
    if (ballLightRef.current) {
      ballLightRef.current.intensity = healing
        ? 3.2 + Math.sin(state.clock.elapsedTime * 16) * 1.6
        : 0.4
    }
  })

  return (
    <group>
      {/* Escalator metal rail frame at (1, 6) */}
      <group position={[1.1, 0, 6.5]}>
        <mesh position={[0, 0.55, -0.42]} castShadow>
          <boxGeometry args={[1.1, 0.9, 0.12]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.55, 0.42]} castShadow>
          <boxGeometry args={[1.1, 0.9, 0.12]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.35} />
        </mesh>
      </group>

      {!is2F ? (
        <>
          {/* Healing Machine with 6 emissive Poké Ball capsules behind Nurse Joy */}
          <group position={[6.1, 0, 2.2]}>
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const col = i % 3
              const row = Math.floor(i / 3)
              return (
                <mesh key={i} position={[-0.22 + col * 0.22, MACHINE_TOP + 0.08, -0.1 + row * 0.2]}>
                  <sphereGeometry args={[0.075, 10, 10]} />
                  <meshStandardMaterial
                    color={healing ? '#fde047' : '#ef4444'}
                    emissive={healing ? '#facc15' : '#b91c1c'}
                    emissiveIntensity={healing ? 1.8 : 0.25}
                    roughness={0.25}
                  />
                </mesh>
              )
            })}
            <pointLight
              ref={ballLightRef}
              position={[0, MACHINE_TOP + 0.4, 0.2]}
              intensity={0.4}
              distance={6}
              color="#fde047"
            />
          </group>
        </>
      ) : null}
    </group>
  )
}
