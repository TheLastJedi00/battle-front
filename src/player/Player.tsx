import { useKeyboardControls } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useVisualControls } from '../debug/visualControls'
import { playGbaSfx } from '../audio/gbaSfx'
import { tileToWorld } from '../logic/coords'
import { DIRECTION_VECTORS } from '../logic/grid'
import { findWarpAt, isOutsideMapId } from '../logic/interiorMap'
import { buildCoordEventSteps } from '../logic/npcScripts'
import { frameFor } from '../logic/spriteFrames'
import { getEffectiveTileHeight } from '../logic/terrainRelief'
import type { Direction, MapData } from '../logic/types'
import { STEP_DURATION_MS } from '../scene/constants'
import { useAudioStore } from '../state/audioStore'
import { useInteractionStore } from '../state/interactionStore'
import { useNpcStore } from '../state/npcStore'
import { usePlayerStore } from '../state/playerStore'
import { useWorldStore } from '../state/worldStore'
import { createExternalSpriteSheetTexture, loadSpriteTexture } from '../world/assets'
import { SpriteObject } from '../world/SpriteObject'
import type { ControlAction } from './controls'
import { playerVisual } from './playerVisual'

const DIRECTION_ORDER: Direction[] = ['up', 'down', 'left', 'right']
const JUMP_DURATION_MS = STEP_DURATION_MS * 1.8
const JUMP_ARC_HEIGHT = 0.75

type PlayerProps = {
  map: MapData
}

