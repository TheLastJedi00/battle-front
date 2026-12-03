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
 * Pokemon Center — iconic Hoenn healing hub at (59, 51):
 * Chamfered pearl-white walls, ribbed warm terracotta-salmon curved upper dome,
 * crimson sloped front fascia with a crisp 3D white Poke Ball emblem,
 * sky-blue sliding door at x=59, and the original "P.C" sign window at x=60.
 */
export function PokemonCenter3D({ building, normalStrength }: BuildingModelProps) {
  const { palette, textures, w, h, x, doorX } = building
  const doorOffsetX = doorX + 0.5 - (x + w / 2)
  const signOffsetX = doorOffsetX + 1.0

  const wallTex = useMemo(() => getBuildingSurfaceTextures('plaster', palette, false, 2, 1), [palette])
  const roofRibTex = useMemo(
    () =>
      getBuildingSurfaceTextures(
        'metal-ribbed',
        { ...palette, roof: '#f09460', roofLight: '#fcc088', roofDark: '#c95a3e' },
        true,
        3,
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
  const wallH = 1.48
  const frontZ = bodyD / 2

  const bodyGeo = useMemo(() => createChamferedBoxGeometry(bodyW, wallH, bodyD, 0.42), [bodyW, bodyD])
  const lowerFasciaGeo = useMemo(
    () => createHippedRoofGeometry(bodyW + 0.22, bodyD + 0.22, bodyW - 0.2, bodyD - 0.38, 0.62),
    [bodyW, bodyD],
  )
  const domeGeo = useMemo(
    () => createBarrelRoofGeometry(bodyW - 0.35, bodyD - 0.65, 0.88, 12),
    [bodyW, bodyD],
  )
  const centralCrownGeo = useMemo(
    () => createBarrelRoofGeometry(1.75, bodyD - 0.48, 1.06, 12),
    [bodyD],
  )

  const crimson = '#d43d44'
  const whiteWall = '#eff2f7'
  const trimGray = '#525d70'

  return (
    <group>
      {/* Clean slate base plinth */}
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[bodyW + 0.06, 0.2, bodyD + 0.06]} />
        <meshStandardMaterial color="#8f9db0" roughness={0.85} />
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

      {/* Horizontal metallic eave trim band */}
      <mesh position={[0, wallH + 0.16, 0]} castShadow>
        <boxGeometry args={[bodyW + 0.22, 0.14, bodyD + 0.22]} />
        <meshStandardMaterial color={trimGray} roughness={0.55} metalness={0.25} />
      </mesh>

      {/* Crimson sloped lower roof fascia */}
      <mesh geometry={lowerFasciaGeo} position={[0, wallH + 0.22, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={crimson} roughness={0.62} />
      </mesh>
      {/* Subtle dark mid-stripe across the crimson fascia */}
      <mesh position={[0, wallH + 0.52, frontZ + 0.01]}>
        <boxGeometry args={[bodyW + 0.04, 0.07, 0.08]} />
        <meshStandardMaterial color={trimGray} roughness={0.6} />
      </mesh>

      {/* Ribbed warm salmon-orange curved upper barrel roof + raised central dome */}
      <mesh geometry={domeGeo} position={[0, wallH + 0.72, -0.06]} castShadow receiveShadow>
        <meshStandardMaterial
          map={roofRibTex.map}
          normalMap={roofRibTex.normalMap}
          normalScale={nScale}
          roughness={0.58}
        />
      </mesh>
      <mesh geometry={centralCrownGeo} position={[0, wallH + 0.72, -0.04]} castShadow receiveShadow>
        <meshStandardMaterial
          map={roofRibTex.map}
          normalMap={roofRibTex.normalMap}
          normalScale={nScale}
          roughness={0.54}
        />
      </mesh>

      {/* Iconic White 3D Poke Ball Emblem centered on the crimson front fascia */}
      <group position={[0, wallH + 0.56, frontZ + 0.04]} rotation={[-0.38, 0, 0]}>
        {/* Outer dark-red ring accent */}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.48, 0.48, 0.06, 18]} />
          <meshStandardMaterial color={crimson} roughness={0.55} />
        </mesh>
        {/* White Poke Ball circle */}
        <mesh position={[0, 0, 0.035]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.42, 0.42, 0.06, 18]} />
          <meshBasicMaterial color={dayGlow([1.35, 1.4, 1.45])} toneMapped={false} />
        </mesh>
        {/* Horizontal crimson equator stripe */}
        <mesh position={[0, 0, 0.07]}>
          <boxGeometry args={[0.86, 0.09, 0.03]} />
          <meshStandardMaterial color={crimson} roughness={0.55} />
        </mesh>
        {/* Center red ring + white glowing button */}
        <mesh position={[0, 0, 0.075]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.17, 0.17, 0.04, 14]} />
          <meshStandardMaterial color={crimson} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0, 0.095]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.11, 0.11, 0.03, 14]} />
          <meshBasicMaterial color={dayGlow([1.4, 1.48, 1.6])} toneMapped={false} />
        </mesh>
      </group>

      {/* Sky-blue automatic sliding door aligned to (59, 51) */}
      <group position={[doorOffsetX, 0.72, frontZ + 0.03]}>
        <mesh position={[0, 0, -0.01]}>
          <boxGeometry args={[1.04, 1.24, 0.06]} />
          <meshStandardMaterial color={trimGray} roughness={0.65} />
        </mesh>
        {doorTex ? (
          <mesh position={[0, 0, 0.03]}>
            <planeGeometry args={[0.92, 1.12]} />
            <meshStandardMaterial
              map={doorTex}
              emissive="#4fa8f0"
              emissiveIntensity={0.45}
              roughness={0.35}
            />
          </mesh>
        ) : (
          <mesh position={[0, 0, 0.03]}>
            <planeGeometry args={[0.92, 1.12]} />
            <meshBasicMaterial color={dayGlow([0.55, 1.15, 1.7])} toneMapped={false} />
          </mesh>
        )}
      </group>

      {/* Original "P.C" sign window on the right side (x=60) */}
      <group position={[signOffsetX, 0.76, frontZ + 0.04]}>
        <mesh position={[0, 0.44, 0.06]} castShadow>
          <boxGeometry args={[0.98, 0.1, 0.16]} />
          <meshStandardMaterial color={trimGray} roughness={0.6} />
        </mesh>
        {signTex ? (
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[0.92, 0.84]} />
            <meshStandardMaterial
              map={signTex}
              emissive="#ffece0"
              emissiveIntensity={0.35}
              roughness={0.4}
            />
          </mesh>
        ) : (
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[0.92, 0.84]} />
            <meshBasicMaterial color={dayGlow([1.4, 1.3, 1.2])} toneMapped={false} />
          </mesh>
        )}
      </group>

      {/* Warm chamfered corner side windows */}
      {[-1, 1].map((side) => (
        <mesh
          key={`side-win-${side}`}
          position={[side * (bodyW / 2 - 0.18), 0.82, frontZ - 0.22]}
          rotation={[0, side * (Math.PI / 4), 0]}
        >
          <planeGeometry args={[0.42, 0.82]} />
          <meshBasicMaterial color={dayGlow([1.55, 1.48, 1.3])} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}
