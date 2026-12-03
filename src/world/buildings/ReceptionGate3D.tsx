import { useMemo } from 'react'
import { createChamferedBoxGeometry, createHippedRoofGeometry } from './buildingGeometries'
import { getBuildingSurfaceTextures, normalScaleVec } from './buildingMaterials'
import type { BuildingModelProps } from './types'
import { dayGlow } from './glow'

/**
 * Reception Gate — authentic Pokemon Emerald Battle Frontier harbor entrance:
 * Rounded peach-orange upper roof deck with 4 crimson studs, crimson curved canopy skirt,
 * iconic blue-and-white triple-ring Frontier emblem, white rounded corner walls,
 * faceted sky-blue bay windows framed in crimson, and central red entrance arch over (26,65)/(26,61).
 */
export function ReceptionGate3D({ building, normalStrength }: BuildingModelProps) {
  const { palette } = building

  const wallTex = useMemo(() => getBuildingSurfaceTextures('plaster', palette, false, 3, 1.5), [palette])
  const roofTex = useMemo(() => getBuildingSurfaceTextures('plaster', palette, true, 3, 2), [palette])
  const nScale = useMemo(() => normalScaleVec(normalStrength), [normalStrength])

  const bodyW = 6.7
  const bodyD = 4.2
  const wallH = 1.65
  const frontZ = bodyD / 2

  const bodyGeo = useMemo(() => createChamferedBoxGeometry(bodyW, wallH, bodyD, 0.55), [])
  const skirtGeo = useMemo(() => createHippedRoofGeometry(bodyW + 0.25, bodyD + 0.25, bodyW - 0.15, bodyD - 0.25, 0.58), [])
  const deckGeo = useMemo(() => createChamferedBoxGeometry(bodyW - 0.1, 0.62, bodyD - 0.3, 0.52), [])

  const crimson = '#c84242'
  const peach = '#f6b87a'
  const peachSide = '#df8d5c'
  const whiteWall = '#eff2f7'
  const darkSlate = '#343e52'

  return (
    <group>
      {/* Ground stone plinth */}
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[bodyW + 0.1, 0.24, bodyD + 0.1]} />
        <meshStandardMaterial color={palette.wallShade} roughness={0.86} />
      </mesh>

      {/* Rounded white main pavilion body */}
      <mesh geometry={bodyGeo} position={[0, 0.18, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          map={wallTex.map}
          normalMap={wallTex.normalMap}
          normalScale={nScale}
          color={whiteWall}
          roughness={0.8}
        />
      </mesh>

      {/* Dark recessed entrance archway (south & north) */}
      <mesh position={[0, 0.85, frontZ - 0.04]} castShadow>
        <boxGeometry args={[1.65, 1.45, 0.22]} />
        <meshStandardMaterial color="#181e2b" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.85, -frontZ + 0.04]} castShadow>
        <boxGeometry args={[1.65, 1.45, 0.22]} />
        <meshStandardMaterial color="#181e2b" roughness={0.95} />
      </mesh>

      {/* Rounded white columns framing the central entrance arch (south & north) */}
      {[-0.95, 0.95].map((cx) => (
        <group key={`arch-col-${cx}`}>
          <mesh position={[cx, 0.95, frontZ + 0.06]} castShadow receiveShadow>
            <cylinderGeometry args={[0.2, 0.22, 1.72, 10]} />
            <meshStandardMaterial color={whiteWall} roughness={0.74} />
          </mesh>
          <mesh position={[cx, 0.95, -frontZ - 0.06]} castShadow receiveShadow>
            <cylinderGeometry args={[0.2, 0.22, 1.72, 10]} />
            <meshStandardMaterial color={whiteWall} roughness={0.74} />
          </mesh>
        </group>
      ))}

      {/* Twin faceted sky-blue bay windows framed in crimson (left & right of south entrance) */}
      {[-2.15, 2.15].map((bx) => (
        <group key={`bay-${bx}`} position={[bx, 0.92, frontZ + 0.16]}>
          {/* Top & bottom crimson bay sills */}
          <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.85, 0.16, 0.44]} />
            <meshStandardMaterial color={crimson} roughness={0.68} />
          </mesh>
          <mesh position={[0, -0.58, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.85, 0.16, 0.44]} />
            <meshStandardMaterial color={crimson} roughness={0.68} />
          </mesh>
          {/* Peach angled top hood over bay window */}
          <mesh position={[0, 0.68, -0.05]} castShadow>
            <boxGeometry args={[1.92, 0.12, 0.42]} />
            <meshStandardMaterial color={peachSide} roughness={0.72} />
          </mesh>
          {/* Glowing sky-blue glass front & angled sides */}
          <mesh position={[0, 0, 0.18]}>
            <boxGeometry args={[1.38, 0.96, 0.08]} />
            <meshBasicMaterial color={dayGlow([0.45, 1.05, 1.65])} toneMapped={false} />
          </mesh>
          <mesh position={[-0.78, 0, 0.06]} rotation={[0, -0.45, 0]}>
            <boxGeometry args={[0.36, 0.96, 0.08]} />
            <meshBasicMaterial color={dayGlow([0.35, 0.9, 1.5])} toneMapped={false} />
          </mesh>
          <mesh position={[0.78, 0, 0.06]} rotation={[0, 0.45, 0]}>
            <boxGeometry args={[0.36, 0.96, 0.08]} />
            <meshBasicMaterial color={dayGlow([0.35, 0.9, 1.5])} toneMapped={false} />
          </mesh>
          {/* Vertical dark mullions */}
          {[-0.68, 0.68].map((mx) => (
            <mesh key={mx} position={[mx, 0, 0.19]}>
              <boxGeometry args={[0.07, 1.0, 0.1]} />
              <meshStandardMaterial color={darkSlate} roughness={0.7} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Central projecting crimson-and-peach oval canopy over south entrance */}
      <group position={[0, 1.72, frontZ + 0.46]}>
        <mesh castShadow receiveShadow scale={[1.15, 0.24, 0.68]}>
          <cylinderGeometry args={[1.0, 1.08, 1, 14]} />
          <meshStandardMaterial color={crimson} roughness={0.66} />
        </mesh>
        <mesh position={[0, 0.12, 0]} scale={[1.05, 0.1, 0.58]}>
          <cylinderGeometry args={[0.96, 1.0, 1, 14]} />
          <meshStandardMaterial color={peach} roughness={0.72} />
        </mesh>
      </group>

      {/* Crimson curved canopy skirt wrapping the pavilion */}
      <mesh geometry={skirtGeo} position={[0, wallH + 0.16, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={crimson} roughness={0.66} />
      </mesh>
      {/* Thin gold/peach pinstripe around crimson skirt */}
      <mesh position={[0, wallH + 0.34, 0]}>
        <boxGeometry args={[bodyW + 0.22, 0.06, bodyD + 0.22]} />
        <meshStandardMaterial color={peach} roughness={0.65} />
      </mesh>

      {/* Upper rounded peach-orange roof deck */}
      <mesh geometry={deckGeo} position={[0, wallH + 0.72, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          map={roofTex.map}
          normalMap={roofTex.normalMap}
          normalScale={nScale}
          color={peach}
          roughness={0.75}
        />
      </mesh>

      {/* Raised central ribbed runner down the middle of the roof deck */}
      <mesh position={[0, wallH + 1.38, -0.05]} castShadow receiveShadow>
        <boxGeometry args={[1.95, 0.16, bodyD - 0.18]} />
        <meshStandardMaterial color={peachSide} roughness={0.72} />
      </mesh>

      {/* 4 iconic crimson corner studs on the peach roof deck */}
      {[
        [-2.55, -1.35],
        [2.55, -1.35],
        [-2.55, 1.15],
        [2.55, 1.15],
      ].map(([sx, sz], idx) => (
        <mesh key={`stud-${idx}`} position={[sx, wallH + 1.37, sz]} castShadow>
          <cylinderGeometry args={[0.16, 0.18, 0.12, 8]} />
          <meshStandardMaterial color={crimson} roughness={0.6} />
        </mesh>
      ))}

      {/* Iconic Blue-and-White Triple-Ring Battle Frontier Emblem on front roof center */}
      <group position={[0, wallH + 1.49, 0.55]} rotation={[0.16, 0, 0]}>
        {[
          [0, 0, -0.44, 0.44],
          [-0.4, 0, 0.24, 0.44],
          [0.4, 0, 0.24, 0.44],
        ].map(([ex, ey, ez, er], i) => (
          <group key={`ring-${i}`} position={[ex, ey, ez]}>
            <mesh castShadow>
              <cylinderGeometry args={[er, er, 0.1, 16]} />
              <meshStandardMaterial color="#3c96e8" roughness={0.42} />
            </mesh>
            <mesh position={[0, 0.055, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[er * 0.72, 0.065, 6, 16]} />
              <meshBasicMaterial color={dayGlow([1.3, 1.55, 1.85])} toneMapped={false} />
            </mesh>
            <mesh position={[0, 0.06, 0]}>
              <cylinderGeometry args={[er * 0.24, er * 0.24, 0.04, 12]} />
              <meshStandardMaterial color="#3c96e8" roughness={0.4} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.04, 0.02]}>
          <cylinderGeometry args={[0.36, 0.36, 0.12, 16]} />
          <meshBasicMaterial color={dayGlow([1.35, 1.5, 1.7])} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}
