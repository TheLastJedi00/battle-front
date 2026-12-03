import { useMemo } from 'react'
import type { PropPlacement } from '../../logic/types'
import { createGableRoofGeometry, createHippedRoofGeometry } from '../buildings/buildingGeometries'
import { getBuildingSurfaceTextures, normalScaleVec } from '../buildings/buildingMaterials'
import { getPropSurfaceTextures } from './propMaterials'
import type { PropGroupProps } from './types'
import { dayGlow } from '../buildings/glow'

function ArchFrontierCrest({ z, rotY = 0 }: { z: number; rotY?: number }) {
  return (
    <group position={[0, 3.22, z]} rotation={[0, rotY, 0]}>
      {[
        [0, 0.24, 0, 0.28],
        [-0.23, -0.14, 0, 0.28],
        [0.23, -0.14, 0, 0.28],
      ].map(([ex, ey, ez, er], i) => (
        <group key={`ac-${i}`} position={[ex, ey, ez]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[er, er, 0.08, 14]} />
            <meshStandardMaterial color="#3c96e8" roughness={0.42} />
          </mesh>
          <mesh position={[0, 0, 0.045]}>
            <torusGeometry args={[er * 0.72, 0.05, 6, 14]} />
            <meshBasicMaterial color={dayGlow([1.35, 1.55, 1.85])} toneMapped={false} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.23, 0.23, 0.08, 14]} />
        <meshBasicMaterial color={dayGlow([1.4, 1.52, 1.7])} toneMapped={false} />
      </mesh>
    </group>
  )
}

function FrontierStoneArch({
  prop,
  terrainRelief,
  normalStrength,
}: {
  prop: PropPlacement
  terrainRelief: number
  normalStrength: number
}) {
  const stoneTex = useMemo(() => getPropSurfaceTextures('archStone', 'stone-block', 2, 2), [])
  const nScale = useMemo(() => normalScaleVec(normalStrength), [normalStrength])

  const cx = prop.x + prop.w / 2
  const cy = prop.baseY * terrainRelief
  const cz = prop.y + prop.h / 2

  // 9 sculpted stone voussoir arch segments forming a wide pass-under semicircular span
  const archBlocks = useMemo(() => {
    const blocks: { x: number; y: number; rotZ: number }[] = []
    const count = 9
    const radius = 2.02
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count
      const angle = Math.PI * (1 - t)
      const x = Math.cos(angle) * radius
      const y = 1.48 + Math.sin(angle) * 1.75
      // Tangent orientation along the elliptical arch curve
      const dx = -Math.sin(angle) * radius
      const dy = Math.cos(angle) * 1.75
      const rotZ = Math.atan2(dy, dx)
      blocks.push({ x, y, rotZ })
    }
    return blocks
  }, [])

  const slateDark = '#4b5a75'
  const iceStone = '#c8d6eb'

  return (
    <group name={prop.id} position={[cx, cy, cz]}>
      {/* Twin Stepped Stone Pedestals anchored directly on the blocked pillar tiles (x = ±2.0) */}
      {[-2.0, 2.0].map((px) => (
        <group key={`ped-${px}`} position={[px, 0, 0]}>
          {/* Wide lower plinth */}
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.12, 0.44, 1.12]} />
            <meshStandardMaterial color={slateDark} roughness={0.82} />
          </mesh>
          {/* Mid stone shaft */}
          <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.92, 0.86, 0.92]} />
            <meshStandardMaterial
              map={stoneTex.map}
              normalMap={stoneTex.normalMap}
              normalScale={nScale}
              roughness={0.78}
            />
          </mesh>
          {/* Recessed dark architectural band */}
          <mesh position={[0, 0.85, 0]}>
            <boxGeometry args={[0.96, 0.16, 0.96]} />
            <meshStandardMaterial color={slateDark} roughness={0.75} />
          </mesh>
          {/* Stepped capital supporting the arch springing */}
          <mesh position={[0, 1.42, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.1, 0.28, 1.06]} />
            <meshStandardMaterial color={iceStone} roughness={0.72} />
          </mesh>
        </group>
      ))}

      {/* Sculpted Stone Arch Voussoirs spanning high OVER the walkway (clearance >= 2.5 units) */}
      {archBlocks.map((b, idx) => (
        <mesh
          key={`vous-${idx}`}
          position={[b.x, b.y, 0]}
          rotation={[0, 0, b.rotZ]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.84, 0.56, 0.82]} />
          <meshStandardMaterial
            map={stoneTex.map}
            normalMap={stoneTex.normalMap}
            normalScale={nScale}
            color={idx === 4 ? '#dde8fa' : iceStone}
            roughness={0.72}
          />
        </mesh>
      ))}

      {/* Raised Keystone Cap at the crown */}
      <mesh position={[0, 3.36, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.18, 0.68, 0.94]} />
        <meshStandardMaterial color="#e4eeff" roughness={0.68} />
      </mesh>

      {/* Iconic Blue-and-White Triple-Ring Battle Frontier Emblem on both South & North faces */}
      <ArchFrontierCrest z={0.48} rotY={0} />
      <ArchFrontierCrest z={-0.48} rotY={Math.PI} />
    </group>
  )
}

