import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { BuildingPalette, MapData } from '../../logic/types'
import { getBuildingSurfaceTextures } from '../buildings/buildingMaterials'
import { ArtisanCaveProps3D } from './ArtisanCaveProps3D'
import { BattleDomeProps3D } from './BattleDomeProps3D'
import { BattleFactoryProps3D } from './BattleFactoryProps3D'
import { BattlePalaceProps3D } from './BattlePalaceProps3D'
import { BattlePikeProps3D } from './BattlePikeProps3D'
import { BattlePyramidProps3D } from './BattlePyramidProps3D'
import { BattleTowerProps3D } from './BattleTowerProps3D'
import {
  InteriorCounters3D,
  type CounterPalette,
  DEFAULT_COUNTER_PALETTE,
} from './InteriorCounters3D'
import { InteriorFurniture3D } from './InteriorFurniture3D'
import { findWallFacades } from './interiorStructureGeometry'
import { InteriorWalls3D } from './InteriorWalls3D'
import { LoungeProps3D } from './LoungeProps3D'
import { PokemonCenterProps3D } from './PokemonCenterProps3D'
import { ScottsHouseProps3D } from './ScottsHouseProps3D'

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

/** Per-facility finishing of the unified 3D counters (Spec 028). */
const COUNTER_PALETTES: { match: (id: string) => boolean; palette: CounterPalette }[] = [
  {
    match: (id) => id.startsWith('MAP_BATTLE_FRONTIER_BATTLE_TOWER'),
    palette: { trim: '#e4be5c', side: '#cfd8e3' },
  },
  {
    match: (id) => id.startsWith('MAP_BATTLE_FRONTIER_BATTLE_DOME'),
    palette: { trim: '#d94b3b', side: '#9aa7b8' },
  },
  {
    match: (id) => id.startsWith('MAP_BATTLE_FRONTIER_BATTLE_FACTORY'),
    palette: { trim: '#f2c230', side: '#7d8590' },
  },
  {
    match: (id) => id.startsWith('MAP_BATTLE_FRONTIER_BATTLE_PYRAMID'),
    palette: { trim: '#e0b040', side: '#5a4a3a' },
  },
  {
    match: (id) => id.startsWith('MAP_BATTLE_FRONTIER_BATTLE_PIKE'),
    palette: { trim: '#f0c040', side: '#8a2a3a' },
  },
  {
    match: (id) => id.startsWith('MAP_BATTLE_FRONTIER_BATTLE_PALACE'),
    palette: { trim: '#e8c060', side: '#7a2f2a' },
  },
  {
    match: (id) => id.startsWith('MAP_BATTLE_FRONTIER_BATTLE_ARENA'),
    palette: { trim: '#c83530', side: '#6b4a2f' },
  },
  {
    match: (id) => id === 'MAP_BATTLE_FRONTIER_EXCHANGE_SERVICE_CORNER',
    palette: { trim: '#e4be5c', side: '#3e6ea4' },
  },
  {
    match: (id) => id === 'MAP_BATTLE_FRONTIER_RECEPTION_GATE',
    palette: { trim: '#e4be5c', side: '#8c96a3' },
  },
  {
    match: (id) => id === 'MAP_BATTLE_FRONTIER_MART',
    palette: { trim: '#7fb2e5', side: '#2f5f9e' },
  },
  {
    match: (id) => id.startsWith('MAP_BATTLE_FRONTIER_POKEMON_CENTER'),
    palette: { trim: '#e04848', side: '#e9e4dc' },
  },
]

