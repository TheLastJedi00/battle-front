import { useMemo } from 'react'
import { createChamferedBoxGeometry } from './buildingGeometries'
import {
  getBuildingSurfaceTextures,
  loadBuildingCutoutTexture,
  normalScaleVec,
} from './buildingMaterials'
import type { BuildingModelProps } from './types'
import { dayGlow } from './glow'

/**
 * Battle Factory — futuristic zig-zag industrial laboratory at (11, 38):
 * Faithful to Pokemon Emerald's iconic accordion-pleated steel facade with
 * glowing cyber-yellow laboratory bands, rust-orange/red warning stripes,
 * taller chamfered central command tower, rooftop exhaust stacks, conduits, and airlock door.
 */
export function BattleFactory3D({ building, normalStrength }: BuildingModelProps) {
  const { palette, textures } = building

  const steelTex = useMemo(
    () =>
      getBuildingSurfaceTextures(
        'metal-ribbed',
        { ...palette, roof: '#7c8496', roofLight: '#a6b0c4', roofDark: '#525a6b', dark: '#2c3240' },
        true,
        6,
        2,
      ),
    [palette],
  )
  const doorTex = useMemo(
    () => (textures.doorUrl ? loadBuildingCutoutTexture(textures.doorUrl) : null),
    [textures.doorUrl],
  )
  const nScale = useMemo(() => normalScaleVec(normalStrength), [normalStrength])

  const centerTowerGeo = useMemo(() => createChamferedBoxGeometry(4.2, 4.1, 5.4, 0.75), [])

  const steel = '#757e91'
  const silverRib = '#d2cfe3'
  const rustRed = '#c74f38'
  const orangeStripe = '#f28c22'
  const darkSteel = '#3a4152'
  const frontZ = 2.65

  // Wing bay X positions (left & right accordion bays)
  const wingBays = [-5.45, -3.55, 3.55, 5.45]

  return (
    <group>
      {/* Heavy concrete/steel foundation */}
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <boxGeometry args={[14.6, 0.28, 5.5]} />
        <meshStandardMaterial color={darkSteel} roughness={0.75} metalness={0.25} />
      </mesh>

      {/* Main horizontal industrial wing hull */}
      <mesh position={[0, 1.48, -0.15]} castShadow receiveShadow>
        <boxGeometry args={[14.2, 2.55, 4.8]} />
        <meshStandardMaterial
          map={steelTex.map}
          normalMap={steelTex.normalMap}
          normalScale={nScale}
          roughness={0.5}
          metalness={0.35}
        />
      </mesh>

      {/* Horizontal cyber-yellow illuminated lab bands + rust-orange industrial stripes across wings */}
      {[0.72, 1.85].map((by, rowIdx) => (
        <group key={`band-${rowIdx}`} position={[0, by, 0]}>
          {/* Glowing yellow laboratory band */}
          <mesh position={[0, 0, 2.28]}>
            <boxGeometry args={[14.3, 0.56, 0.08]} />
            <meshBasicMaterial color={dayGlow([1.65, 1.5, 0.32])} toneMapped={false} />
          </mesh>
          {/* Rust-red stripe above */}
          <mesh position={[0, 0.4, 2.3]}>
            <boxGeometry args={[14.35, 0.16, 0.1]} />
            <meshStandardMaterial color={rustRed} roughness={0.55} />
          </mesh>
          {/* Steel dark band */}
          <mesh position={[0, 0.56, 2.29]}>
            <boxGeometry args={[14.3, 0.18, 0.08]} />
            <meshStandardMaterial color={steel} roughness={0.52} metalness={0.35} />
          </mesh>
        </group>
      ))}

      {/* Accordion-pleated protruding triangular steel buttress ribs along facade */}
      {[-7.1, -4.5, 4.5, 7.1].map((rx) => (
        <group key={`rib-${rx}`} position={[rx, 1.52, 2.38]}>
          <mesh rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.72, 2.75, 0.72]} />
            <meshStandardMaterial color={silverRib} roughness={0.45} metalness={0.3} />
          </mesh>
          {/* Accent orange chevron collar on each rib */}
          {[1.1, 2.25].map((cy) => (
            <mesh key={cy} position={[0, cy - 1.52, 0.05]} rotation={[0, Math.PI / 4, 0]}>
              <boxGeometry args={[0.78, 0.16, 0.78]} />
              <meshStandardMaterial color={orangeStripe} roughness={0.45} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Rooftop sawtooth ridge caps on left & right wings */}
      {wingBays.map((bx, i) => (
        <mesh key={`cap-${i}`} position={[bx, 2.9, -0.15]} castShadow>
          <boxGeometry args={[1.65, 0.28, 4.5]} />
          <meshStandardMaterial color={silverRib} roughness={0.48} metalness={0.28} />
        </mesh>
      ))}

      {/* Taller Chamfered Central Command Tower rising above (11, 38) */}
      <mesh geometry={centerTowerGeo} position={[0, 0.2, 0.05]} castShadow receiveShadow>
        <meshStandardMaterial
          map={steelTex.map}
          normalMap={steelTex.normalMap}
          normalScale={nScale}
          color={silverRib}
          roughness={0.46}
          metalness={0.35}
        />
      </mesh>
      {/* 3 tiers of glowing yellow bands & rust-orange accents on central tower */}
      {[0.72, 1.85, 3.05].map((ty, idx) => (
        <group key={`ct-${idx}`} position={[0, ty, frontZ + 0.12]}>
          <mesh>
            <boxGeometry args={[2.85, 0.58, 0.1]} />
            <meshBasicMaterial color={dayGlow([1.7, 1.55, 0.35])} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.4, 0.02]}>
            <boxGeometry args={[2.95, 0.16, 0.12]} />
            <meshStandardMaterial color={rustRed} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.58, 0.01]}>
            <boxGeometry args={[2.9, 0.22, 0.1]} />
            <meshStandardMaterial color={steel} roughness={0.5} metalness={0.35} />
          </mesh>
        </group>
      ))}
      {/* Central rooftop skylight dome */}
      <mesh position={[0, 4.42, 0.05]} castShadow>
        <boxGeometry args={[2.9, 0.26, 3.6]} />
        <meshStandardMaterial color={darkSteel} roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, 4.56, 0.05]}>
        <boxGeometry args={[2.2, 0.1, 2.8]} />
        <meshBasicMaterial color={dayGlow([0.6, 1.85, 1.7])} toneMapped={false} />
      </mesh>

      {/* Industrial rooftop exhaust stacks + overhead steel conduits */}
      {[-5.6, 5.6].map((ex) => (
        <group key={`stack-${ex}`} position={[ex, 3.0, -1.2]}>
          <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.38, 0.44, 1.35, 10]} />
            <meshStandardMaterial color={darkSteel} roughness={0.45} metalness={0.5} />
          </mesh>
          {/* Glowing cyan/emerald status collar on stack */}
          <mesh position={[0, 1.15, 0]}>
            <cylinderGeometry args={[0.42, 0.42, 0.14, 10]} />
            <meshBasicMaterial color={dayGlow([0.45, 2.0, 1.7])} toneMapped={false} />
          </mesh>
          {/* Horizontal overhead pipe connecting to central tower */}
          <mesh
            position={[ex > 0 ? -1.8 : 1.8, 0.55, 0.6]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
          >
            <cylinderGeometry args={[0.16, 0.16, 3.4, 8]} />
            <meshStandardMaterial color={steel} roughness={0.42} metalness={0.55} />
          </mesh>
        </group>
      ))}

      {/* Airlock Factory Entrance Door aligned to (11, 38) */}
      <group position={[0, 0.78, frontZ + 0.16]}>
        <mesh position={[0, 0, -0.02]} castShadow>
          <boxGeometry args={[1.45, 1.48, 0.18]} />
          <meshStandardMaterial color={darkSteel} roughness={0.5} metalness={0.4} />
        </mesh>
        {doorTex ? (
          <mesh position={[0, -0.04, 0.08]}>
            <planeGeometry args={[1.15, 1.28]} />
            <meshStandardMaterial
              map={doorTex}
              emissive="#f5e242"
              emissiveIntensity={0.45}
              roughness={0.4}
            />
          </mesh>
        ) : (
          <mesh position={[0, -0.04, 0.08]}>
            <planeGeometry args={[1.15, 1.28]} />
            <meshBasicMaterial color={dayGlow([1.6, 1.5, 0.5])} toneMapped={false} />
          </mesh>
        )}
      </group>
    </group>
  )
}
