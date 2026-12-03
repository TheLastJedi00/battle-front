import { useMemo } from 'react'
import { createChamferedBoxGeometry } from './buildingGeometries'
import { getBuildingSurfaceTextures, normalScaleVec } from './buildingMaterials'
import type { BuildingModelProps } from './types'
import { dayGlow } from './glow'

/**
 * Battle Dome — iconic tournament stadium on the northwest terrace (+0.85) at (19, 17):
 * Faithful to Pokemon Emerald's futuristic white ribbed egg-dome stadium:
 * Two-tier coral-red and glowing sky-blue glass stadium base, protruding front entrance
 * vestibule at (19, 17), sweeping coral-orange outer shell wings, and a gleaming white
 * ribbed central dome with 5 prominent silver-white architectural ribs.
 */
export function BattleDome3D({ building, normalStrength }: BuildingModelProps) {
  const { palette } = building

  const whiteRibTex = useMemo(
    () =>
      getBuildingSurfaceTextures(
        'metal-ribbed',
        { ...palette, roof: '#eef3fa', roofLight: '#ffffff', roofDark: '#b8c8de', dark: '#5b6c85' },
        true,
        5,
        2,
      ),
    [palette],
  )
  const nScale = useMemo(() => normalScaleVec(normalStrength), [normalStrength])

  const tier1Geo = useMemo(() => createChamferedBoxGeometry(12.2, 1.25, 8.8, 1.1), [])
  const tier2Geo = useMemo(() => createChamferedBoxGeometry(9.6, 1.15, 7.0, 0.9), [])

  const coral = '#e06253'
  const coralLight = '#f28b6b'
  const steel = '#505c70'
  const frontZ = 4.9

  return (
    <group>
      {/* Ground concrete stadium plinth */}
      <mesh position={[0, 0.12, -0.3]} castShadow receiveShadow>
        <boxGeometry args={[12.5, 0.24, 9.2]} />
        <meshStandardMaterial color="#96a3b5" roughness={0.85} />
      </mesh>

      {/* Tier 1: Wide stadium base with glowing sky-blue glass bays + coral roof deck */}
      <mesh geometry={tier1Geo} position={[0, 0.2, -0.35]} castShadow receiveShadow>
        <meshStandardMaterial color={steel} roughness={0.62} />
      </mesh>
      {/* Tier 1 sky-blue stadium window panels (front) */}
      {[-4.4, -2.9, 2.9, 4.4].map((wx) => (
        <mesh key={`t1w-${wx}`} position={[wx, 0.84, 4.08]}>
          <boxGeometry args={[1.18, 0.92, 0.08]} />
          <meshBasicMaterial color={dayGlow([0.42, 0.95, 1.55])} toneMapped={false} />
        </mesh>
      ))}
      {/* Tier 1 coral-red roof deck */}
      <mesh position={[0, 1.52, -0.35]} castShadow receiveShadow>
        <boxGeometry args={[12.4, 0.22, 9.0]} />
        <meshStandardMaterial color={coral} roughness={0.62} />
      </mesh>

      {/* Tier 2: Upper stepped glass concourse + coral terrace */}
      <mesh geometry={tier2Geo} position={[0, 1.58, -0.5]} castShadow receiveShadow>
        <meshStandardMaterial color={steel} roughness={0.6} />
      </mesh>
      {[-3.45, -2.15, -0.85, 0.85, 2.15, 3.45].map((wx) => (
        <mesh key={`t2w-${wx}`} position={[wx, 2.16, 3.04]}>
          <boxGeometry args={[1.05, 0.86, 0.08]} />
          <meshBasicMaterial color={dayGlow([0.45, 1.0, 1.62])} toneMapped={false} />
        </mesh>
      ))}
      {/* Tier 2 coral-red upper rim */}
      <mesh position={[0, 2.82, -0.5]} castShadow receiveShadow>
        <boxGeometry args={[9.9, 0.28, 7.3]} />
        <meshStandardMaterial color={coralLight} roughness={0.58} />
      </mesh>

      {/* Protruding front entrance vestibule aligned to (19, 17) */}
      <group position={[0, 0, frontZ - 0.35]}>
        <mesh position={[0, 0.82, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.1, 1.5, 1.55]} />
          <meshStandardMaterial color={steel} roughness={0.6} />
        </mesh>
        {/* Glowing glass vestibule front panels + twin sliding entrance */}
        <mesh position={[-0.95, 0.78, 0.79]}>
          <planeGeometry args={[0.82, 1.15]} />
          <meshBasicMaterial color={dayGlow([0.42, 0.96, 1.58])} toneMapped={false} />
        </mesh>
        <mesh position={[0.95, 0.78, 0.79]}>
          <planeGeometry args={[0.82, 1.15]} />
          <meshBasicMaterial color={dayGlow([0.42, 0.96, 1.58])} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.78, 0.8]}>
          <planeGeometry args={[0.92, 1.24]} />
          <meshBasicMaterial color={dayGlow([0.6, 1.2, 1.85])} toneMapped={false} />
        </mesh>
        {/* Coral-red vestibule roof cap */}
        <mesh position={[0, 1.66, 0.04]} castShadow receiveShadow>
          <boxGeometry args={[3.35, 0.24, 1.75]} />
          <meshStandardMaterial color={coral} roughness={0.58} />
        </mesh>
      </group>

      {/* Giant gleaming WHITE shell dome */}
      <mesh
        position={[0, 2.75, -0.95]}
        scale={[1.15, 0.78, 0.96]}
        castShadow
        receiveShadow
      >
        <sphereGeometry args={[4.45, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          map={whiteRibTex.map}
          normalMap={whiteRibTex.normalMap}
          normalScale={nScale}
          color="#f4f8ff"
          roughness={0.38}
          metalness={0.18}
        />
      </mesh>

      {/* 5 iconic vertical silver-white structural ribs running across the dome center */}
      {[-1.9, -0.95, 0, 0.95, 1.9].map((rx) => (
        <mesh
          key={`rib-${rx}`}
          position={[rx, 2.82, -0.95]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[0.98, 0.8, 1]}
          castShadow
        >
          <torusGeometry args={[4.28 - Math.abs(rx) * 0.22, 0.16, 6, 20, Math.PI]} />
          <meshStandardMaterial color="#cfdbe8" roughness={0.42} metalness={0.28} />
        </mesh>
      ))}

      {/* Sweeping curved coral-orange outer shell wings framing the left and right sides of the dome */}
      {[-1, 1].map((side) => (
        <mesh
          key={`wing-${side}`}
          position={[side * 4.95, 2.8, -0.75]}
          rotation={[0, 0, side * 0.28]}
          scale={[0.38, 0.88, 1.05]}
          castShadow
          receiveShadow
        >
          <torusGeometry args={[3.4, 0.45, 8, 18, Math.PI]} />
          <meshStandardMaterial color={coral} roughness={0.55} />
        </mesh>
      ))}

      {/* Illuminated apex skylight ring */}
      <mesh position={[0, 6.24, -0.95]}>
        <cylinderGeometry args={[1.15, 1.35, 0.18, 16]} />
        <meshBasicMaterial color={dayGlow([1.1, 1.55, 2.1])} toneMapped={false} />
      </mesh>
    </group>
  )
}