export function Player({ map }: PlayerProps) {
  const { terrainRelief, buildingRelief, soundEnabled, musicVolume, sfxVolume, musicTrack } =
    useVisualControls()
  const reliefRef = useRef({ terrainRelief, buildingRelief })
  const levaTrackInitRef = useRef(true)
  const groupRef = useRef<THREE.Group | null>(null)
  const spriteGroupRef = useRef<THREE.Group | null>(null)
  const jumpShadowRef = useRef<THREE.Mesh | null>(null)
  const stepStartRef = useRef(0)
  const wasMovingRef = useRef(false)
  const lastWallHitRef = useRef(0)
  const lastDirRef = useRef<Direction | null>(null)
  const textureRef = useRef<THREE.Texture | null>(null)
  const [subscribeKeys, getKeys] = useKeyboardControls<ControlAction>()

  const isFrontier = Boolean(map.atlas)
  const spriteName = import.meta.env.VITE_PLAYER_SPRITE || 'brendan'
  const playerName = spriteName.toLowerCase() === 'may' ? 'MAY' : 'BRENDAN'
  const heightTiles = isFrontier ? 2 : 1

  useEffect(() => {
    reliefRef.current = { terrainRelief, buildingRelief }
  }, [terrainRelief, buildingRelief])

  useEffect(() => {
    useInteractionStore.getState().setSoundEnabled(soundEnabled)
  }, [soundEnabled])

  useEffect(() => {
    useAudioStore.getState().setMusicVolume(musicVolume)
  }, [musicVolume])

  useEffect(() => {
    useAudioStore.getState().setSfxVolume(sfxVolume)
  }, [sfxVolume])

  useEffect(() => {
    if (levaTrackInitRef.current) {
      levaTrackInitRef.current = false
      return
    }
    useAudioStore.getState().setTrack(musicTrack)
  }, [musicTrack])

  const texture = useMemo(() => {
    if (isFrontier) {
      return createExternalSpriteSheetTexture(
        `/sprites/pokeemerald/${spriteName}.png`,
        3,
        4,
        'player',
      )
    }
    const tex = loadSpriteTexture('player').clone()
    tex.repeat.set(1 / 3, 1 / 4)
    tex.offset.set(0, 1 - 1 / 4)
    tex.needsUpdate = true
    return tex
  }, [isFrontier, spriteName])

  useEffect(() => {
    textureRef.current = texture
    return () => {
      textureRef.current = null
      texture.dispose()
    }
  }, [texture])

  useEffect(() => {
    const pending = useWorldStore.getState().consumePendingSpawn()
    let currentPos: { x: number; y: number }
    if (pending) {
      // warpTo() already initialized npcStore & playerStore synchronously before mounting the destination map
      currentPos = pending.pos
    } else {
      // Initial map mount: initialize NPCs & player once Canvas/Player is live and ready for input
      useInteractionStore.getState().reset()
      useNpcStore.getState().init(map.npcs ?? [])
      const spawnFacing = map.kind === 'interior' ? 'up' : 'down'
      usePlayerStore.getState().init(map.spawn, map.spawnElevation, spawnFacing)
      currentPos = map.spawn
    }
    const [wx, , wz] = tileToWorld(currentPos)
    const wy = getEffectiveTileHeight(
      map.terrainHeights,
      map.terrainKinds,
      map.width,
      currentPos.x,
      currentPos.y,
      reliefRef.current.terrainRelief,
      reliefRef.current.buildingRelief,
    )
    playerVisual.set(wx, wy, wz)
    groupRef.current?.position.set(wx, wy, wz)
  }, [map])

  useEffect(() => {
    const unsubs = DIRECTION_ORDER.map((dir) =>
      subscribeKeys(
        (state) => state[dir],
        (pressed) => {
          if (!pressed) return
          const interaction = useInteractionStore.getState()
          if (interaction.active && interaction.mode === 'choice') {
            if (dir === 'up') interaction.moveChoice(-1)
            else if (dir === 'down') interaction.moveChoice(1)
            return
          }
          lastDirRef.current = dir
        },
      ),
    )

    const unsubInteract = subscribeKeys(
      (state) => state.interact,
      (pressed) => {
        if (!pressed) return
        if (useWorldStore.getState().transitioning) return
        const interaction = useInteractionStore.getState()
        if (interaction.active) {
          interaction.confirm()
          return
        }
        const player = usePlayerStore.getState()
        if (player.moving) return
        interaction.startInteraction(map, player.grid.pos, player.grid.facing, playerName)
      },
    )

    const unsubCancel = subscribeKeys(
      (state) => state.cancel,
      (pressed) => {
        if (!pressed) return
        const interaction = useInteractionStore.getState()
        if (interaction.active) {
          interaction.cancel()
        }
      },
    )

    return () => {
      unsubs.forEach((unsub) => unsub())
      unsubInteract()
      unsubCancel()
    }
  }, [subscribeKeys, map, playerName])

  useFrame((state) => {
    const nowMs = performance.now()
    const keys = getKeys()
    const store = usePlayerStore.getState()
    const { terrainRelief: tr, buildingRelief: br } = reliefRef.current

    const heightAtPos = (x: number, y: number) =>
      getEffectiveTileHeight(map.terrainHeights, map.terrainKinds, map.width, x, y, tr, br)

    const pickPressedDirection = (): Direction | null => {
      if (lastDirRef.current && keys[lastDirRef.current]) {
        return lastDirRef.current
      }
      for (const dir of DIRECTION_ORDER) {
        if (keys[dir]) return dir
      }
      return null
    }

    const interactionActive = useInteractionStore.getState().active
    const worldState = useWorldStore.getState()
    const inputLocked = interactionActive || worldState.transitioning

    const tryTriggerWarpAt = (pos: { x: number; y: number }): boolean => {
      const warp = findWarpAt(map, pos)
      if (!warp || !worldState.canWarpTo(warp.destMap)) return false
      void worldState.warpTo({
        mapId: warp.destMap,
        warpId: warp.destWarpId,
        sfx: isOutsideMapId(warp.destMap) ? 'exit' : 'door',
      })
      return true
    }

    if (!store.moving && !inputLocked) {
      const dir = pickPressedDirection()
      if (dir) {
        // Exit mat: pressing down on bottom-row/cave-mouth exit warp or up on top-row exit warp leaves immediately
        if (map.kind === 'interior' && (dir === 'down' || dir === 'up')) {
          const standingWarp = findWarpAt(map, store.grid.pos)
          const southBlocked =
            store.grid.pos.y + 1 >= map.height ||
            Boolean(map.blocked[(store.grid.pos.y + 1) * map.width + store.grid.pos.x])
          const isBottomExit =
            dir === 'down' &&
            (store.grid.pos.y >= map.height - 1 ||
              (standingWarp && isOutsideMapId(standingWarp.destMap) && southBlocked))
          const isTopExit = dir === 'up' && store.grid.pos.y <= 1
          if (standingWarp && (isBottomExit || isTopExit) && worldState.canWarpTo(standingWarp.destMap)) {
            tryTriggerWarpAt(store.grid.pos)
          }
        }
        if (!useWorldStore.getState().transitioning) {
          if (store.step(map, dir)) {
            stepStartRef.current = nowMs
            if (usePlayerStore.getState().moveKind === 'jump') {
              playGbaSfx('ledge')
            }
          } else {
            // Solid building doors (e.g. MB_ANIMATED_DOOR) have blocked=true + a warp on the door tile
            const delta = DIRECTION_VECTORS[dir]
            const nextPos = { x: store.grid.pos.x + delta.x, y: store.grid.pos.y + delta.y }
            if (!tryTriggerWarpAt(nextPos) && nowMs - lastWallHitRef.current >= 240) {
              lastWallHitRef.current = nowMs
              playGbaSfx('wall-hit')
            }
          }
        }
      }
    }

    let current = usePlayerStore.getState()
    let jumpY = 0
    let isJumping = false

    if (current.moving && !wasMovingRef.current) {
      // Scripted cutscene step started externally via playerStore.scriptedStep()
      stepStartRef.current = nowMs
    }
    wasMovingRef.current = current.moving

    if (current.moving) {
      isJumping = current.moveKind === 'jump'
      const duration = isJumping
        ? JUMP_DURATION_MS
        : (current.scriptedStepDurationMs ?? STEP_DURATION_MS)
      const elapsed = nowMs - stepStartRef.current
      const t = Math.min(1, elapsed / duration)
      const [fx, , fz] = tileToWorld(current.from)
      const [tx, , tz] = tileToWorld(current.grid.pos)
      const fy = heightAtPos(current.from.x, current.from.y)
      const ty = heightAtPos(current.grid.pos.x, current.grid.pos.y)

      playerVisual.set(
        THREE.MathUtils.lerp(fx, tx, t),
        THREE.MathUtils.lerp(fy, ty, t),
        THREE.MathUtils.lerp(fz, tz, t),
      )

      if (isJumping) {
        jumpY = Math.sin(Math.PI * t) * JUMP_ARC_HEIGHT
      }

      if (t >= 1) {
        current.finishStep()
        jumpY = 0
        isJumping = false
        const landedPos = usePlayerStore.getState().grid.pos
        const triggeredWarp =
          !useInteractionStore.getState().active &&
          !useWorldStore.getState().transitioning &&
          tryTriggerWarpAt(landedPos)

        if (
          !triggeredWarp &&
          !useInteractionStore.getState().active &&
          !useWorldStore.getState().transitioning &&
          map.coordEvents &&
          map.coordEvents.length > 0
        ) {
          const hitCoord = map.coordEvents.find(
            (c) => c.x === landedPos.x && c.y === landedPos.y,
          )
          if (hitCoord) {
            const coordSteps = buildCoordEventSteps(
              hitCoord.scriptId,
              map.dialogues,
              playerName,
              useWorldStore.getState().pikeSession,
            )
            if (coordSteps.length > 0) {
              useInteractionStore.getState().runSteps(coordSteps, usePlayerStore.getState().grid.facing)
            }
          }
        }

        if (!triggeredWarp && !useInteractionStore.getState().active && !useWorldStore.getState().transitioning) {
          const nextDir = pickPressedDirection()
          if (nextDir) {
            if (usePlayerStore.getState().step(map, nextDir)) {
              stepStartRef.current = nowMs
              if (usePlayerStore.getState().moveKind === 'jump') {
                playGbaSfx('ledge')
              }
            } else if (nowMs - lastWallHitRef.current >= 240) {
              lastWallHitRef.current = nowMs
              playGbaSfx('wall-hit')
            }
          }
        }
      }
    } else {
      const [wx, , wz] = tileToWorld(current.grid.pos)
      const wy = heightAtPos(current.grid.pos.x, current.grid.pos.y)
      playerVisual.set(wx, wy, wz)
    }

    if (groupRef.current) {
      groupRef.current.visible = !current.hidden
      groupRef.current.position.copy(playerVisual)
    }
    if (spriteGroupRef.current) {
      spriteGroupRef.current.position.y = jumpY
    }
    if (jumpShadowRef.current) {
      jumpShadowRef.current.visible = isJumping
    }

    current = usePlayerStore.getState()
    const { col, row } = frameFor(current.grid.facing, current.moving, state.clock.elapsedTime)
    textureRef.current?.offset.set(col / 3, 1 - (row + 1) / 4)
  })

  return (
    <group ref={groupRef}>
      <group ref={spriteGroupRef}>
        <SpriteObject
          texture={texture}
          widthTiles={1}
          heightTiles={heightTiles}
          position={[0, 0, 0]}
        />
      </group>
      <mesh
        ref={jumpShadowRef}
        visible={false}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.05, 0]}
      >
        <circleGeometry args={[0.35, 16]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.45} depthWrite={false} />
      </mesh>
    </group>
  )
}
