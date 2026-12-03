import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import type { MapData } from '../../logic/types'
import { useNpcStore } from '../../state/npcStore'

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
          {/* Iconic Red & White Pokémon Center 1F Healing Counter */}
          <group position={[7.5, 0, 3.5]}>
            <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
              <boxGeometry args={[5.0, 0.84, 0.82]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.88, 0]} castShadow>
              <boxGeometry args={[5.15, 0.14, 0.9]} />
              <meshStandardMaterial color="#d94444" roughness={0.42} />
            </mesh>
          </group>

          {/* Healing Machine with 6 emissive Poké Ball capsules behind Nurse Joy */}
          <group position={[6.1, 0, 2.2]}>
            <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.92, 1.3, 0.72]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
            </mesh>
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const col = i % 3
              const row = Math.floor(i / 3)
              return (
                <mesh
                  key={i}
                  position={[-0.22 + col * 0.22, 1.34, -0.1 + row * 0.2]}
                >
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
              position={[0, 1.65, 0.2]}
              intensity={0.4}
              distance={6}
              color="#fde047"
            />
          </group>

          {/* Storage PC terminal on right side */}
          <group position={[11.5, 0, 1.8]}>
            <mesh position={[0, 0.72, 0]} castShadow>
              <boxGeometry args={[0.78, 1.44, 0.56]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.96, 0.3]}>
              <planeGeometry args={[0.52, 0.42]} />
              <meshStandardMaterial
                color="#38bdf8"
                emissive="#0284c7"
                emissiveIntensity={0.65}
              />
            </mesh>
          </group>
        </>
      ) : (
        <>
          {/* 2F Cable Club counters & glass booth dividers */}
          {[2.5, 6.5, 10.5].map((x, idx) => (
            <group key={idx} position={[x, 0, 3.5]}>
              <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
                <boxGeometry args={[2.6, 0.84, 0.78]} />
                <meshStandardMaterial color="#f1f5f9" roughness={0.55} />
              </mesh>
              <mesh position={[0, 0.88, 0]}>
                <boxGeometry args={[2.72, 0.14, 0.86]} />
                <meshStandardMaterial
                  color={idx === 1 ? '#2563eb' : '#d94444'}
                  roughness={0.42}
                />
              </mesh>
            </group>
          ))}
        </>
      )}
    </group>
  )
}
