import { useMemo } from 'react'
import { createGableRoofGeometry, createHippedRoofGeometry } from './buildingGeometries'
import {
  getBuildingSurfaceTextures,
  loadBuildingCutoutTexture,
  normalScaleVec,
} from './buildingMaterials'
import type { BuildingModelProps } from './types'
import { dayGlow } from './glow'

/**
 * Battle Arena — classic Japanese martial arts dojo at (95, 29):
 * Faithful to Pokemon Emerald's steep dark blue-slate ribbed tiled irimoya roof,
 * crisp white plaster walls framed by golden-tan timber posts & crossbeams,
 * warm glowing shoji lattice windows, and recessed wooden dojo entrance with golden crest.
 */
export function BattleArena3D({ building, normalStrength }: BuildingModelProps) {
  const { palette, textures } = building

  const wallTex = useMemo(
    () =>
      getBuildingSurfaceTextures(
        'plaster',
        { ...palette, wall: '#f3f1ec', wallShade: '#d5d9e0', dark: '#545b6b' },
        false,
        3,
        1.5,
      ),
    [palette],
  )
  const roofTex = useMemo(
    () =>
      getBuildingSurfaceTextures(
        'metal-ribbed',
        { ...palette, roof: '#4b536b', roofLight: '#6c7691', roofDark: '#2c3347', dark: '#1e2436' },
        true,
        5,
        2,
      ),
    [palette],
  )
  const woodTex = useMemo(
    () =>
      getBuildingSurfaceTextures(
        'wood-slat',
        { ...palette, wall: '#d6a456', wallShade: '#b07f38', dark: '#6b491c' },
        false,
        2,
        2,
      ),
    [palette],
  )
  const doorTex = useMemo(
    () => (textures.doorUrl ? loadBuildingCutoutTexture(textures.doorUrl) : null),
    [textures.doorUrl],
  )
  const nScale = useMemo(() => normalScaleVec(normalStrength), [normalStrength])

  const bodyW = 8.4
  const bodyD = 4.3
  const wallH = 1.85
  const frontZ = bodyD / 2

  const lowerRoofGeo = useMemo(() => createHippedRoofGeometry(9.6, 5.4, 7.6, 3.6, 1.1), [])
  const upperGableGeo = useMemo(() => createGableRoofGeometry(7.9, 3.7, 1.25), [])

  const timber = '#d4a154'
  const timberDark = '#8f6327'
  const slateBlue = '#3e475e'
  const gold = '#e8bd56'

  const postXs = [-3.95, -2.75, -1.15, 1.15, 2.75, 3.95]

  return (
    <group>
      {/* Stone dojo foundation */}
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <boxGeometry args={[bodyW + 0.3, 0.28, bodyD + 0.3]} />
        <meshStandardMaterial color="#9ea4b0" roughness={0.86} />
      </mesh>

      {/* Main crisp white dojo hall */}
      <mesh position={[0, 0.24 + wallH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[bodyW, wallH, bodyD]} />
        <meshStandardMaterial
          map={wallTex.map}
          normalMap={wallTex.normalMap}
          normalScale={nScale}
          roughness={0.82}
        />
      </mesh>

      {/* Heavy golden-tan vertical timber posts & horizontal beams on facade */}
      {postXs.map((px) => (
        <mesh key={`post-${px}`} position={[px, 0.24 + wallH / 2, frontZ + 0.06]} castShadow receiveShadow>
          <boxGeometry args={[0.3, wallH + 0.06, 0.18]} />
          <meshStandardMaterial
            map={woodTex.map}
            normalMap={woodTex.normalMap}
            normalScale={nScale}
            color={timber}
            roughness={0.74}
          />
        </mesh>
      ))}
      {/* Horizontal top & bottom timber beams */}
      <mesh position={[0, 1.82, frontZ + 0.05]} castShadow>
        <boxGeometry args={[bodyW + 0.24, 0.18, 0.16]} />
        <meshStandardMaterial color={timber} roughness={0.74} />
      </mesh>
      <mesh position={[0, 0.34, frontZ + 0.05]} castShadow>
        <boxGeometry args={[bodyW + 0.24, 0.14, 0.16]} />
        <meshStandardMaterial color={timber} roughness={0.74} />
      </mesh>

      {/* Glowing Shoji lattice grid windows (2 inner wide + 2 outer narrow) */}
      {[
        { x: -1.95, w: 1.05 },
        { x: 1.95, w: 1.05 },
        { x: -3.35, w: 0.72 },
        { x: 3.35, w: 0.72 },
      ].map((win, idx) => (
        <group key={`shoji-${idx}`} position={[win.x, 1.15, frontZ + 0.04]}>
          <mesh>
            <boxGeometry args={[win.w + 0.12, 0.96, 0.06]} />
            <meshStandardMaterial color={timberDark} roughness={0.78} />
          </mesh>
          <mesh position={[0, 0, 0.04]}>
            <planeGeometry args={[win.w, 0.84]} />
            <meshBasicMaterial color={dayGlow([1.95, 1.65, 1.05])} toneMapped={false} />
          </mesh>
          {/* Wooden shoji lattice bars */}
          <mesh position={[0, 0, 0.05]}>
            <boxGeometry args={[win.w, 0.05, 0.02]} />
            <meshStandardMaterial color={timberDark} />
          </mesh>
          <mesh position={[0, 0, 0.05]}>
            <boxGeometry args={[0.05, 0.84, 0.02]} />
            <meshStandardMaterial color={timberDark} />
          </mesh>
        </group>
      ))}

      {/* Recessed Dojo Entrance Gate + Golden Crest at (95, 29) */}
      <group position={[0, 0.96, frontZ + 0.04]}>
        <mesh position={[0, 0.04, -0.02]}>
          <boxGeometry args={[1.9, 1.54, 0.12]} />
          <meshStandardMaterial color={slateBlue} roughness={0.7} />
        </mesh>
        {doorTex ? (
          <mesh position={[0, -0.06, 0.05]}>
            <planeGeometry args={[1.55, 1.32]} />
            <meshStandardMaterial map={doorTex} roughness={0.72} />
          </mesh>
        ) : (
          <mesh position={[0, -0.06, 0.05]}>
            <planeGeometry args={[1.55, 1.32]} />
            <meshStandardMaterial color={timber} roughness={0.75} />
          </mesh>
        )}
        {/* Round golden martial-arts crest mounted above dojo gate */}
        <mesh position={[0, 0.62, 0.1]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 0.08, 12]} />
          <meshStandardMaterial color={gold} metalness={0.38} roughness={0.38} />
        </mesh>
      </group>

      {/* Steep Dark Slate-Blue Ribbed Irimoya Dojo Roof */}
      <mesh position={[0, wallH + 0.24, 0]} castShadow>
        <boxGeometry args={[9.7, 0.16, 5.5]} />
        <meshStandardMaterial color="#252b3d" roughness={0.7} />
      </mesh>
      <mesh geometry={lowerRoofGeo} position={[0, wallH + 0.32, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          map={roofTex.map}
          normalMap={roofTex.normalMap}
          normalScale={nScale}
          roughness={0.62}
        />
      </mesh>
      <mesh geometry={upperGableGeo} position={[0, wallH + 1.38, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          map={roofTex.map}
          normalMap={roofTex.normalMap}
          normalScale={nScale}
          roughness={0.6}
        />
      </mesh>
      {/* Heavy dark roof ridge beam + golden finial caps */}
      <mesh position={[0, wallH + 2.66, 0]} castShadow>
        <boxGeometry args={[8.15, 0.22, 0.36]} />
        <meshStandardMaterial color="#252b3d" roughness={0.58} />
      </mesh>
      {[-4.12, 4.12].map((fx) => (
        <mesh key={`fin-${fx}`} position={[fx, wallH + 2.74, 0]} castShadow>
          <boxGeometry args={[0.28, 0.34, 0.42]} />
          <meshStandardMaterial color={gold} metalness={0.42} roughness={0.35} />
        </mesh>
      ))}
    </group>
  )
}
