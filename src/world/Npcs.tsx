import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react'
import * as THREE from 'three'
import { useVisualControls } from '../debug/visualControls'
import { tileToWorld } from '../logic/coords'
import { projectOntoFacade } from '../logic/interiorStructure'
import { stepNpcSimulation } from '../logic/npcMovement'
import { frameFor } from '../logic/spriteFrames'
import { getEffectiveTileHeight } from '../logic/terrainRelief'
import type { Direction, MapData, NpcPlacement } from '../logic/types'
import { useNpcStore } from '../state/npcStore'
import { usePlayerStore } from '../state/playerStore'
import { useWorldStore } from '../state/worldStore'
import { createExternalSpriteSheetTexture } from './assets'
import { SpriteObject } from './SpriteObject'

type NpcRenderHandle = {
  group: THREE.Group | null
  texture: THREE.Texture
  splash: THREE.Group | null
}

const SUDOWOODO_SHAKE_DIRS: Direction[] = [
  'right',
  'down',
  'left',
  'down',
  'right',
  'down',
  'left',
  'down',
]

function AnimatedNpc({
  npc,
  spriteKeyOverride,
  initialY,
  handlesRef,
}: {
  npc: NpcPlacement
  spriteKeyOverride?: string
  initialY: number
  handlesRef: MutableRefObject<Map<string, NpcRenderHandle>>
}) {
  const groupRef = useRef<THREE.Group | null>(null)
  const splashRef = useRef<THREE.Group | null>(null)
  const resolvedSpriteKey = spriteKeyOverride || npc.spriteKey

  const texture = useMemo(() => {
    const tex = createExternalSpriteSheetTexture(
      `/sprites/pokeemerald/${resolvedSpriteKey}.png`,
      3,
      4,
      'player',
    )
    const { col, row } = frameFor(npc.facing, false, 0)
    tex.offset.set(col / 3, 1 - (row + 1) / 4)
    return tex
  }, [resolvedSpriteKey, npc.facing])

  useEffect(() => {
    const handles = handlesRef.current
    handles.set(npc.id, {
      group: groupRef.current,
      texture,
      splash: splashRef.current,
    })
    return () => {
      handles.delete(npc.id)
      texture.dispose()
    }
  }, [handlesRef, npc.id, texture])

  const [wx, , wz] = tileToWorld({ x: npc.x, y: npc.y })
  const widthTiles = npc.widthTiles ?? 1
  const heightTiles = npc.heightTiles ?? 2

  return (
    <group ref={groupRef} position={[wx, initialY, wz]}>
      <SpriteObject
        texture={texture}
        widthTiles={widthTiles}
        heightTiles={heightTiles}
        position={[0, 0, 0]}
      />
      {npc.spriteKey === 'sudowoodo' && (
        <group ref={splashRef} visible={false} position={[0, 0.9, 0.25]}>
          <mesh position={[-0.22, 0.15, 0]}>
            <sphereGeometry args={[0.07, 8, 8]} />
            <meshBasicMaterial color="#6cd4ff" transparent opacity={0.9} />
          </mesh>
          <mesh position={[0.02, 0.3, 0.05]}>
            <sphereGeometry args={[0.08, 8, 8]} />
            <meshBasicMaterial color="#b3ecff" transparent opacity={0.9} />
          </mesh>
          <mesh position={[0.24, 0.12, 0]}>
            <sphereGeometry args={[0.065, 8, 8]} />
            <meshBasicMaterial color="#6cd4ff" transparent opacity={0.9} />
          </mesh>
        </group>
      )}
    </group>
  )
}

type NpcsProps = {
  map: MapData
}

