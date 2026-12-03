import { useMemo } from 'react'
import { getBuildingSurfaceTextures, normalScaleVec } from './buildingMaterials'
import type { BuildingModelProps } from './types'

/**
 * Battle Pyramid — monumental stepped golden-peach sandstone ziggurat on the northeast terrace (+0.83) at (114, 14):
 * Faithful to Pokemon Emerald's 6-tier golden-peach sandstone stepped pyramid,
 * colonnaded front temple terrace with 8 sandstone columns, tall stepped central entrance pylon,
 * deep dark labyrinth portal at (114, 14), glowing golden pyramidion apex, and twin flaming braziers.
 */
export function BattlePyramid3D({ building, normalStrength }: BuildingModelProps) {
  const { palette } = building

  const stoneTex = useMemo(
    () =>
      getBuildingSurfaceTextures(
        'stone-block',
        { ...palette, wall: '#ebb071', wallShade: '#c97a57', roofLight: '#ffd299', dark: '#593320' },
        false,
        4,
        2,
      ),
    [palette],
  )
  const nScale = useMemo(() => normalScaleVec(normalStrength), [normalStrength])

  const peachGold = '#f5ba7a'
  const terracotta = '#d97654'
  const darkPortal = '#1b1826'
  const goldApex = '#f5d259'

  // 6 concentric ziggurat tiers ascending from base to apex
  const tiers = [
    { w: 14.5, d: 9.5, h: 0.92, y: 0.46 },
    { w: 12.1, d: 7.9, h: 0.88, y: 1.36 },
    { w: 9.7, d: 6.3, h: 0.85, y: 2.22 },
    { w: 7.4, d: 4.8, h: 0.82, y: 3.06 },
    { w: 5.2, d: 3.4, h: 0.78, y: 3.86 },
    { w: 3.2, d: 2.2, h: 0.74, y: 4.62 },
  ]

  const frontColXs = [-5.4, -4.1, -2.8, -1.5, 1.5, 2.8, 4.1, 5.4]

  return (
    <group>
      {/* 6 Stepped Sandstone Pyramid Tiers with contrasting peach top trim + terracotta risers */}
      {tiers.map((tier, idx) => (
        <group key={`tier-${idx}`} position={[0, tier.y, -0.35]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[tier.w, tier.h, tier.d]} />
            <meshStandardMaterial
              map={stoneTex.map}
              normalMap={stoneTex.normalMap}
              normalScale={nScale}
              color={idx % 2 === 0 ? terracotta : '#e3885f'}
              roughness={0.8}
            />
          </mesh>
          {/* Bright golden-peach top cap / cornice ledge on each step */}
          <mesh position={[0, tier.h / 2 + 0.03, 0]} castShadow receiveShadow>
            <boxGeometry args={[tier.w + 0.08, 0.1, tier.d + 0.08]} />
            <meshStandardMaterial color={peachGold} roughness={0.72} />
          </mesh>
        </group>
      ))}

      {/* Glowing Golden Pyramidion Capstone at the Apex */}
      <mesh position={[0, 5.75, -0.35]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[1.65, 1.45, 4]} />
        <meshStandardMaterial
          color={goldApex}
          emissive="#e0a830"
          emissiveIntensity={0.35}
          metalness={0.35}
          roughness={0.38}
        />
      </mesh>
      <mesh position={[0, 6.55, -0.35]}>
        <octahedronGeometry args={[0.24, 0]} />
        <meshBasicMaterial color={[2.3, 1.85, 0.75]} toneMapped={false} />
      </mesh>

      {/* Grand Front Colonnaded Temple Terrace */}
      <group position={[0, 0, 4.2]}>
        {/* Recessed dark temple corridor behind the 8 columns */}
        <mesh position={[0, 0.75, -0.42]} castShadow>
          <boxGeometry args={[11.6, 1.45, 0.5]} />
          <meshStandardMaterial color="#3c374f" roughness={0.88} />
        </mesh>
        {/* 8 Carved Sandstone Temple Columns */}
        {frontColXs.map((cx) => (
          <group key={`pcol-${cx}`} position={[cx, 0, 0.12]}>
            <mesh position={[0, 0.14, 0]} castShadow>
              <cylinderGeometry args={[0.28, 0.32, 0.28, 8]} />
              <meshStandardMaterial color={peachGold} roughness={0.78} />
            </mesh>
            <mesh position={[0, 0.8, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.19, 0.22, 1.15, 8]} />
              <meshStandardMaterial color={peachGold} roughness={0.74} />
            </mesh>
            <mesh position={[0, 1.42, 0]} castShadow>
              <boxGeometry args={[0.46, 0.16, 0.46]} />
              <meshStandardMaterial color={terracotta} roughness={0.75} />
            </mesh>
          </group>
        ))}
        {/* Flat colonnade entablature slab spanning across all 8 columns */}
        <mesh position={[0, 1.66, -0.1]} castShadow receiveShadow>
          <boxGeometry args={[12.2, 0.34, 1.15]} />
          <meshStandardMaterial color={terracotta} roughness={0.76} />
        </mesh>
        <mesh position={[0, 1.86, -0.1]}>
          <boxGeometry args={[12.35, 0.08, 1.25]} />
          <meshStandardMaterial color={peachGold} roughness={0.7} />
        </mesh>
      </group>

      {/* Tall Stepped Central Monolith / Entrance Pylon above (114, 14) */}
      <group position={[0, 0, 4.35]}>
        <mesh position={[0, 1.25, -0.2]} castShadow receiveShadow>
          <boxGeometry args={[2.7, 2.5, 1.35]} />
          <meshStandardMaterial color={peachGold} roughness={0.72} />
        </mesh>
        <mesh position={[0, 2.35, -0.18]} castShadow receiveShadow>
          <boxGeometry args={[1.65, 1.25, 1.45]} />
          <meshStandardMaterial color="#ffd08f" roughness={0.68} />
        </mesh>
        <mesh position={[0, 1.72, 0.5]} castShadow>
          <boxGeometry args={[2.8, 0.28, 0.22]} />
          <meshStandardMaterial color={terracotta} roughness={0.72} />
        </mesh>

        {/* Deep Dark Labyrinth Portal aligned to warp (114, 14) */}
        <mesh position={[0, 0.78, 0.48]}>
          <boxGeometry args={[1.55, 1.48, 0.14]} />
          <meshStandardMaterial color={darkPortal} roughness={0.95} />
        </mesh>
        {/* Warm sandstone entrance steps */}
        {[0, 1].map((s) => (
          <mesh key={`pstep-${s}`} position={[0, 0.06 + s * 0.06, 0.65 - s * 0.16]} receiveShadow>
            <boxGeometry args={[1.65, 0.12, 0.24]} />
            <meshStandardMaterial color={terracotta} roughness={0.82} />
          </mesh>
        ))}

        {/* Twin Flaming Expedition Braziers flanking the portal */}
        {[-1.12, 1.12].map((bx) => (
          <group key={`torch-${bx}`} position={[bx, 0, 0.62]}>
            <mesh position={[0, 0.52, 0]} castShadow>
              <cylinderGeometry args={[0.18, 0.24, 1.04, 6]} />
              <meshStandardMaterial color={terracotta} roughness={0.8} />
            </mesh>
            <mesh position={[0, 1.1, 0]} castShadow>
              <cylinderGeometry args={[0.26, 0.16, 0.18, 6]} />
              <meshStandardMaterial color="#3b2b20" roughness={0.7} />
            </mesh>
            {/* Glowing fire flame */}
            <mesh position={[0, 1.34, 0]}>
              <coneGeometry args={[0.18, 0.38, 6]} />
              <meshBasicMaterial color={[2.9, 1.45, 0.3]} toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}