function counterPaletteFor(mapId: string | undefined): CounterPalette {
  if (!mapId) return DEFAULT_COUNTER_PALETTE
  return COUNTER_PALETTES.find((p) => p.match(mapId))?.palette ?? DEFAULT_COUNTER_PALETTE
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

  // Spec 028: expose what the structure renders so E2E can assert it in Chrome
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const st = map.structure
    window.__interiorStructure = st
      ? {
          mapId: map.id ?? '',
          wallColumns: st.wallHeights.filter((h) => h > 0).length,
          facadeQuads: findWallFacades(st, map.width, map.height).reduce(
            (sum, f) =>
              sum + f.rows.filter((r) => (map.ground[r * map.width + f.x] ?? 0) > 0).length,
            0,
          ),
          counterSegments: st.counters.length,
          furnitureCount: st.furniture.length,
        }
      : null
    return () => {
      window.__interiorStructure = null
    }
  }, [map])

  const centerX = map.width / 2
  const centerZ = map.height / 2
  // Spec 028: with a classified structure the GBA wall art stands up as facades, so the
  // procedural north wall moves behind them and grows to their tallest column.
  const hasStructure = Boolean(map.structure)
  const maxFacade = map.structure ? Math.max(0, ...map.structure.wallHeights) : 0
  const northWallHeight = hasStructure ? Math.max(wallHeight, maxFacade + 0.4) : wallHeight
  const northWallZ = hasStructure ? -wallThickness / 2 - 0.02 : -wallThickness / 2
  const isBattleTower = Boolean(map.id?.startsWith('MAP_BATTLE_FRONTIER_BATTLE_TOWER'))
  const isBattleDome = Boolean(map.id?.startsWith('MAP_BATTLE_FRONTIER_BATTLE_DOME'))
  const isBattlePyramid = Boolean(map.id?.startsWith('MAP_BATTLE_FRONTIER_BATTLE_PYRAMID'))
  const isBattlePike = Boolean(map.id?.startsWith('MAP_BATTLE_FRONTIER_BATTLE_PIKE'))
  const isBattleFactory = Boolean(map.id?.startsWith('MAP_BATTLE_FRONTIER_BATTLE_FACTORY'))
  const isBattlePalace = Boolean(map.id?.startsWith('MAP_BATTLE_FRONTIER_BATTLE_PALACE'))
  const isScottsHouse = map.id === 'MAP_BATTLE_FRONTIER_SCOTTS_HOUSE'
  const isArtisanCave = Boolean(map.id?.startsWith('MAP_ARTISAN_CAVE'))
  const isPokemonCenter = Boolean(map.id?.startsWith('MAP_BATTLE_FRONTIER_POKEMON_CENTER'))
  const isLounge = Boolean(map.id?.startsWith('MAP_BATTLE_FRONTIER_LOUNGE'))
  const isPyramidDarkFloor = map.id === 'MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_FLOOR'
  const isPyramidTop = map.id === 'MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_TOP'

  const bgColor = isPyramidDarkFloor
    ? '#04060a'
    : isArtisanCave
      ? '#10131c'
      : isPyramidTop
        ? '#1d2742'
        : '#0d1420'
  const ambientIntensity = isPyramidDarkFloor
    ? 0.12
    : isArtisanCave
      ? 0.62
      : isPyramidTop
        ? 0.95
        : 0.85
  const dirIntensity = isPyramidDarkFloor ? 0.08 : isArtisanCave ? 0.92 : isPyramidTop ? 1.55 : 1.35

  return (
    <group>
      <color attach="background" args={[bgColor]} />

      <ambientLight intensity={ambientIntensity} color={isPyramidTop ? '#ffe9c9' : '#f6f8ff'} />
      <directionalLight
        position={[centerX - 4, 14, centerZ + 8]}
        intensity={dirIntensity}
        color={isPyramidTop ? '#ffd8a8' : '#fff8ee'}
        castShadow={!isPyramidDarkFloor}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-bias={-0.0005}
      />
      {!isPyramidDarkFloor && (
        <pointLight
          position={[centerX, 4.2, centerZ]}
          intensity={6}
          distance={26}
          decay={1.4}
          color="#eef5ff"
        />
      )}

      {/* Perimeter 3D walls (North, West, East; South open for unobstructed 3/4 camera) */}
      <mesh position={[centerX, northWallHeight / 2, northWallZ]} receiveShadow castShadow>
        <boxGeometry args={[map.width + wallThickness * 2, northWallHeight, wallThickness]} />
        <meshStandardMaterial
          map={northWallTex.map}
          normalMap={northWallTex.normalMap}
          normalScale={new THREE.Vector2(0.7, 0.7)}
          roughness={0.82}
        />
      </mesh>

      {/* Gold/royal-blue crown molding along top of north wall */}
      <mesh position={[centerX, northWallHeight + 0.08, northWallZ + 0.04]}>
        <boxGeometry args={[map.width + wallThickness * 2, 0.16, wallThickness + 0.08]} />
        <meshStandardMaterial color="#385b82" roughness={0.6} />
      </mesh>

      {/* West perimeter wall */}
      <mesh position={[-wallThickness / 2, wallHeight / 2, centerZ]} receiveShadow castShadow>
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

      {hasStructure && <InteriorWalls3D map={map} />}
      {hasStructure && (map.structure?.counters.length ?? 0) > 0 && (
        <InteriorCounters3D map={map} palette={counterPaletteFor(map.id)} />
      )}
      {hasStructure && (map.structure?.furniture.length ?? 0) > 0 && (
        <InteriorFurniture3D map={map} sideColor={counterPaletteFor(map.id).side} />
      )}

      {isBattleTower && <BattleTowerProps3D map={map} />}
      {isBattleDome && <BattleDomeProps3D map={map} />}
      {isBattlePyramid && <BattlePyramidProps3D map={map} />}
      {isBattlePike && <BattlePikeProps3D map={map} />}
      {isBattleFactory && <BattleFactoryProps3D map={map} />}
      {isBattlePalace && <BattlePalaceProps3D map={map} />}
      {isScottsHouse && <ScottsHouseProps3D map={map} />}
      {isArtisanCave && <ArtisanCaveProps3D map={map} />}
      {isPokemonCenter && <PokemonCenterProps3D map={map} />}
      {isLounge && <LoungeProps3D map={map} />}
    </group>
  )
}
