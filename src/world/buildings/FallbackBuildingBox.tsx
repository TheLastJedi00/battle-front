import { useMemo } from 'react'
import {
  getBuildingSurfaceTextures,
  loadBuildingCutoutTexture,
  normalScaleVec,
} from './buildingMaterials'
import type { BuildingModelProps } from './types'

export function FallbackBuildingBox({ building, normalStrength }: BuildingModelProps) {
  const { w, h, palette, textures, doorX, x } = building
  const wallH = Math.min(2.4, Math.max(1.5, h * 0.4))
  const roofH = Math.min(1.2, Math.max(0.7, h * 0.22))
  const doorOffsetX = doorX + 0.5 - (x + w / 2)

  const wallTex = useMemo(
    () => getBuildingSurfaceTextures('plaster', palette, false, Math.max(1, w / 2), 1),
    [palette, w],
  )
  const roofTex = useMemo(
    () => getBuildingSurfaceTextures('shingles', palette, true, Math.max(1, w / 2), Math.max(1, h / 2)),
    [palette, w, h],
  )
  const doorTex = useMemo(
    () => (textures.doorUrl ? loadBuildingCutoutTexture(textures.doorUrl) : null),
    [textures.doorUrl],
  )
  const nScale = useMemo(() => normalScaleVec(normalStrength), [normalStrength])

  return (
    <group>
      <mesh position={[0, wallH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w - 0.15, wallH, h - 0.2]} />
        <meshStandardMaterial
          map={wallTex.map}
          normalMap={wallTex.normalMap}
          normalScale={nScale}
          roughness={0.85}
        />
      </mesh>
      <mesh position={[0, wallH + roofH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w + 0.15, roofH, h + 0.1]} />
        <meshStandardMaterial
          map={roofTex.map}
          normalMap={roofTex.normalMap}
          normalScale={nScale}
          roughness={0.78}
        />
      </mesh>
      {doorTex && (
        <mesh position={[doorOffsetX, 0.72, (h - 0.2) / 2 + 0.02]}>
          <planeGeometry args={[1.2, 1.4]} />
          <meshStandardMaterial map={doorTex} roughness={0.7} />
        </mesh>
      )}
    </group>
  )
}
