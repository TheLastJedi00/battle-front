import { useMemo } from 'react'
import * as THREE from 'three'
import {
  getBuildingSurfaceTextures,
  loadBuildingCutoutTexture,
  normalScaleVec,
} from './buildingMaterials'
import type { BuildingModelProps } from './types'

function createPedimentGeometry(width: number, height: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape()
  shape.moveTo(-width / 2, 0)
  shape.lineTo(width / 2, 0)
  shape.lineTo(0, height)
  shape.closePath()

  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
  geo.translate(0, 0, -depth / 2)
  return geo
}

/**
 * Reception Gate — monumental harbor entrance linking S.S. Tidal pier (26,65) to the main plaza (26,61).
 */
export function ReceptionGate3D({ building, normalStrength }: BuildingModelProps) {
  const { palette, textures } = building

  const wallTex = useMemo(() => getBuildingSurfaceTextures('plaster', palette, false, 4, 1.5), [palette])
  const roofTex = useMemo(() => getBuildingSurfaceTextures('shingles', palette, true, 5, 2.5), [palette])
  const stoneTex = useMemo(() => getBuildingSurfaceTextures('stone-block', palette, false, 4, 1), [palette])
  const doorTex = useMemo(
    () => (textures.doorUrl ? loadBuildingCutoutTexture(textures.doorUrl) : null),
    [textures.doorUrl],
  )
  const signTex = useMemo(
    () => (textures.signUrl ? loadBuildingCutoutTexture(textures.signUrl) : null),
    [textures.signUrl],
  )
  const nScale = useMemo(() => normalScaleVec(normalStrength), [normalStrength])

  const pedimentGeo = useMemo(() => createPedimentGeometry(3.4, 1.05, 0.7), [])

  const bodyW = 8.6
  const bodyD = 3.9
  const baseH = 0.35
  const wallH = 1.75
  const roofY = baseH + wallH
  const frontZ = bodyD / 2

  return (
    <group>
      {/* Stone plinth / foundation */}
      <mesh position={[0, baseH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[bodyW + 0.16, baseH, bodyD + 0.16]} />
        <meshStandardMaterial
          map={stoneTex.map}
          normalMap={stoneTex.normalMap}
          normalScale={nScale}
          color={palette.wallShade}
          roughness={0.88}
        />
      </mesh>

      {/* Main cream stone hall */}
      <mesh position={[0, baseH + wallH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[bodyW, wallH, bodyD]} />
        <meshStandardMaterial
          map={wallTex.map}
          normalMap={wallTex.normalMap}
          normalScale={nScale}
          roughness={0.84}
        />
      </mesh>

      {/* Corner & flanking pilasters */}
      {[-4.22, -1.65, 1.65, 4.22].map((px) => (
        <mesh key={`pf-${px}`} position={[px, baseH + wallH / 2, frontZ + 0.04]} castShadow receiveShadow>
          <boxGeometry args={[0.32, wallH + 0.08, 0.24]} />
          <meshStandardMaterial color={palette.wall} roughness={0.78} />
        </mesh>
      ))}
      {[-4.22, 4.22].map((px) => (
        <mesh key={`pb-${px}`} position={[px, baseH + wallH / 2, -frontZ - 0.04]} castShadow receiveShadow>
          <boxGeometry args={[0.32, wallH + 0.08, 0.24]} />
          <meshStandardMaterial color={palette.wall} roughness={0.78} />
        </mesh>
      ))}

      {/* Cornice trim band under roof */}
      <mesh position={[0, roofY + 0.07, 0]} castShadow receiveShadow>
        <boxGeometry args={[bodyW + 0.45, 0.16, bodyD + 0.45]} />
        <meshStandardMaterial color={palette.trim} roughness={0.62} metalness={0.18} />
      </mesh>

      {/* Hipped trapezoidal slate-blue roof (4-sided frustum rotated 45 deg & scaled) */}
      <mesh
        position={[0, roofY + 0.78, 0]}
        rotation={[0, Math.PI / 4, 0]}
        scale={[bodyW * 0.74, 1, bodyD * 0.78]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[0.56, 1.0, 1.32, 4]} />
        <meshStandardMaterial
          map={roofTex.map}
          normalMap={roofTex.normalMap}
          normalScale={nScale}
          roughness={0.72}
        />
      </mesh>

      {/* Roof crest gold trim rail */}
      <mesh position={[0, roofY + 1.46, 0]} castShadow>
        <boxGeometry args={[bodyW * 0.56, 0.1, bodyD * 0.46]} />
        <meshStandardMaterial color={palette.trim} roughness={0.5} metalness={0.3} />
      </mesh>

      {/* Central triangular pediment over south entrance */}
      <mesh geometry={pedimentGeo} position={[0, roofY + 0.14, frontZ + 0.26]} castShadow receiveShadow>
        <meshStandardMaterial color={palette.roof} roughness={0.72} />
      </mesh>
      {/* Pediment inner cream tympanum */}
      <mesh
        geometry={pedimentGeo}
        position={[0, roofY + 0.18, frontZ + 0.54]}
        scale={[0.8, 0.78, 0.28]}
      >
        <meshStandardMaterial color={palette.wall} roughness={0.8} />
      </mesh>
      {/* Frontier crest / original sign cutout */}
      {signTex && (
        <mesh position={[0, roofY + 0.52, frontZ + 0.65]}>
          <planeGeometry args={[1.3, 0.56]} />
          <meshStandardMaterial map={signTex} roughness={0.65} />
        </mesh>
      )}

      {/* South Portico canopy + columns (over warp 26,65) */}
      <mesh position={[0, roofY - 0.05, frontZ + 0.42]} castShadow receiveShadow>
        <boxGeometry args={[3.3, 0.22, 0.85]} />
        <meshStandardMaterial color={palette.roofDark} roughness={0.7} />
      </mesh>
      {[-1.3, 1.3].map((cx) => (
        <group key={`col-s-${cx}`} position={[cx, 0, frontZ + 0.65]}>
          <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.38, 0.32, 0.38]} />
            <meshStandardMaterial color={palette.wallShade} roughness={0.85} />
          </mesh>
          <mesh position={[0, 1.12, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.14, 0.16, 1.72, 8]} />
            <meshStandardMaterial color={palette.wall} roughness={0.75} />
          </mesh>
          {/* Warm column sconce lamp */}
          <mesh position={[0, 1.55, 0.17]}>
            <boxGeometry args={[0.14, 0.2, 0.1]} />
            <meshBasicMaterial color={[2.3, 1.9, 1.1]} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* North Portico canopy + columns (over warp 26,61) */}
      <mesh position={[0, roofY - 0.05, -frontZ - 0.38]} castShadow receiveShadow>
        <boxGeometry args={[3.1, 0.2, 0.78]} />
        <meshStandardMaterial color={palette.roofDark} roughness={0.7} />
      </mesh>
      {[-1.25, 1.25].map((cx) => (
        <mesh key={`col-n-${cx}`} position={[cx, 1.05, -frontZ - 0.56]} castShadow receiveShadow>
          <cylinderGeometry args={[0.14, 0.15, 1.9, 8]} />
          <meshStandardMaterial color={palette.wall} roughness={0.75} />
        </mesh>
      ))}

      {/* Original pokeemerald double doors (south & north) */}
      {doorTex && (
        <>
          <mesh position={[0, 0.92, frontZ + 0.03]}>
            <planeGeometry args={[1.9, 1.5]} />
            <meshStandardMaterial map={doorTex} roughness={0.68} />
          </mesh>
          <mesh position={[0, 0.92, -frontZ - 0.03]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[1.9, 1.5]} />
            <meshStandardMaterial map={doorTex} roughness={0.68} />
          </mesh>
        </>
      )}

      {/* Frontier banners flanking south portico */}
      {[-1.95, 1.95].map((bx) => (
        <group key={`flag-${bx}`} position={[bx, 1.55, frontZ + 0.14]}>
          <mesh position={[0, 0.42, 0]}>
            <boxGeometry args={[0.48, 0.06, 0.06]} />
            <meshStandardMaterial color={palette.trim} metalness={0.35} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0, 0.02]} castShadow>
            <boxGeometry args={[0.38, 0.82, 0.04]} />
            <meshStandardMaterial color={palette.accent} roughness={0.75} />
          </mesh>
          <mesh position={[0, -0.04, 0.045]}>
            <boxGeometry args={[0.18, 0.32, 0.02]} />
            <meshStandardMaterial color={palette.trim} roughness={0.6} />
          </mesh>
        </group>
      ))}

      {/* 4 Illuminated front windows (2 left wing, 2 right wing) */}
      {[-3.45, -2.55, 2.55, 3.45].map((wx) => (
        <group key={`win-${wx}`} position={[wx, 1.22, frontZ + 0.03]}>
          <mesh position={[0, 0, -0.01]}>
            <boxGeometry args={[0.64, 0.88, 0.06]} />
            <meshStandardMaterial color={palette.dark} roughness={0.8} />
          </mesh>
          <mesh position={[0, 0, 0.03]}>
            <planeGeometry args={[0.5, 0.72]} />
            <meshBasicMaterial color={[2.2, 1.85, 1.1]} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
