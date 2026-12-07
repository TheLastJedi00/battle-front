import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useVisualControls } from '../debug/visualControls'
import { tileToWorld } from '../logic/coords'
import { findInteractionTarget } from '../logic/npcScripts'
import { getEffectiveTileHeight } from '../logic/terrainRelief'
import type { MapData } from '../logic/types'
import { useInteractionStore } from '../state/interactionStore'
import { useNpcStore } from '../state/npcStore'
import { usePlayerStore } from '../state/playerStore'

function createPromptTexture(): THREE.CanvasTexture {
  const size = 24
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  ctx.clearRect(0, 0, size, size)

  // Pixel-art rounded speech bubble (dark teal border + cream interior + tail)
  ctx.fillStyle = '#1b354a'
  ctx.fillRect(4, 2, 16, 15)
  ctx.fillRect(3, 3, 18, 13)
  ctx.fillRect(9, 17, 6, 2)
  ctx.fillRect(10, 19, 4, 2)
  ctx.fillRect(11, 21, 2, 1)

  ctx.fillStyle = '#fff9eb'
  ctx.fillRect(5, 4, 14, 11)
  ctx.fillRect(4, 5, 16, 9)
  ctx.fillRect(10, 15, 4, 2)
  ctx.fillRect(11, 17, 2, 2)

  // Subtle bottom inner shadow
  ctx.fillStyle = '#d9e3ec'
  ctx.fillRect(5, 13, 14, 2)

  // Crisp coral/crimson "!" mark
  ctx.fillStyle = '#d9483b'
  ctx.fillRect(11, 5, 2, 5)
  ctx.fillRect(11, 11, 2, 2)

  const tex = new THREE.CanvasTexture(canvas)
  tex.magFilter = THREE.NearestFilter
  tex.minFilter = THREE.NearestFilter
  tex.generateMipmaps = false
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

type InteractionPromptProps = {
  map: MapData
}

export function InteractionPrompt({ map }: InteractionPromptProps) {
  const { terrainRelief, buildingRelief } = useVisualControls()
  const reliefRef = useRef({ terrainRelief, buildingRelief })
  const spriteRef = useRef<THREE.Sprite | null>(null)

  useEffect(() => {
    reliefRef.current = { terrainRelief, buildingRelief }
  }, [terrainRelief, buildingRelief])

  const texture = useMemo(() => createPromptTexture(), [])

  useEffect(() => {
    return () => {
      texture.dispose()
    }
  }, [texture])

  useFrame((state) => {
    const sprite = spriteRef.current
    if (!sprite) return

    const interaction = useInteractionStore.getState()
    const player = usePlayerStore.getState()
    if (interaction.active || player.moving) {
      sprite.visible = false
      return
    }

    const npcs = useNpcStore.getState().runtime.values()
    const target = findInteractionTarget(map, player.grid.pos, player.grid.facing, npcs)
    if (!target) {
      sprite.visible = false
      return
    }

    const { terrainRelief: tr, buildingRelief: br } = reliefRef.current
    const tx = target.kind === 'npc' ? target.npc.x : target.sign.x
    const ty = target.kind === 'npc' ? target.npc.y : target.sign.y
    const [wx, , wz] = tileToWorld({ x: tx, y: ty })
    const baseY = getEffectiveTileHeight(map.terrainHeights, map.terrainKinds, map.width, tx, ty, tr, br)
    const verticalOffset = target.kind === 'npc' ? target.npc.heightTiles + 0.35 : 1.55
    const bob = Math.sin(state.clock.elapsedTime * 5.0) * 0.07

    sprite.position.set(wx, baseY + verticalOffset + bob, wz + 0.05)
    sprite.visible = true
  })

  return (
    <sprite ref={spriteRef} visible={false} scale={[0.72, 0.72, 1]} renderOrder={20}>
      <spriteMaterial map={texture} transparent depthTest={false} />
    </sprite>
  )
}