function BattleArenaGateArch({
  prop,
  terrainRelief,
  normalStrength,
}: {
  prop: PropPlacement
  terrainRelief: number
  normalStrength: number
}) {
  const roofTex = useMemo(
    () =>
      getBuildingSurfaceTextures(
        'metal-ribbed',
        {
          roof: '#4b536b',
          roofLight: '#6c7691',
          roofDark: '#2c3347',
          wall: '#4b536b',
          wallShade: '#2c3347',
          trim: '#e8bd56',
          accent: '#e8bd56',
          dark: '#1e2436',
        },
        true,
        5,
        1.5,
      ),
    [],
  )
  const woodTex = useMemo(
    () =>
      getBuildingSurfaceTextures(
        'wood-slat',
        {
          roof: '#d6a456',
          roofLight: '#ebd494',
          roofDark: '#9e6f2b',
          wall: '#d6a456',
          wallShade: '#b07f38',
          trim: '#e8bd56',
          accent: '#e8bd56',
          dark: '#6b491c',
        },
        false,
        2,
        2,
      ),
    [],
  )
  const nScale = useMemo(() => normalScaleVec(normalStrength), [normalStrength])

  const lowerRoofGeo = useMemo(() => createHippedRoofGeometry(9.6, 2.7, 7.6, 1.6, 0.72), [])
  const upperGableGeo = useMemo(() => createGableRoofGeometry(7.9, 1.75, 0.82), [])

  const cx = prop.x + prop.w / 2
  const cy = prop.baseY * terrainRelief
  const cz = prop.y + prop.h / 2

  const timber = '#d4a154'
  const darkSlate = '#252b3d'
  const gold = '#e8bd56'

  return (
    <group name={prop.id} position={[cx, cy, cz]}>
      {/* Flanking heavy golden-timber gate pillars anchored on the blocked side tiles (x = ±3.85) */}
      {[-3.85, 3.85].map((px) => (
        <group key={`apil-${px}`} position={[px, 0, 0]}>
          {/* Stone pillar base */}
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.92, 0.44, 1.35]} />
            <meshStandardMaterial color="#8f97a6" roughness={0.85} />
          </mesh>
          {/* Twin front & rear heavy timber posts */}
          {[-0.4, 0.4].map((pz) => (
            <mesh key={pz} position={[0, 1.42, pz]} castShadow receiveShadow>
              <boxGeometry args={[0.38, 2.25, 0.38]} />
              <meshStandardMaterial
                map={woodTex.map}
                normalMap={woodTex.normalMap}
                normalScale={nScale}
                color={timber}
                roughness={0.72}
              />
            </mesh>
          ))}
          {/* Side timber brace connecting twin posts */}
          <mesh position={[0, 1.95, 0]} castShadow>
            <boxGeometry args={[0.32, 0.24, 1.1]} />
            <meshStandardMaterial color={timber} roughness={0.72} />
          </mesh>
        </group>
      ))}

      {/* High overhead Nuki & Kasagi timber lintel beams (clearance >= 2.30 units over corridor!) */}
      <mesh position={[0, 2.38, 0]} castShadow receiveShadow>
        <boxGeometry args={[8.6, 0.26, 0.55]} />
        <meshStandardMaterial
          map={woodTex.map}
          normalMap={woodTex.normalMap}
          normalScale={nScale}
          color={timber}
          roughness={0.72}
        />
      </mesh>
      <mesh position={[0, 2.66, 0]} castShadow receiveShadow>
        <boxGeometry args={[9.0, 0.22, 1.25]} />
        <meshStandardMaterial color={darkSlate} roughness={0.68} />
      </mesh>

      {/* Round Golden Dojo Medallion hanging high over the center passage */}
      <mesh position={[0, 2.32, 0.34]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.34, 0.34, 0.1, 14]} />
        <meshStandardMaterial color={gold} metalness={0.42} roughness={0.34} />
      </mesh>

      {/* Grand Dark Slate-Blue Ribbed Irimoya Dojo Gate Roof matching BattleArena3D */}
      <mesh geometry={lowerRoofGeo} position={[0, 2.75, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          map={roofTex.map}
          normalMap={roofTex.normalMap}
          normalScale={nScale}
          roughness={0.6}
        />
      </mesh>
      <mesh geometry={upperGableGeo} position={[0, 3.44, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          map={roofTex.map}
          normalMap={roofTex.normalMap}
          normalScale={nScale}
          roughness={0.58}
        />
      </mesh>
      {/* Heavy dark ridge beam + golden corner finials */}
      <mesh position={[0, 4.28, 0]} castShadow>
        <boxGeometry args={[8.2, 0.2, 0.32]} />
        <meshStandardMaterial color={darkSlate} roughness={0.55} />
      </mesh>
      {[-4.15, 4.15].map((fx) => (
        <mesh key={`af-${fx}`} position={[fx, 4.34, 0]} castShadow>
          <boxGeometry args={[0.26, 0.3, 0.38]} />
          <meshStandardMaterial color={gold} metalness={0.45} roughness={0.32} />
        </mesh>
      ))}
    </group>
  )
}

export function EntranceArches3D({
  props,
  terrainRelief,
  normalStrength,
}: PropGroupProps) {
  const entranceArches = useMemo(() => props.filter((p) => p.kind === 'entrance-arch'), [props])
  const arenaArches = useMemo(() => props.filter((p) => p.kind === 'arena-arch'), [props])

  return (
    <group name="props-pass-under-arches">
      {entranceArches.map((arch) => (
        <FrontierStoneArch
          key={arch.id}
          prop={arch}
          terrainRelief={terrainRelief}
          normalStrength={normalStrength}
        />
      ))}
      {arenaArches.map((arch) => (
        <BattleArenaGateArch
          key={arch.id}
          prop={arch}
          terrainRelief={terrainRelief}
          normalStrength={normalStrength}
        />
      ))}
    </group>
  )
}
