import { useMemo } from 'react'
import * as THREE from 'three'
import type { BuildingPalette, MapData } from '../../logic/types'
import { getBuildingSurfaceTextures } from '../buildings/buildingMaterials'
import { BattleDomeProps3D } from './BattleDomeProps3D'
import { BattleTowerProps3D } from './BattleTowerProps3D'

const INTERIOR_WALL_PALETTE: BuildingPalette = {
  roof: '#2d4766',
  roofLight: '#496e94',
  roofDark: '#1b2d42',
  wall: '#d8e2ec',
  wallShade: '#b4c5d6',
  trim: '#e4be5c',
  accent: '#3e7ec4',
  dark: '#25374c',
}

type InteriorSceneProps = {
  map: MapData
}

export function InteriorScene({ map }: InteriorSceneProps) {
  const wallHeight = 2.6
  const wallThickness = 0.45

  const northWallTex = useMemo(
    () =>
      getBuildingSurfaceTextures(
        'stone-block',
        INTERIOR_WALL_PALETTE,
        false,
        Math.max(2, Math.round(map.width / 2)),
        1.5,
      ),
    [map.width],
  )

  const sideWallTex = useMemo(
    () =>
      getBuildingSurfaceTextures(
        'plaster',
        INTERIOR_WALL_PALETTE,
        false,
        Math.max(2, Math.round(map.height / 2)),
        1.5,
      ),
    [map.height],
  )

  const centerX = map.width / 2
  const centerZ = map.height / 2
  const isBattleTower = Boolean(map.id?.startsWith('MAP_BATTLE_FRONTIER_BATTLE_TOWER'))
  const isBattleDome = Boolean(map.id?.startsWith('MAP_BATTLE_FRONTIER_BATTLE_DOME'))

  return (
    <group>
      {/* Clean deep-navy backdrop for interior framing */}
      <color attach="background" args={['#0d1420']} />

      {/* Warm indoor lighting */}
      <ambientLight intensity={0.85} color="#f6f8ff" />
      <directionalLight
        position={[centerX - 4, 14, centerZ + 8]}
        intensity={1.35}
        color="#fff8ee"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-bias={-0.0005}
      />
      <pointLight
        position={[centerX, 4.2, centerZ]}
        intensity={6}
        distance={26}
        decay={1.4}
        color="#eef5ff"
      />

      {/* Perimeter 3D walls (North, West, East; South open for unobstructed 3/4 camera) */}
      <mesh
        position={[centerX, wallHeight / 2, -wallThickness / 2]}
        receiveShadow
        castShadow
      >
        <boxGeometry args={[map.width + wallThickness * 2, wallHeight, wallThickness]} />
        <meshStandardMaterial
          map={northWallTex.map}
          normalMap={northWallTex.normalMap}
          normalScale={new THREE.Vector2(0.7, 0.7)}
          roughness={0.82}
        />
      </mesh>

      {/* Gold/royal-blue crown molding along top of north wall */}
      <mesh position={[centerX, wallHeight + 0.08, -wallThickness / 2 + 0.04]}>
        <boxGeometry args={[map.width + wallThickness * 2, 0.16, wallThickness + 0.08]} />
        <meshStandardMaterial color="#385b82" roughness={0.6} />
      </mesh>

      {/* West perimeter wall */}
      <mesh
        position={[-wallThickness / 2, wallHeight / 2, centerZ]}
        receiveShadow
        castShadow
      >
        <boxGeometry args={[wallThickness, wallHeight, map.height]} />
        <meshStandardMaterial
          map={sideWallTex.map}
          normalMap={sideWallTex.normalMap}
          normalScale={new THREE.Vector2(0.6, 0.6)}
          roughness={0.85}
        />
      </mesh>

      {/* East perimeter wall */}
      <mesh
        position={[map.width + wallThickness / 2, wallHeight / 2, centerZ]}
        receiveShadow
        castShadow
      >
        <boxGeometry args={[wallThickness, wallHeight, map.height]} />
        <meshStandardMaterial
          map={sideWallTex.map}
          normalMap={sideWallTex.normalMap}
          normalScale={new THREE.Vector2(0.6, 0.6)}
          roughness={0.85}
        />
      </mesh>

      {/* Subtle dark floor apron beneath the room so edges look grounded */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[centerX, -0.04, centerZ]}>
        <planeGeometry args={[map.width + 2.5, map.height + 2.5]} />
        <meshStandardMaterial color="#121c2b" roughness={0.95} />
      </mesh>

      {isBattleTower && <BattleTowerProps3D map={map} />}
      {isBattleDome && <BattleDomeProps3D map={map} />}
    </group>
  )
}
