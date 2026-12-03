import { useMemo } from 'react'
import {
  createBarrelRoofGeometry,
  createChamferedBoxGeometry,
  createHippedRoofGeometry,
} from './buildingGeometries'
import {
  getBuildingSurfaceTextures,
  loadBuildingCutoutTexture,
  normalScaleVec,
} from './buildingMaterials'
import type { BuildingModelProps } from './types'
import { dayGlow } from './glow'

/**
 * Poke Mart — iconic Hoenn shop at (51, 51):
 * Chamfered pearl-white walls, ribbed sky-blue curved upper barrel dome,
 * royal-blue sloped front fascia with a crisp 3D white Poke Ball emblem,
 * sky-blue sliding door at x=51, and the original "MART" red-lettered sign at x=52.
 */
export function PokeMart3D({ building, normalStrength }: BuildingModelProps) {
  const { palette, textures, w, h, x, doorX } = building
  const doorOffsetX = doorX + 0.5 - (x + w / 2)
  const signOffsetX = doorOffsetX + 1.0

  const wallTex = useMemo(() => getBuildingSurfaceTextures('plaster', palette, false, 2, 1), [palette])
  const roofRibTex = useMemo(
    () =>
      getBuildingSurfaceTextures(
        'metal-ribbed',
        { ...palette, roof: '#5ea8f2', roofLight: '#8ec9ff', roofDark: '#366fb8' },
        true,
        3.5,
        1.5,
      ),
    [palette],
  )
  const doorTex = useMemo(
    () => (textures.doorUrl ? loadBuildingCutoutTexture(textures.doorUrl) : null),
    [textures.doorUrl],
  )
  const signTex = useMemo(
    () => (textures.signUrl ? loadBuildingCutoutTexture(textures.signUrl) : null),
    [textures.signUrl],
  )
  const nScale = useMemo(() => normalScaleVec(normalStrength), [normalStrength])

  const bodyW = w - 0.16
  const bodyD = h - 0.35
  const wallH = 1.42
  const frontZ = bodyD / 2

  const bodyGeo = useMemo(() => createChamferedBoxGeometry(bodyW, wallH, bodyD, 0.4), [bodyW, bodyD])
  const lowerFasciaGeo = useMemo(
    () => createHippedRoofGeometry(bodyW + 0.22, bodyD + 0.22, bodyW - 0.2, bodyD - 0.36, 0.58),
    [bodyW, bodyD],
  )
  const domeGeo = useMemo(
    () => createBarrelRoofGeometry(bodyW - 0.3, bodyD - 0.6, 0.84, 12),
    [bodyW, bodyD],
  )

  const royalBlue = '#4070b5'
  const whiteWall = '#eff2f7'
  const trimGray = '#4c5a70'

  return (
    <group>
      {/* Clean slate base plinth */}
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[bodyW + 0.06, 0.2, bodyD + 0.06]} />
        <meshStandardMaterial color="#8c9cb3" roughness={0.85} />
      </mesh>

      {/* Chamfered white walls */}
      <mesh geometry={bodyGeo} position={[0, 0.16, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          map={wallTex.map}
          normalMap={wallTex.normalMap}
          normalScale={nScale}
          color={whiteWall}
          roughness={0.78}
        />
      </mesh>

      {/* Horizontal eave trim */}
      <mesh position={[0, wallH + 0.16, 0]} castShadow>
        <boxGeometry args={[bodyW + 0.22, 0.14, bodyD + 0.22]} />
        <meshStandardMaterial color={trimGray} roughness={0.55} metalness={0.25} />
      </mesh>

      {/* Royal-blue sloped lower roof fascia */}
      <mesh geometry={lowerFasciaGeo} position={[0, wallH + 0.22, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={royalBlue} roughness={0.6} />
      </mesh>
      <mesh position={[0, wallH + 0.5, frontZ + 0.01]}>
        <boxGeometry args={[bodyW + 0.04, 0.07, 0.08]} />
        <meshStandardMaterial color={trimGray} roughness={0.6} />
      </mesh>

      {/* Ribbed bright sky-blue curved upper roof */}
      <mesh geometry={domeGeo} position={[0, wallH + 0.68, -0.05]} castShadow receiveShadow>
        <meshStandardMaterial
          map={roofRibTex.map}
          normalMap={roofRibTex.normalMap}
          normalScale={nScale}
          roughness={0.54}
        />
      </mesh>

      {/* Iconic White 3D Poke Ball Emblem centered on the royal-blue front fascia */}
      <group position={[0, wallH + 0.53, frontZ + 0.04]} rotation={[-0.38, 0, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.45, 0.45, 0.06, 18]} />
          <meshStandardMaterial color={royalBlue} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0, 0.035]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.39, 0.39, 0.06, 18]} />
          <meshBasicMaterial color={dayGlow([1.35, 1.42, 1.52])} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, 0.07]}>
          <boxGeometry args={[0.8, 0.085, 0.03]} />
          <meshStandardMaterial color={royalBlue} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0, 0.075]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 0.04, 14]} />
          <meshStandardMaterial color={royalBlue} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0, 0.095]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.03, 14]} />
          <meshBasicMaterial color={dayGlow([1.38, 1.46, 1.62])} toneMapped={false} />
        </mesh>
      </group>

      {/* Sky-blue automatic sliding door aligned to (51, 51) */}
      <group position={[doorOffsetX, 0.7, frontZ + 0.03]}>
        <mesh position={[0, 0, -0.01]}>
          <boxGeometry args={[1.04, 1.2, 0.06]} />
          <meshStandardMaterial color={trimGray} roughness={0.65} />
        </mesh>
        {doorTex ? (
          <mesh position={[0, 0, 0.03]}>
            <planeGeometry args={[0.92, 1.08]} />
            <meshStandardMaterial
              map={doorTex}
              emissive="#4fa8f0"
              emissiveIntensity={0.45}
              roughness={0.35}
            />
          </mesh>
        ) : (
          <mesh position={[0, 0, 0.03]}>
            <planeGeometry args={[0.92, 1.08]} />
            <meshBasicMaterial color={dayGlow([0.55, 1.15, 1.7])} toneMapped={false} />
          </mesh>
        )}
      </group>

      {/* Original "MART" red-lettered white sign window on the right side (x=52) */}
      <group position={[signOffsetX, 0.74, frontZ + 0.04]}>
        <mesh position={[0, 0.42, 0.06]} castShadow>
          <boxGeometry args={[0.98, 0.1, 0.16]} />
          <meshStandardMaterial color={trimGray} roughness={0.6} />
        </mesh>
        {signTex ? (
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[0.92, 0.82]} />
            <meshStandardMaterial
              map={signTex}
              emissive="#eef5ff"
              emissiveIntensity={0.38}
              roughness={0.4}
            />
          </mesh>
        ) : (
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[0.92, 0.82]} />
            <meshBasicMaterial color={dayGlow([1.35, 1.4, 1.55])} toneMapped={false} />
          </mesh>
        )}
      </group>

      {/* Chamfered corner side windows */}
      {[-1, 1].map((side) => (
        <mesh
          key={`side-win-${side}`}
          position={[side * (bodyW / 2 - 0.18), 0.78, frontZ - 0.22]}
          rotation={[0, side * (Math.PI / 4), 0]}
        >
          <planeGeometry args={[0.42, 0.78]} />
          <meshBasicMaterial color={dayGlow([1.35, 1.48, 1.65])} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}
