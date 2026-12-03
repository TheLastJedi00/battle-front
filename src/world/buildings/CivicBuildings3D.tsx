import { useMemo } from 'react'
import { createChamferedBoxGeometry, createHippedRoofGeometry } from './buildingGeometries'
import {
  getBuildingSurfaceTextures,
  loadBuildingCutoutTexture,
  normalScaleVec,
} from './buildingMaterials'
import type { BuildingModelProps } from './types'
import { dayGlow } from './glow'

function FrontierTripleRingEmblem({ y, z }: { y: number; z: number }) {
  return (
    <group position={[0, y, z]} rotation={[0.16, 0, 0]}>
      {[
        [0, 0, -0.38, 0.38],
        [-0.35, 0, 0.21, 0.38],
        [0.35, 0, 0.21, 0.38],
      ].map(([ex, ey, ez, er], i) => (
        <group key={`fr-${i}`} position={[ex, ey, ez]}>
          <mesh castShadow>
            <cylinderGeometry args={[er, er, 0.09, 14]} />
            <meshStandardMaterial color="#3c96e8" roughness={0.42} />
          </mesh>
          <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[er * 0.72, 0.06, 6, 14]} />
            <meshBasicMaterial color={dayGlow([1.3, 1.55, 1.85])} toneMapped={false} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.035, 0.02]}>
        <cylinderGeometry args={[0.31, 0.31, 0.1, 14]} />
        <meshBasicMaterial color={dayGlow([1.35, 1.5, 1.7])} toneMapped={false} />
      </mesh>
    </group>
  )
}

/**
 * Ranking Hall — Battle Frontier Records Hall at (91, 12):
 * Faithful to Pokemon Emerald's signature Battle Frontier civic pavilion:
 * Rounded white pillared hall with twin-slit vertical windows, cantilevered peach-orange
 * entrance canopy over a wide dark hall door, crimson curved canopy skirt, peach roof deck
 * with 4 crimson corner studs, and the iconic blue-and-white triple-ring Frontier emblem.
 */
