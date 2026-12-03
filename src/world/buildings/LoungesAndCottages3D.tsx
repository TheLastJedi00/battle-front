import { useMemo } from 'react'
import { createChamferedBoxGeometry, createHippedRoofGeometry } from './buildingGeometries'
import {
  getBuildingSurfaceTextures,
  loadBuildingCutoutTexture,
  normalScaleVec,
} from './buildingMaterials'
import type { BuildingModelProps } from './types'
import { dayGlow } from './glow'

/**
 * Scott's House — compact Battle Frontier cottage perched on the northern terrace (+0.85) at (44, 5):
 * Rounded white walls, crimson curved skirt, peach-orange upper roof deck with crimson corner studs,
 * and the original red Frontier door with sky-blue transom window.
 */
export function ScottsHouse3D({ building, normalStrength }: BuildingModelProps) {
  const { palette, textures, w, h } = building

  const wallTex = useMemo(() => getBuildingSurfaceTextures('plaster', palette, false, 2, 1), [palette])
  const roofTex = useMemo(
    () =>
      getBuildingSurfaceTextures(
        'plaster',
        { ...palette, roof: '#f5b878', roofLight: '#ffd29e', roofDark: '#d4874e' },
        true,
        2,
        1.2,
      ),
    [palette],
  )
  const doorTex = useMemo(
    () => (textures.doorUrl ? loadBuildingCutoutTexture(textures.doorUrl) : null),
    [textures.doorUrl],
  )
  const nScale = useMemo(() => normalScaleVec(normalStrength), [normalStrength])

  const bodyW = w - 0.16
  const bodyD = h - 0.28
  const wallH = 1.4
  const frontZ = bodyD / 2

  const bodyGeo = useMemo(() => createChamferedBoxGeometry(bodyW, wallH, bodyD, 0.42), [bodyW, bodyD])
  const skirtGeo = useMemo(
    () => createHippedRoofGeometry(bodyW + 0.18, bodyD + 0.18, bodyW - 0.14, bodyD - 0.22, 0.46),
    [bodyW, bodyD],
  )
  const deckGeo = useMemo(
    () => createChamferedBoxGeometry(bodyW - 0.12, 0.44, bodyD - 0.28, 0.36),
    [bodyW, bodyD],
  )

  const crimson = '#c84242'
  const peach = '#f5b878'

  return (
    <group>
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[bodyW + 0.06, 0.2, bodyD + 0.06]} />
        <meshStandardMaterial color="#b4bfcf" roughness={0.85} />
      </mesh>
      <mesh geometry={bodyGeo} position={[0, 0.16, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          map={wallTex.map}
          normalMap={wallTex.normalMap}
          normalScale={nScale}
          color="#eff2f7"
          roughness={0.8}
        />
      </mesh>
      {/* Original crimson door with sky-blue transom */}
      <group position={[0, 0.72, frontZ + 0.04]}>
        <mesh position={[0, 0.56, 0.05]} castShadow>
          <boxGeometry args={[1.1, 0.12, 0.22]} />
          <meshStandardMaterial color="#525a6e" roughness={0.65} />
        </mesh>
        {doorTex ? (
          <mesh position={[0, -0.02, 0.03]}>
            <planeGeometry args={[0.96, 1.1]} />
            <meshStandardMaterial map={doorTex} roughness={0.65} />
          </mesh>
        ) : (
          <mesh position={[0, -0.02, 0.03]}>
            <planeGeometry args={[0.96, 1.1]} />
            <meshStandardMaterial color={crimson} roughness={0.65} />
          </mesh>
        )}
      </group>
      {/* Small brick chimney on right rear roof */}
      <mesh position={[bodyW * 0.32, wallH + 1.08, -bodyD * 0.22]} castShadow>
        <boxGeometry args={[0.38, 0.55, 0.38]} />
        <meshStandardMaterial color="#b35344" roughness={0.82} />
      </mesh>
      <mesh geometry={skirtGeo} position={[0, wallH + 0.14, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={crimson} roughness={0.66} />
      </mesh>
      <mesh geometry={deckGeo} position={[0, wallH + 0.58, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          map={roofTex.map}
          normalMap={roofTex.normalMap}
          normalScale={nScale}
          color={peach}
          roughness={0.74}
        />
      </mesh>
      {[-bodyW * 0.28, bodyW * 0.28].map((sx) => (
        <mesh key={`sc-s-${sx}`} position={[sx, wallH + 1.05, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.14, 0.08, 8]} />
          <meshStandardMaterial color={crimson} roughness={0.6} />
        </mesh>
      ))}
    </group>
  )
}

/**
 * Battle Frontier Lounges (1-9):
 * Supports all 3 authentic Emerald archetypes:
 * - 'flower-garden' (Lounge 9): low chamfered peach-and-crimson planter border preserving the flower bed inside;
 * - 'wide-door' (Lounges 2, 5): elongated 6x4 Frontier pavilion with red door at doorX & warm wing windows;
 * - compact Frontier cottages (Lounges 1, 3, 4, 6, 7, 8): rounded white pavilion with sky-blue bay door/windows.
 */
export function LoungeCottage3D({ building, normalStrength }: BuildingModelProps) {
  const { palette, textures, w, h, x, doorX, variant } = building
  const doorOffsetX = doorX + 0.5 - (x + w / 2)

  const wallTex = useMemo(
    () => getBuildingSurfaceTextures('plaster', palette, false, Math.max(2, w / 2), 1.2),
    [palette, w],
  )
  const roofTex = useMemo(
    () =>
      getBuildingSurfaceTextures(
        'plaster',
        { ...palette, roof: '#f5b878', roofLight: '#ffd29e', roofDark: '#d4874e' },
        true,
        Math.max(2, w / 2),
        1.5,
      ),
    [palette, w],
  )
  const doorTex = useMemo(
    () => (textures.doorUrl ? loadBuildingCutoutTexture(textures.doorUrl) : null),
    [textures.doorUrl],
  )
  const nScale = useMemo(() => normalScaleVec(normalStrength), [normalStrength])

  const bodyW = Math.max(2.6, w - 0.18)
  const bodyD = Math.max(2.6, h - 0.35)
  const wallH = 1.42
  const frontZ = bodyD / 2

  const bodyGeo = useMemo(() => createChamferedBoxGeometry(bodyW, wallH, bodyD, 0.44), [bodyW, bodyD])
  const skirtGeo = useMemo(
    () => createHippedRoofGeometry(bodyW + 0.2, bodyD + 0.2, bodyW - 0.14, bodyD - 0.24, 0.48),
    [bodyW, bodyD],
  )
  const deckGeo = useMemo(
    () => createChamferedBoxGeometry(bodyW - 0.12, 0.46, bodyD - 0.3, 0.38),
    [bodyW, bodyD],
  )

  const crimson = '#c84242'
  const peach = '#f5b878'

  // Lounge 9 is the iconic raised Battle Frontier flower garden planter — keep center open!
  if (variant === 'flower-garden') {
    const curbH = 0.34
    const thick = 0.32
    return (
      <group>
        {/* Front & back stone-and-peach planter curbs */}
        <mesh position={[0, curbH / 2, h / 2 - thick / 2]} castShadow receiveShadow>
          <boxGeometry args={[w - 0.15, curbH, thick]} />
          <meshStandardMaterial color={peach} roughness={0.78} />
        </mesh>
        <mesh position={[0, curbH / 2, -h / 2 + thick / 2]} castShadow receiveShadow>
          <boxGeometry args={[w - 0.15, curbH, thick]} />
          <meshStandardMaterial color={peach} roughness={0.78} />
        </mesh>
        {/* Left & right planter curbs */}
        <mesh position={[-w / 2 + thick / 2, curbH / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[thick, curbH, h - 0.2]} />
          <meshStandardMaterial color={peach} roughness={0.78} />
        </mesh>
        <mesh position={[w / 2 - thick / 2, curbH / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[thick, curbH, h - 0.2]} />
          <meshStandardMaterial color={peach} roughness={0.78} />
        </mesh>
        {/* Crimson accent stripe along front face */}
        <mesh position={[0, curbH * 0.45, h / 2 + 0.01]}>
          <boxGeometry args={[w - 0.3, 0.1, 0.04]} />
          <meshStandardMaterial color={crimson} roughness={0.68} />
        </mesh>
      </group>
    )
  }

  const isWide = w >= 6
  const studX = Math.max(0.75, bodyW * 0.35)
  const studZ = Math.max(0.65, bodyD * 0.28)

  return (
    <group>
      {/* Clean plinth */}
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[bodyW + 0.06, 0.2, bodyD + 0.06]} />
        <meshStandardMaterial color="#b4bfcf" roughness={0.85} />
      </mesh>

      {/* Rounded white Frontier pavilion body */}
      <mesh geometry={bodyGeo} position={[0, 0.16, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          map={wallTex.map}
          normalMap={wallTex.normalMap}
          normalScale={nScale}
          color="#eff2f7"
          roughness={0.8}
        />
      </mesh>

      {/* Entrance aligned to actual warp doorX */}
      <group position={[doorOffsetX, 0.72, frontZ + 0.04]}>
        <mesh position={[0, 0.56, 0.05]} castShadow>
          <boxGeometry args={[1.1, 0.12, 0.22]} />
          <meshStandardMaterial color="#525a6e" roughness={0.65} />
        </mesh>
        {doorTex ? (
          <mesh position={[0, -0.02, 0.03]}>
            <planeGeometry args={[0.98, 1.12]} />
            <meshStandardMaterial map={doorTex} roughness={0.62} />
          </mesh>
        ) : (
          <mesh position={[0, -0.02, 0.03]}>
            <planeGeometry args={[0.98, 1.12]} />
            <meshBasicMaterial color={dayGlow([0.48, 1.05, 1.65])} toneMapped={false} />
          </mesh>
        )}
      </group>

      {/* Compact lounges: flanking sky-blue angled bay windows beside the center sliding door */}
      {!isWide &&
        [-0.86, 0.86].map((wx) => (
          <group key={`lb-${wx}`} position={[doorOffsetX + wx, 0.78, frontZ + 0.08]}>
            <mesh position={[0, 0.48, 0]}>
              <boxGeometry args={[0.52, 0.12, 0.24]} />
              <meshStandardMaterial color={crimson} roughness={0.68} />
            </mesh>
            <mesh position={[0, -0.48, 0]}>
              <boxGeometry args={[0.52, 0.12, 0.24]} />
              <meshStandardMaterial color={crimson} roughness={0.68} />
            </mesh>
            <mesh position={[0, 0, 0.06]} rotation={[0, wx > 0 ? 0.28 : -0.28, 0]}>
              <boxGeometry args={[0.44, 0.84, 0.08]} />
              <meshBasicMaterial color={dayGlow([0.45, 1.02, 1.62])} toneMapped={false} />
            </mesh>
          </group>
        ))}

      {/* Wide lounges (6x4): warm luminous side windows along the long wall */}
      {isWide &&
        [0.45, 1.75].map((wx) => (
          <group key={`lw-${wx}`} position={[wx, 0.86, frontZ + 0.04]}>
            <mesh>
              <boxGeometry args={[0.95, 0.72, 0.06]} />
              <meshStandardMaterial color="#525a6e" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0, 0.04]}>
              <planeGeometry args={[0.82, 0.58]} />
              <meshBasicMaterial color={dayGlow([1.75, 1.55, 1.0])} toneMapped={false} />
            </mesh>
          </group>
        ))}

      {/* Crimson curved roof skirt + peach upper roof deck + 4 crimson studs */}
      <mesh geometry={skirtGeo} position={[0, wallH + 0.14, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={crimson} roughness={0.66} />
      </mesh>
      <mesh geometry={deckGeo} position={[0, wallH + 0.6, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          map={roofTex.map}
          normalMap={roofTex.normalMap}
          normalScale={nScale}
          color={peach}
          roughness={0.74}
        />
      </mesh>
      {[
        [-studX, -studZ],
        [studX, -studZ],
        [-studX, studZ],
        [studX, studZ],
      ].map(([sx, sz], idx) => (
        <mesh key={`ls-${idx}`} position={[sx, wallH + 1.09, sz]} castShadow>
          <cylinderGeometry args={[0.13, 0.15, 0.09, 8]} />
          <meshStandardMaterial color={crimson} roughness={0.6} />
        </mesh>
      ))}
    </group>
  )
}

/**
 * Artisan Cave Entrances (West B1F at 39,55 & East 1F at 84,7):
 * Rugged low-poly rocky cave portal embedded directly into the natural cliff walls,
 * with a deep shadowed cave opening, stacked flank boulders, and subtle mossy ridge.
 */
export function ArtisanCaveEntrance3D({ building, normalStrength }: BuildingModelProps) {
  const { palette } = building

  const rockTex = useMemo(
    () =>
      getBuildingSurfaceTextures(
        'rock-cliff',
        { ...palette, roof: '#7c624e', roofLight: '#9e8168', roofDark: '#4f3d30', dark: '#291f19' },
        true,
        2,
        2,
      ),
    [palette],
  )
  const nScale = useMemo(() => normalScaleVec(normalStrength), [normalStrength])

  return (
    <group>
      {/* Left & Right jagged cliff pillars framing the cave mouth */}
      {[-0.95, 0.95].map((rx) => (
        <mesh key={`cr-${rx}`} position={[rx, 0.78, 0.1]} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.72, 0]} />
          <meshStandardMaterial
            map={rockTex.map}
            normalMap={rockTex.normalMap}
            normalScale={nScale}
            roughness={0.92}
          />
        </mesh>
      ))}
      {/* Rugged overhead stone lintel arch */}
      <mesh position={[0, 1.52, -0.02]} scale={[1.65, 0.68, 0.92]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.88, 0]} />
        <meshStandardMaterial
          map={rockTex.map}
          normalMap={rockTex.normalMap}
          normalScale={nScale}
          roughness={0.92}
        />
      </mesh>
      {/* Subtle mossy grass cap on top of rock arch */}
      <mesh position={[0, 1.98, -0.05]} scale={[1.35, 0.25, 0.7]}>
        <dodecahedronGeometry args={[0.75, 0]} />
        <meshStandardMaterial color="#4e8a63" roughness={0.88} />
      </mesh>
      {/* Deep dark cave interior opening aligned to warp */}
      <mesh position={[0, 0.68, 0.34]}>
        <boxGeometry args={[1.18, 1.32, 0.45]} />
        <meshStandardMaterial color="#14111c" roughness={0.98} />
      </mesh>
      <mesh position={[0, 1.24, 0.34]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.59, 0.59, 0.45, 10]} />
        <meshStandardMaterial color="#14111c" roughness={0.98} />
      </mesh>
    </group>
  )
}