export function Npcs({ map }: NpcsProps) {
  const { terrainRelief, buildingRelief, npcMovement } = useVisualControls()
  const partnerSpriteKey = useWorldStore((s) => s.towerSession.partnerSpriteKey)
  const playerSpriteKey = import.meta.env.VITE_PLAYER_SPRITE || 'brendan'
  const controlsRef = useRef({ terrainRelief, buildingRelief, npcMovement })
  const handlesRef = useRef<Map<string, NpcRenderHandle>>(new Map())

  useEffect(() => {
    controlsRef.current = { terrainRelief, buildingRelief, npcMovement }
  }, [terrainRelief, buildingRelief, npcMovement])

  useFrame((state, delta) => {
    const dtMs = Math.min(delta * 1000, 100)
    const nowMs = performance.now()
    const { terrainRelief: tr, buildingRelief: br, npcMovement: moveEnabled } = controlsRef.current
    const npcState = useNpcStore.getState()
    const playerState = usePlayerStore.getState()
    const runtime = npcState.runtime

    const heightAt = (x: number, y: number) =>
      getEffectiveTileHeight(map.terrainHeights, map.terrainKinds, map.width, x, y, tr, br)
    // Spec 028: NPCs standing on interior wall cells are drawn on the 3D facade.
    const placeAt = (x: number, y: number): [number, number, number] => {
      const [px, , pz] = tileToWorld({ x, y })
      const onFacade = map.structure
        ? projectOntoFacade(map.structure, map.width, map.height, x, y)
        : null
      return onFacade ? [px, heightAt(x, y) + onFacade.lift, onFacade.z] : [px, heightAt(x, y), pz]
    }

    for (const npc of runtime.values()) {
      const handle = handlesRef.current.get(npc.id)
      if (!handle || !handle.group) continue

      if (npc.hidden) {
        handle.group.visible = false
        continue
      }
      handle.group.visible = true

      if (moveEnabled) {
        stepNpcSimulation(npc, dtMs, map, {
          isOccupied: (pos) =>
            playerState.isTileOccupiedByPlayer(pos) || npcState.isTileOccupied(pos, npc.id),
        })
      }

      // Compute world position with smooth interpolation during step
      let wx: number
      let wy: number
      let wz: number

      if (npc.moving) {
        const t = Math.min(1, npc.moveProgress)
        const [fx, fy, fz] = placeAt(npc.fromX, npc.fromY)
        const [tx, ty, tz] = placeAt(npc.x, npc.y)
        wx = THREE.MathUtils.lerp(fx, tx, t)
        wy = THREE.MathUtils.lerp(fy, ty, t)
        wz = THREE.MathUtils.lerp(fz, tz, t)
      } else {
        ;[wx, wy, wz] = placeAt(npc.x, npc.y)
      }

      // Handle special script animations (shudder, sudowoodo-shake, water-splash)
      let displayFacing: Direction = npc.facing
      let isAnimatingWalk = npc.moving
      let animSpeedMul = npc.spriteKey === 'cycling_triathlete_f' ? 1.55 : npc.spriteKey === 'running_triathlete_m' ? 1.3 : 1.0
      let shakeOffsetX = 0
      let showSplash = false

      if (npc.animOverride) {
        const elapsed = nowMs - npc.animOverride.startedAtMs
        if (elapsed >= npc.animOverride.durationMs) {
          npc.animOverride = null
        } else {
          const progress = elapsed / Math.max(1, npc.animOverride.durationMs)
          if (npc.animOverride.kind === 'walk-in-place-fast') {
            isAnimatingWalk = true
            animSpeedMul = 2.0
          } else if (npc.animOverride.kind === 'sudowoodo-shake') {
            const stepIdx = Math.min(
              SUDOWOODO_SHAKE_DIRS.length - 1,
              Math.floor(progress * SUDOWOODO_SHAKE_DIRS.length),
            )
            displayFacing = SUDOWOODO_SHAKE_DIRS[stepIdx]
            shakeOffsetX = Math.sin(progress * Math.PI * 8) * 0.08
          } else if (npc.animOverride.kind === 'water-splash') {
            showSplash = true
            if (handle.splash) {
              handle.splash.position.y = 1.05 - progress * 0.45
              handle.splash.rotation.z = Math.sin(progress * Math.PI * 6) * 0.25
            }
          }
        }
      }

      if (handle.splash) {
        handle.splash.visible = showSplash
      }

      handle.group.position.set(wx + shakeOffsetX, wy, wz)

      const { col, row } = frameFor(
        displayFacing,
        isAnimatingWalk,
        state.clock.elapsedTime * animSpeedMul,
      )
      handle.texture.offset.set(col / 3, 1 - (row + 1) / 4)
    }
  })

  if (!map.npcs || map.npcs.length === 0) return null

  return (
    <group>
      {map.npcs.map((npc) => {
        const yHeight = getEffectiveTileHeight(
          map.terrainHeights,
          map.terrainKinds,
          map.width,
          npc.x,
          npc.y,
          terrainRelief,
          buildingRelief,
        )
        const spriteKeyOverride =
          npc.id === 'LOCALID_TOWER_MULTI_CORRIDOR_PARTNER' ||
          npc.id === 'LOCALID_TOWER_MULTI_BATTLE_PARTNER'
            ? (partnerSpriteKey ?? undefined)
            : npc.id === 'LOCALID_TOWER_MULTI_CORRIDOR_PLAYER' ||
                npc.id === 'LOCALID_TOWER_MULTI_BATTLE_PLAYER' ||
                npc.id === 'LOCALID_DOME_PLAYER' ||
                npc.id === 'LOCALID_FACTORY_BATTLE_PLAYER' ||
                npc.id === 'LOCALID_PALACE_BATTLE_PLAYER' ||
                npc.id === 'LOCALID_ARENA_BATTLE_PLAYER'
              ? playerSpriteKey
              : undefined
        return (
          <AnimatedNpc
            key={`${npc.id}:${spriteKeyOverride ?? npc.spriteKey}`}
            npc={npc}
            spriteKeyOverride={spriteKeyOverride}
            initialY={yHeight}
            handlesRef={handlesRef}
          />
        )
      })}
    </group>
  )
}
