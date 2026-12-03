import { useKeyboardControls } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { tileToWorld } from '../logic/coords'
import { frameFor } from '../logic/spriteFrames'
import type { Direction, MapData } from '../logic/types'
import { STEP_DURATION_MS } from '../scene/constants'
import { usePlayerStore } from '../state/playerStore'
import { createExternalSpriteSheetTexture, loadSpriteTexture } from '../world/assets'
import { SpriteObject } from '../world/SpriteObject'
import { playerVisual } from './playerVisual'

const DIRECTION_ORDER: Direction[] = ['up', 'down', 'left', 'right']
const JUMP_DURATION_MS = STEP_DURATION_MS * 1.8
const JUMP_ARC_HEIGHT = 0.75

type PlayerProps = {
  map: MapData
}

export function Player({ map }: PlayerProps) {
  const groupRef = useRef<THREE.Group | null>(null)
  const spriteGroupRef = useRef<THREE.Group | null>(null)
  const jumpShadowRef = useRef<THREE.Mesh | null>(null)
  const stepStartRef = useRef(0)
  const lastDirRef = useRef<Direction | null>(null)
  const textureRef = useRef<THREE.Texture | null>(null)
  const [subscribeKeys, getKeys] = useKeyboardControls<Direction>()

  const isFrontier = Boolean(map.atlas)
  const spriteName = import.meta.env.VITE_PLAYER_SPRITE || 'brendan'
  const heightTiles = isFrontier ? 2 : 1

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
    usePlayerStore.getState().init(map.spawn, map.spawnElevation)
    const [wx, wy, wz] = tileToWorld(map.spawn)
    playerVisual.set(wx, wy, wz)
    groupRef.current?.position.set(wx, wy, wz)
  }, [map])

  useEffect(() => {
    const unsubs = DIRECTION_ORDER.map((dir) =>
      subscribeKeys(
        (state) => state[dir],
        (pressed) => {
          if (pressed) {
            lastDirRef.current = dir
          }
        },
      ),
    )
    return () => {
      unsubs.forEach((unsub) => unsub())
    }
  }, [subscribeKeys])

  useFrame((state) => {
    const nowMs = performance.now()
    const keys = getKeys()
    const store = usePlayerStore.getState()

    const pickPressedDirection = (): Direction | null => {
      if (lastDirRef.current && keys[lastDirRef.current]) {
        return lastDirRef.current
      }
      for (const dir of DIRECTION_ORDER) {
        if (keys[dir]) return dir
      }
      return null
    }

    if (!store.moving) {
      const dir = pickPressedDirection()
      if (dir) {
        if (store.step(map, dir)) {
          stepStartRef.current = nowMs
        }
      }
    }

    let current = usePlayerStore.getState()
    let jumpY = 0
    let isJumping = false

    if (current.moving) {
      isJumping = current.moveKind === 'jump'
      const duration = isJumping ? JUMP_DURATION_MS : STEP_DURATION_MS
      const elapsed = nowMs - stepStartRef.current
      const t = Math.min(1, elapsed / duration)
      const [fx, fy, fz] = tileToWorld(current.from)
      const [tx, ty, tz] = tileToWorld(current.grid.pos)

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
        const nextDir = pickPressedDirection()
        if (nextDir && usePlayerStore.getState().step(map, nextDir)) {
          stepStartRef.current = nowMs
        }
      }
    } else {
      const [wx, wy, wz] = tileToWorld(current.grid.pos)
      playerVisual.set(wx, wy, wz)
    }

    groupRef.current?.position.copy(playerVisual)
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
