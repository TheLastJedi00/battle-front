import { useKeyboardControls } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { tileToWorld } from '../logic/coords'
import { frameFor } from '../logic/spriteFrames'
import type { Direction, MapData } from '../logic/types'
import { STEP_DURATION_MS } from '../scene/constants'
import { usePlayerStore } from '../state/playerStore'
import { loadSpriteTexture } from '../world/assets'
import { SpriteObject } from '../world/SpriteObject'
import { playerVisual } from './playerVisual'

const DIRECTION_ORDER: Direction[] = ['up', 'down', 'left', 'right']

type PlayerProps = {
  map: MapData
}

export function Player({ map }: PlayerProps) {
  const groupRef = useRef<THREE.Group | null>(null)
  const stepStartRef = useRef(0)
  const lastDirRef = useRef<Direction | null>(null)
  const [subscribeKeys, getKeys] = useKeyboardControls<Direction>()

  const texture = useMemo(() => {
    const tex = loadSpriteTexture('player').clone()
    tex.repeat.set(1 / 3, 1 / 4)
    tex.offset.set(0, 1 - 1 / 4)
    tex.needsUpdate = true
    return tex
  }, [])

  useEffect(() => {
    return () => {
      texture.dispose()
    }
  }, [texture])

  useEffect(() => {
    usePlayerStore.getState().init(map.spawn)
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
    if (current.moving) {
      const elapsed = nowMs - stepStartRef.current
      const t = Math.min(1, elapsed / STEP_DURATION_MS)
      const [fx, fy, fz] = tileToWorld(current.from)
      const [tx, ty, tz] = tileToWorld(current.grid.pos)

      playerVisual.set(
        THREE.MathUtils.lerp(fx, tx, t),
        THREE.MathUtils.lerp(fy, ty, t),
        THREE.MathUtils.lerp(fz, tz, t),
      )

      if (t >= 1) {
        current.finishStep()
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

    current = usePlayerStore.getState()
    const { col, row } = frameFor(current.grid.facing, current.moving, state.clock.elapsedTime)
    texture.offset.set(col / 3, 1 - (row + 1) / 4)
  })

  return (
    <group ref={groupRef}>
      <SpriteObject texture={texture} widthTiles={1} heightTiles={1} position={[0, 0, 0]} />
    </group>
  )
}
