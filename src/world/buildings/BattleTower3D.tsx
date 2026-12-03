import { useMemo } from 'react'
import { createChamferedBoxGeometry, createHippedRoofGeometry } from './buildingGeometries'
import { getBuildingSurfaceTextures, normalScaleVec } from './buildingMaterials'
import type { BuildingModelProps } from './types'
import { dayGlow } from './glow'

/**
 * Battle Tower — iconic towering landmark on the north terrace (+0.85) at (72, 14):
 * Faithful to Pokemon Emerald's grand glass-and-brick skyscraper:
 * Twin flanking terracotta-red brick towers, faceted 5-bay blue glass curtain wall
 * divided by twin vertical ivory concrete piers, cantilevered dark-slate lobby canopy,
 * fluted marble entrance columns, glass Poke Ball sliding door, and stepped crown spire.
 */
export function BattleTower3D({ building, normalStrength }: BuildingModelProps) {
  const { palette } = building

  const brickTex = useMemo(
    () =>
      getBuildingSurfaceTextures(
        'stone-block',
        { ...palette, wall: '#b85a40', wallShade: '#8c3d29', roofLight: '#d97a5c', dark: '#4f2116' },
        false,
        // Extruded (chamfered) wings use world-unit UVs: 2 × 5 tiles over the old 3 × 6.4 face.
        2 / 3,
        5 / 6.4,
      ),
    [palette],
  )
  const ivoryTex = useMemo(
    () =>
      getBuildingSurfaceTextures(
        'stone-block',
        { ...palette, wall: '#e8e4d8', wallShade: '#c4bfb0', dark: '#5e6270' },
        false,
        1,
        5,
      ),
    [palette],
  )
  const roofTex = useMemo(
    () =>
      getBuildingSurfaceTextures(
        'metal-ribbed',
        { ...palette, roof: '#3d588a', roofLight: '#6182bd', roofDark: '#233559' },
        true,
        4,
        2,
      ),
    [palette],
  )
  const nScale = useMemo(() => normalScaleVec(normalStrength), [normalStrength])

  const crownRoofGeo = useMemo(() => createHippedRoofGeometry(8.6, 5.8, 5.2, 3.4, 1.35), [])
  const sideCapGeo = useMemo(() => createHippedRoofGeometry(3.2, 8.6, 1.6, 5.4, 1.15), [])
  const wingGeo = useMemo(() => createChamferedBoxGeometry(3.0, 6.4, 8.2, 0.32), [])

  const slateDark = '#4a4e64'
  const slateTrim = '#2d3245'
  const gold = '#e5be54'
  const frontZ = 5.4

  const floorYs = [2.45, 3.35, 4.25, 5.15, 6.05]
  // Reflective curtain-wall glass: picks up SceneEnvironment, emissive keeps it reading blue.
  const curtainGlass = {
    color: '#6f9fd8',
    emissive: '#2f62a6',
    emissiveIntensity: 0.55,
    metalness: 0.6,
    roughness: 0.12,
  } as const

  return (
    <group>
      {/* Wide ground plinth / lobby terrace */}
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <boxGeometry args={[16.6, 0.32, 11.4]} />
        <meshStandardMaterial color="#b4bcc9" roughness={0.85} />
      </mesh>

      {/* Recessed glass ground-floor lobby */}
      <mesh position={[0, 1.1, 0.3]} castShadow receiveShadow>
        <boxGeometry args={[12.4, 1.85, 9.6]} />
        <meshStandardMaterial color={slateDark} roughness={0.68} />
      </mesh>
      {/* Illuminated lobby glass wall windows */}
      {[-4.4, -2.55, 2.55, 4.4].map((wx) => (
        <mesh key={`lob-${wx}`} position={[wx, 1.05, 5.12]}>
          <planeGeometry args={[1.35, 1.4]} />
          <meshBasicMaterial color={dayGlow([0.42, 0.92, 1.55])} toneMapped={false} />
        </mesh>
      ))}

      {/* Twin fluted ivory marble entrance columns flanking (72, 14) */}
      {[-1.55, -1.08, 1.08, 1.55].map((cx) => (
        <mesh key={`ec-${cx}`} position={[cx, 1.05, frontZ + 0.06]} castShadow receiveShadow>
          <cylinderGeometry args={[0.16, 0.19, 1.85, 8]} />
          <meshStandardMaterial color="#ede9dc" roughness={0.7} />
        </mesh>
      ))}

      {/* Grand glass sliding entrance door with glowing Poke Ball emblem at (72, 14) */}
      <group position={[0, 1.02, frontZ - 0.04]}>
        <mesh>
          <boxGeometry args={[1.65, 1.75, 0.12]} />
          <meshStandardMaterial color={slateTrim} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.08]}>
          <planeGeometry args={[1.42, 1.55]} />
          <meshBasicMaterial color={dayGlow([0.45, 0.95, 1.58])} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.05, 0.1]}>
          <torusGeometry args={[0.36, 0.06, 6, 16]} />
          <meshBasicMaterial color={dayGlow([1.5, 1.55, 1.65])} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.05, 0.1]}>
          <boxGeometry args={[0.74, 0.06, 0.02]} />
          <meshBasicMaterial color={dayGlow([1.5, 1.55, 1.65])} toneMapped={false} />
        </mesh>
      </group>

      {/* Cantilevered dark-slate lobby overhang canopy */}
      <mesh position={[0, 2.08, 0.85]} castShadow receiveShadow>
        <boxGeometry args={[13.6, 0.34, 10.6]} />
        <meshStandardMaterial color={slateDark} roughness={0.62} metalness={0.18} />
      </mesh>
      <mesh position={[0, 1.94, 6.18]}>
        <boxGeometry args={[13.6, 0.12, 0.14]} />
        <meshStandardMaterial color={slateTrim} roughness={0.6} />
      </mesh>

      {/* Twin flanking terracotta-red brick towers (left & right wings) */}
      {[-6.8, 6.8].map((tx) => (
        <group key={`wing-${tx}`} position={[tx, 0, -0.4]}>
          <mesh geometry={wingGeo} position={[0, 0.15, 0]} castShadow receiveShadow>
            <meshStandardMaterial
              map={brickTex.map}
              normalMap={brickTex.normalMap}
              normalScale={nScale}
              roughness={0.82}
            />
          </mesh>
          <mesh position={[0, 6.62, 0]} castShadow>
            <boxGeometry args={[3.24, 0.2, 8.5]} />
            <meshStandardMaterial color={slateDark} roughness={0.6} />
          </mesh>
          <mesh geometry={sideCapGeo} position={[0, 6.72, 0]} castShadow receiveShadow>
            <meshStandardMaterial
              map={roofTex.map}
              normalMap={roofTex.normalMap}
              normalScale={nScale}
              roughness={0.58}
            />
          </mesh>
          <mesh position={[0, 7.95, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.18, 0.55, 8]} />
            <meshStandardMaterial color={gold} metalness={0.45} roughness={0.35} />
          </mesh>
        </group>
      ))}

      {/* Main central skyscraper glass-curtain core */}
      <mesh position={[0, 4.45, -0.5]} castShadow receiveShadow>
        <boxGeometry args={[11.2, 4.7, 7.8]} />
        <meshStandardMaterial color={slateDark} roughness={0.55} metalness={0.22} />
      </mesh>

      {/* Twin prominent vertical ivory concrete piers dividing the 5 glass bays */}
      {[-3.05, 3.05].map((px) => (
        <mesh key={`pier-${px}`} position={[px, 4.48, 3.55]} castShadow receiveShadow>
          <boxGeometry args={[1.05, 4.78, 0.65]} />
          <meshStandardMaterial
            map={ivoryTex.map}
            normalMap={ivoryTex.normalMap}
            normalScale={nScale}
            roughness={0.78}
          />
        </mesh>
      ))}

      {/* 5 floors of blue-glass curtain wall: glass sits flush with the core face (z = 3.4)
          and a mullion grid + sills project in front of it, so each pane reads as recessed. */}
      {floorYs.map((fy, idx) => (
        <group key={`fl-${idx}`} position={[0, fy, 3.4]}>
          {/* Center wide panoramic glass bay */}
          <mesh position={[0, 0, 0.02]}>
            <boxGeometry args={[4.6, 0.64, 0.04]} />
            <meshStandardMaterial {...curtainGlass} />
          </mesh>
          {/* Outer left & right angled glass bays */}
          <mesh position={[-4.5, 0, 0.02]} rotation={[0, 0.14, 0]}>
            <boxGeometry args={[1.65, 0.64, 0.04]} />
            <meshStandardMaterial {...curtainGlass} />
          </mesh>
          <mesh position={[4.5, 0, 0.02]} rotation={[0, -0.14, 0]}>
            <boxGeometry args={[1.65, 0.64, 0.04]} />
            <meshStandardMaterial {...curtainGlass} />
          </mesh>
          {/* Vertical mullions in front of the glass */}
          {[-5.3, -3.7, -2.3, -1.15, 0, 1.15, 2.3, 3.7, 5.3].map((mx) => (
            <mesh key={`mul-${mx}`} position={[mx, 0, 0.1]} castShadow>
              <boxGeometry args={[0.07, 0.68, 0.16]} />
              <meshStandardMaterial color={slateTrim} roughness={0.5} metalness={0.3} />
            </mesh>
          ))}
          {/* Window sill (casts a thin shadow line onto the pane below) */}
          <mesh position={[0, -0.37, 0.12]} castShadow>
            <boxGeometry args={[11.3, 0.07, 0.24]} />
            <meshStandardMaterial color="#d9d5c8" roughness={0.75} />
          </mesh>
          {/* Horizontal steel spandrel band */}
          <mesh position={[0, 0.42, 0.11]} castShadow>
            <boxGeometry args={[11.3, 0.16, 0.22]} />
            <meshStandardMaterial color={slateTrim} roughness={0.55} metalness={0.25} />
          </mesh>
        </group>
      ))}

      {/* Projecting cornice + parapet capping the glass core */}
      <mesh position={[0, 6.86, -0.5]} castShadow receiveShadow>
        <boxGeometry args={[11.7, 0.22, 8.3]} />
        <meshStandardMaterial color="#d9d5c8" roughness={0.72} />
      </mesh>
      <mesh position={[0, 6.72, 3.62]} castShadow>
        <boxGeometry args={[11.5, 0.08, 0.12]} />
        <meshStandardMaterial color={slateTrim} roughness={0.6} />
      </mesh>

      {/* Upper stepped crown pavilion + spire */}
      <mesh position={[0, 7.15, -0.6]} castShadow receiveShadow>
        <boxGeometry args={[8.4, 0.8, 5.6]} />
        <meshStandardMaterial color="#e6e2d5" roughness={0.72} />
      </mesh>
      <mesh geometry={crownRoofGeo} position={[0, 7.55, -0.6]} castShadow receiveShadow>
        <meshStandardMaterial
          map={roofTex.map}
          normalMap={roofTex.normalMap}
          normalScale={nScale}
          roughness={0.52}
        />
      </mesh>
      {/* Gold beacon finial at the apex of Battle Tower */}
      <mesh position={[0, 9.05, -0.6]} castShadow>
        <boxGeometry args={[3.6, 0.18, 2.2]} />
        <meshStandardMaterial color={gold} metalness={0.45} roughness={0.35} />
      </mesh>
      <mesh position={[0, 9.65, -0.6]} castShadow>
        <cylinderGeometry args={[0.08, 0.28, 1.1, 8]} />
        <meshStandardMaterial color={gold} metalness={0.5} roughness={0.3} />
      </mesh>
      <mesh position={[0, 10.28, -0.6]}>
        <octahedronGeometry args={[0.26, 0]} />
        <meshBasicMaterial color={[2.2, 1.9, 0.9]} toneMapped={false} />
      </mesh>
    </group>
  )
}