export function RankingHall3D({ building, normalStrength }: BuildingModelProps) {
  const { palette } = building

  const wallTex = useMemo(() => getBuildingSurfaceTextures('plaster', palette, false, 3, 1.2), [palette])
  const roofTex = useMemo(() => getBuildingSurfaceTextures('plaster', palette, true, 3, 1.5), [palette])
  const nScale = useMemo(() => normalScaleVec(normalStrength), [normalStrength])

  const bodyW = 6.6
  const bodyD = 3.55
  const wallH = 1.6
  const frontZ = bodyD / 2

  const bodyGeo = useMemo(() => createChamferedBoxGeometry(bodyW, wallH, bodyD, 0.5), [])
  const skirtGeo = useMemo(
    () => createHippedRoofGeometry(bodyW + 0.22, bodyD + 0.22, bodyW - 0.16, bodyD - 0.24, 0.52),
    [],
  )
  const deckGeo = useMemo(() => createChamferedBoxGeometry(bodyW - 0.12, 0.52, bodyD - 0.32, 0.45), [])

  const crimson = '#c84242'
  const peach = '#f5b878'
  const peachSide = '#de8d5b'
  const whiteWall = '#eff2f7'

  return (
    <group>
      {/* Foundation plinth */}
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[bodyW + 0.08, 0.2, bodyD + 0.08]} />
        <meshStandardMaterial color="#b4bfcf" roughness={0.85} />
      </mesh>

      {/* Rounded white civic body */}
      <mesh geometry={bodyGeo} position={[0, 0.16, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          map={wallTex.map}
          normalMap={wallTex.normalMap}
          normalScale={nScale}
          color={whiteWall}
          roughness={0.8}
        />
      </mesh>

      {/* White vertical pilasters + twin-slit records hall windows */}
      {[-2.85, -1.78, 1.78, 2.85].map((px) => (
        <mesh key={`rh-p-${px}`} position={[px, 0.94, frontZ + 0.05]} castShadow>
          <boxGeometry args={[0.28, 1.52, 0.14]} />
          <meshStandardMaterial color="#e0e7f2" roughness={0.75} />
        </mesh>
      ))}
      {[-2.32, -1.32, 1.32, 2.32].map((wx) => (
        <group key={`rh-w-${wx}`} position={[wx, 1.0, frontZ + 0.03]}>
          <mesh position={[-0.14, 0, 0]}>
            <planeGeometry args={[0.16, 0.56]} />
            <meshBasicMaterial color={dayGlow([1.65, 1.48, 0.95])} toneMapped={false} />
          </mesh>
          <mesh position={[0.14, 0, 0]}>
            <planeGeometry args={[0.16, 0.56]} />
            <meshBasicMaterial color={dayGlow([1.65, 1.48, 0.95])} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Wide dark entrance portal + cantilevered peach-orange canopy at (91, 12) */}
      <mesh position={[0, 0.78, frontZ + 0.02]}>
        <boxGeometry args={[1.45, 1.32, 0.16]} />
        <meshStandardMaterial color="#23202e" roughness={0.92} />
      </mesh>
      {[-0.86, 0.86].map((cx) => (
        <mesh key={`rh-c-${cx}`} position={[cx, 0.78, frontZ + 0.16]} castShadow>
          <boxGeometry args={[0.3, 1.36, 0.34]} />
          <meshStandardMaterial color="#dfe6f0" roughness={0.75} />
        </mesh>
      ))}
      <mesh position={[0, 1.62, frontZ + 0.32]} castShadow receiveShadow>
        <boxGeometry args={[2.15, 0.42, 0.86]} />
        <meshStandardMaterial color={peach} roughness={0.72} />
      </mesh>
      <mesh position={[0, 1.44, frontZ + 0.72]}>
        <boxGeometry args={[2.18, 0.12, 0.1]} />
        <meshStandardMaterial color={crimson} roughness={0.65} />
      </mesh>

      {/* Crimson curved skirt + peach roof deck + 4 studs + Frontier emblem */}
      <mesh geometry={skirtGeo} position={[0, wallH + 0.14, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={crimson} roughness={0.66} />
      </mesh>
      <mesh geometry={deckGeo} position={[0, wallH + 0.64, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          map={roofTex.map}
          normalMap={roofTex.normalMap}
          normalScale={nScale}
          color={peach}
          roughness={0.74}
        />
      </mesh>
      <mesh position={[0, wallH + 1.18, -0.04]} castShadow>
        <boxGeometry args={[1.75, 0.14, bodyD - 0.2]} />
        <meshStandardMaterial color={peachSide} roughness={0.7} />
      </mesh>
      {[
        [-2.5, -1.05],
        [2.5, -1.05],
        [-2.5, 0.9],
        [2.5, 0.9],
      ].map(([sx, sz], i) => (
        <mesh key={`rh-s-${i}`} position={[sx, wallH + 1.19, sz]} castShadow>
          <cylinderGeometry args={[0.14, 0.16, 0.1, 8]} />
          <meshStandardMaterial color={crimson} roughness={0.6} />
        </mesh>
      ))}
      <FrontierTripleRingEmblem y={wallH + 1.28} z={0.42} />
    </group>
  )
}

/**
 * Exchange Service Corner — Battle Points Prize Exchange Pavilion at (66, 28):
 * Faithful to Pokemon Emerald's twin sky-blue display bay windows framed in crimson,
 * red shop door with sky-blue transom window, crimson curved roof skirt,
 * slate-blue tiled hipped roof with a gold coin sign, and striped market awnings.
 */
export function ExchangeCorner3D({ building, normalStrength }: BuildingModelProps) {
  const { palette, textures } = building

  const wallTex = useMemo(() => getBuildingSurfaceTextures('plaster', palette, false, 3, 1.2), [palette])
  const roofTex = useMemo(
    () =>
      getBuildingSurfaceTextures(
        'shingles',
        { ...palette, roof: '#4f7fae', roofLight: '#79a5d1', roofDark: '#2f5580' },
        true,
        1,
        1,
      ),
    [palette],
  )
  const doorTex = useMemo(
    () => (textures.doorUrl ? loadBuildingCutoutTexture(textures.doorUrl) : null),
    [textures.doorUrl],
  )
  const nScale = useMemo(() => normalScaleVec(normalStrength), [normalStrength])

  const bodyW = 6.6
  const bodyD = 3.55
  const wallH = 1.55
  const frontZ = bodyD / 2

  const bodyGeo = useMemo(() => createChamferedBoxGeometry(bodyW, wallH, bodyD, 0.5), [])
  const skirtGeo = useMemo(
    () => createHippedRoofGeometry(bodyW + 0.22, bodyD + 0.22, bodyW - 0.16, bodyD - 0.24, 0.52),
    [],
  )
  const roofGeo = useMemo(
    () => createHippedRoofGeometry(bodyW + 0.1, bodyD - 0.05, bodyW - bodyD, 0.12, 1.05),
    [],
  )

  const crimson = '#c84242'
  const peachSide = '#de8d5b'
  const whiteWall = '#eff2f7'

  return (
    <group>
      {/* Stone plinth */}
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[bodyW + 0.08, 0.2, bodyD + 0.08]} />
        <meshStandardMaterial color="#b4bfcf" roughness={0.85} />
      </mesh>

      {/* Rounded white shop pavilion */}
      <mesh geometry={bodyGeo} position={[0, 0.16, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          map={wallTex.map}
          normalMap={wallTex.normalMap}
          normalScale={nScale}
          color={whiteWall}
          roughness={0.8}
        />
      </mesh>

      {/* Twin angled sky-blue prize display bay windows framed in crimson */}
      {[-1.92, 1.92].map((bx) => (
        <group key={`ec-bay-${bx}`} position={[bx, 0.85, frontZ + 0.14]}>
          <mesh position={[0, 0.52, 0]} castShadow>
            <boxGeometry args={[2.15, 0.14, 0.42]} />
            <meshStandardMaterial color={crimson} roughness={0.66} />
          </mesh>
          <mesh position={[0, -0.54, 0]} castShadow>
            <boxGeometry args={[2.15, 0.14, 0.42]} />
            <meshStandardMaterial color={crimson} roughness={0.66} />
          </mesh>
          <mesh position={[0, 0.62, -0.04]} castShadow>
            <boxGeometry args={[2.22, 0.1, 0.38]} />
            <meshStandardMaterial color={peachSide} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0, 0.18]}>
            <boxGeometry args={[1.68, 0.9, 0.08]} />
            <meshBasicMaterial color={dayGlow([0.45, 1.05, 1.65])} toneMapped={false} />
          </mesh>
          <mesh position={[-0.92, 0, 0.05]} rotation={[0, -0.45, 0]}>
            <boxGeometry args={[0.32, 0.9, 0.08]} />
            <meshBasicMaterial color={dayGlow([0.35, 0.92, 1.52])} toneMapped={false} />
          </mesh>
          <mesh position={[0.92, 0, 0.05]} rotation={[0, 0.45, 0]}>
            <boxGeometry args={[0.32, 0.9, 0.08]} />
            <meshBasicMaterial color={dayGlow([0.35, 0.92, 1.52])} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Crimson shop door with blue transom window aligned to (66, 28) */}
      <group position={[0, 0.72, frontZ + 0.04]}>
        <mesh position={[0, 0.58, 0.06]} castShadow>
          <boxGeometry args={[1.18, 0.14, 0.24]} />
          <meshStandardMaterial color="#525a6e" roughness={0.65} />
        </mesh>
        {doorTex ? (
          <mesh position={[0, -0.02, 0.03]}>
            <planeGeometry args={[1.02, 1.15]} />
            <meshStandardMaterial map={doorTex} roughness={0.65} />
          </mesh>
        ) : (
          <mesh position={[0, -0.02, 0.03]}>
            <planeGeometry args={[1.02, 1.15]} />
            <meshStandardMaterial color={crimson} roughness={0.65} />
          </mesh>
        )}
      </group>

      {/* Crimson eave skirt + slate-blue tiled hipped shop roof with a short ridge
          (distinct from the reception gate's flat peach deck and emblem) */}
      <mesh geometry={skirtGeo} position={[0, wallH + 0.14, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={crimson} roughness={0.66} />
      </mesh>
      <mesh geometry={roofGeo} position={[0, wallH + 0.6, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          map={roofTex.map}
          normalMap={roofTex.normalMap}
          normalScale={nScale}
          roughness={0.7}
        />
      </mesh>
      {/* Gold coin sign on the ridge — "prize exchange" */}
      <mesh position={[0, wallH + 1.5, 0]} castShadow>
        <boxGeometry args={[0.08, 0.4, 0.08]} />
        <meshStandardMaterial color="#525a6e" roughness={0.6} />
      </mesh>
      <mesh position={[0, wallH + 1.85, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.34, 0.34, 0.08, 16]} />
        <meshStandardMaterial color="#e5be54" metalness={0.5} roughness={0.35} />
      </mesh>

      {/* Striped market awnings over the two prize display bays */}
      {[-1.92, 1.92].map((bx) => (
        <group key={`ec-aw-${bx}`} position={[bx, 1.62, frontZ + 0.42]} rotation={[0.55, 0, 0]}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh key={i} position={[-0.95 + i * 0.38, 0, 0]} castShadow>
              <boxGeometry args={[0.38, 0.04, 0.62]} />
              <meshStandardMaterial color={i % 2 ? '#f4efe6' : crimson} roughness={0.8} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}
