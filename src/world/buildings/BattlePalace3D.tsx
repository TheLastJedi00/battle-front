import { useMemo } from 'react'
import { createHippedRoofGeometry } from './buildingGeometries'
import { getBuildingSurfaceTextures, normalScaleVec } from './buildingMaterials'
import type { BuildingModelProps } from './types'

/**
 * Battle Palace — grand three-pavilion oriental temple at (101, 56):
 * Faithful to Pokemon Emerald's iconic golden-trimmed bronze tiled roofs,
 * deep crimson-terracotta walls, gold-banded red pillars, arched navy windows,
 * protruding ceremonial entrance porch with red-and-gold carpet and glowing temple lanterns.
 */
export function BattlePalace3D({ building, normalStrength }: BuildingModelProps) {
  const { palette } = building

  const roofTex = useMemo(
    () =>
      getBuildingSurfaceTextures(
        'shingles',
        { ...palette, roof: '#8f6c54', roofLight: '#d9b568', roofDark: '#5c4130', dark: '#382419' },
        true,
        3.5,
        2.5,
      ),
    [palette],
  )
  const wallTex = useMemo(
    () =>
      getBuildingSurfaceTextures(
        'plaster',
        { ...palette, wall: '#b5493b', wallShade: '#8c3429', dark: '#471b16' },
        false,
        3,
        1.5,
      ),
    [palette],
  )
  const nScale = useMemo(() => normalScaleVec(normalStrength), [normalStrength])

  const centerRoofGeo = useMemo(() => createHippedRoofGeometry(5.6, 5.2, 2.2, 1.5, 1.85), [])
  const wingRoofGeo = useMemo(() => createHippedRoofGeometry(3.2, 4.4, 1.1, 1.4, 1.35), [])
  const porchRoofGeo = useMemo(() => createHippedRoofGeometry(3.5, 2.7, 1.3, 0.9, 1.25), [])

  const gold = '#f0d459'
  const pillarRed = '#cc5843'
  const stoneCream = '#e3d5c5'
  const archNavy = '#1b2b52'

  const pillarPositions: [number, number][] = [
    [-4.85, 1.45],
    [-2.7, 1.45],
    [-1.45, 1.65],
    [1.45, 1.65],
    [2.7, 1.45],
    [4.85, 1.45],
    [-1.05, 3.15],
    [1.05, 3.15],
  ]

  return (
    <group>
      {/* Stone temple platform plinth */}
      <mesh position={[0, 0.16, -0.5]} castShadow receiveShadow>
        <boxGeometry args={[10.4, 0.32, 4.5]} />
        <meshStandardMaterial color={stoneCream} roughness={0.84} />
      </mesh>
      {/* Entrance porch stone base */}
      <mesh position={[0, 0.16, 2.35]} castShadow receiveShadow>
        <boxGeometry args={[3.1, 0.32, 2.1]} />
        <meshStandardMaterial color={stoneCream} roughness={0.84} />
      </mesh>

      {/* Main crimson temple hall */}
      <mesh position={[0, 1.18, -0.65]} castShadow receiveShadow>
        <boxGeometry args={[9.8, 1.85, 4.0]} />
        <meshStandardMaterial
          map={wallTex.map}
          normalMap={wallTex.normalMap}
          normalScale={nScale}
          roughness={0.8}
        />
      </mesh>

      {/* Upper recessed second-story sanctuary core */}
      <mesh position={[0, 2.45, -0.85]} castShadow receiveShadow>
        <boxGeometry args={[4.6, 0.85, 3.6]} />
        <meshStandardMaterial color="#a84336" roughness={0.8} />
      </mesh>

      {/* Protruding central entrance hall */}
      <mesh position={[0, 1.05, 2.15]} castShadow receiveShadow>
        <boxGeometry args={[2.7, 1.6, 1.8]} />
        <meshStandardMaterial
          map={wallTex.map}
          normalMap={wallTex.normalMap}
          normalScale={nScale}
          roughness={0.8}
        />
      </mesh>

      {/* Gold-banded red temple pillars */}
      {pillarPositions.map(([px, pz], idx) => (
        <group key={`pil-${idx}`} position={[px, 0, pz]}>
          <mesh position={[0, 0.18, 0]} castShadow>
            <boxGeometry args={[0.48, 0.36, 0.48]} />
            <meshStandardMaterial color={stoneCream} roughness={0.82} />
          </mesh>
          <mesh position={[0, 1.08, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.2, 0.22, 1.55, 10]} />
            <meshStandardMaterial color={pillarRed} roughness={0.65} />
          </mesh>
          {/* Gold collar rings */}
          {[0.45, 1.28, 1.72].map((gy) => (
            <mesh key={gy} position={[0, gy, 0]}>
              <cylinderGeometry args={[0.24, 0.24, 0.08, 10]} />
              <meshStandardMaterial color={gold} metalness={0.4} roughness={0.35} />
            </mesh>
          ))}
          <mesh position={[0, 1.92, 0]}>
            <boxGeometry args={[0.42, 0.22, 0.42]} />
            <meshStandardMaterial color={stoneCream} roughness={0.8} />
          </mesh>
        </group>
      ))}

      {/* Arched wing windows (left & right) with subtle warm interior glow */}
      {[-3.78, 3.78].map((wx) => (
        <group key={`arch-win-${wx}`} position={[wx, 1.02, 1.38]}>
          <mesh>
            <boxGeometry args={[0.72, 0.92, 0.12]} />
            <meshStandardMaterial color={stoneCream} roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.04, 0.07]}>
            <planeGeometry args={[0.52, 0.72]} />
            <meshStandardMaterial color={archNavy} emissive="#e89a40" emissiveIntensity={0.35} />
          </mesh>
        </group>
      ))}

      {/* Ceremonial arched entrance door + gold arch frame + red-gold carpet at (101, 56) */}
      <group position={[0, 0, 3.08]}>
        <mesh position={[0, 0.85, -0.02]}>
          <boxGeometry args={[1.38, 1.55, 0.12]} />
          <meshStandardMaterial color={gold} metalness={0.35} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.82, 0.05]}>
          <planeGeometry args={[1.14, 1.38]} />
          <meshStandardMaterial color={archNavy} roughness={0.7} />
        </mesh>
        {/* Ceremonial red-and-gold entrance carpet */}
        <mesh position={[0, 0.04, 0.45]} receiveShadow>
          <boxGeometry args={[1.18, 0.06, 0.85]} />
          <meshStandardMaterial color="#c42b2b" roughness={0.85} />
        </mesh>
        <mesh position={[-0.56, 0.055, 0.45]}>
          <boxGeometry args={[0.07, 0.04, 0.85]} />
          <meshStandardMaterial color={gold} roughness={0.5} />
        </mesh>
        <mesh position={[0.56, 0.055, 0.45]}>
          <boxGeometry args={[0.07, 0.04, 0.85]} />
          <meshStandardMaterial color={gold} roughness={0.5} />
        </mesh>
      </group>

      {/* Twin glowing oriental entrance lanterns */}
      {[-1.48, 1.48].map((lx) => (
        <group key={`lan-${lx}`} position={[lx, 0.95, 3.35]}>
          <mesh position={[0, -0.45, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.16, 0.85, 8]} />
            <meshStandardMaterial color={stoneCream} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <boxGeometry args={[0.28, 0.34, 0.28]} />
            <meshBasicMaterial color={[2.5, 1.75, 0.75]} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.36, 0]} castShadow>
            <coneGeometry args={[0.26, 0.2, 4]} />
            <meshStandardMaterial color="#694d3b" roughness={0.7} />
          </mesh>
        </group>
      ))}

      {/* Central Grand Palace Roof with bright gold ridge & eave trims */}
      <mesh position={[0, 2.86, -0.85]} castShadow>
        <boxGeometry args={[5.72, 0.12, 5.32]} />
        <meshStandardMaterial color={gold} metalness={0.35} roughness={0.4} />
      </mesh>
      <mesh geometry={centerRoofGeo} position={[0, 2.92, -0.85]} castShadow receiveShadow>
        <meshStandardMaterial
          map={roofTex.map}
          normalMap={roofTex.normalMap}
          normalScale={nScale}
          roughness={0.68}
        />
      </mesh>
      <mesh position={[0, 4.82, -0.85]} castShadow>
        <boxGeometry args={[2.35, 0.18, 0.32]} />
        <meshStandardMaterial color={gold} metalness={0.45} roughness={0.32} />
      </mesh>

      {/* Left & Right Flanking Wing Roofs with gold trims */}
      {[-3.75, 3.75].map((rx) => (
        <group key={`wroof-${rx}`} position={[rx, 2.08, -0.65]}>
          <mesh castShadow>
            <boxGeometry args={[3.32, 0.1, 4.52]} />
            <meshStandardMaterial color={gold} metalness={0.35} roughness={0.4} />
          </mesh>
          <mesh geometry={wingRoofGeo} position={[0, 0.05, 0]} castShadow receiveShadow>
            <meshStandardMaterial
              map={roofTex.map}
              normalMap={roofTex.normalMap}
              normalScale={nScale}
              roughness={0.68}
            />
          </mesh>
          <mesh position={[0, 1.44, 0]} castShadow>
            <boxGeometry args={[1.25, 0.14, 0.26]} />
            <meshStandardMaterial color={gold} metalness={0.45} roughness={0.35} />
          </mesh>
        </group>
      ))}

      {/* Protruding Front Entrance Porch Roof with gold trim */}
      <group position={[0, 1.86, 2.15]}>
        <mesh castShadow>
          <boxGeometry args={[3.62, 0.1, 2.82]} />
          <meshStandardMaterial color={gold} metalness={0.35} roughness={0.4} />
        </mesh>
        <mesh geometry={porchRoofGeo} position={[0, 0.05, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            map={roofTex.map}
            normalMap={roofTex.normalMap}
            normalScale={nScale}
            roughness={0.68}
          />
        </mesh>
        <mesh position={[0, 1.34, 0]} castShadow>
          <boxGeometry args={[1.42, 0.14, 0.24]} />
          <meshStandardMaterial color={gold} metalness={0.45} roughness={0.35} />
        </mesh>
      </group>
    </group>
  )
}
