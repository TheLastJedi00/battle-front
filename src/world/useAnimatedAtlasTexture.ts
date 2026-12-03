import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { TerrainKind } from '../logic/terrainRelief'
import type { MapAtlasInfo } from '../logic/types'
import {
  buildNormalMapCanvas,
  drawRecreatedTopTile,
  type TextureMode,
} from './terrainTextures'

function extrudePadding(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  tilePx: number,
  paddingPx: number,
) {
  if (paddingPx <= 0) return
  // Top & bottom edges
  ctx.drawImage(ctx.canvas, ox, oy, tilePx, 1, ox, oy - 1, tilePx, 1)
  ctx.drawImage(ctx.canvas, ox, oy + tilePx - 1, tilePx, 1, ox, oy + tilePx, tilePx, 1)
  // Left & right edges (including corners)
  ctx.drawImage(ctx.canvas, ox, oy - 1, 1, tilePx + 2, ox - 1, oy - 1, 1, tilePx + 2)
  ctx.drawImage(
    ctx.canvas,
    ox + tilePx - 1,
    oy - 1,
    1,
    tilePx + 2,
    ox + tilePx,
    oy - 1,
    1,
    tilePx + 2,
  )
}

export function useAnimatedAtlasTexture(
  baseUrl: string,
  atlas: MapAtlasInfo,
  layer: 'ground' | 'overhead',
  options?: {
    textureMode?: TextureMode
    slotKinds?: Map<number, TerrainKind>
    generateNormal?: boolean
  },
): { map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture | null } {
  const stride = atlas.tilePx + atlas.paddingPx * 2
  const width = atlas.cols * stride
  const height = atlas.rows * stride
  const textureMode = options?.textureMode ?? 'original'
  const slotKinds = options?.slotKinds
  const generateNormal = options?.generateNormal ?? false

  const layerAnims = useMemo(
    () => atlas.animations.filter((a) => a.layer === layer && a.frames.length > 1),
    [atlas.animations, layer],
  )

  const animatedSlotSet = useMemo(
    () => new Set(layerAnims.map((a) => a.atlasIndex)),
    [layerAnims],
  )

  const resources = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')

    const texture = new THREE.CanvasTexture(canvas)
    texture.magFilter = THREE.NearestFilter
    texture.minFilter = THREE.NearestFilter
    texture.generateMipmaps = false
    texture.colorSpace = THREE.SRGBColorSpace

    let normalCanvas: HTMLCanvasElement | null = null
    let normalCtx: CanvasRenderingContext2D | null = null
    let normalMap: THREE.CanvasTexture | null = null

    if (generateNormal) {
      normalCanvas = document.createElement('canvas')
      normalCanvas.width = width
      normalCanvas.height = height
      normalCtx = normalCanvas.getContext('2d')
      if (normalCtx) {
        normalCtx.fillStyle = '#8080ff'
        normalCtx.fillRect(0, 0, width, height)
      }
      normalMap = new THREE.CanvasTexture(normalCanvas)
      normalMap.magFilter = THREE.NearestFilter
      normalMap.minFilter = THREE.NearestFilter
      normalMap.generateMipmaps = false
    }

    return { canvas, texture, ctx, normalCanvas, normalCtx, normalMap }
  }, [width, height, generateNormal])

  const stateRef = useRef<{
    texture: THREE.CanvasTexture | null
    ctx: CanvasRenderingContext2D | null
    normalMap: THREE.CanvasTexture | null
    normalCtx: CanvasRenderingContext2D | null
    animImg: HTMLImageElement | null
    baseLoaded: boolean
    lastFrames: number[]
  }>({
    texture: null,
    ctx: null,
    normalMap: null,
    normalCtx: null,
    animImg: null,
    baseLoaded: false,
    lastFrames: [],
  })

  useEffect(() => {
    let cancelled = false
    const st = stateRef.current
    st.texture = resources.texture
    st.ctx = resources.ctx
    st.normalMap = resources.normalMap
    st.normalCtx = resources.normalCtx
    st.baseLoaded = false
    st.animImg = null
    st.lastFrames = layerAnims.map(() => -1)

    const baseImg = new Image()
    baseImg.crossOrigin = 'anonymous'
    baseImg.onload = () => {
      if (cancelled || !st.ctx || !st.texture) return
      const ctx = st.ctx
      ctx.clearRect(0, 0, width, height)
      ctx.drawImage(baseImg, 0, 0)

      if (layer === 'ground' && textureMode !== 'original' && slotKinds) {
        const scratch = document.createElement('canvas')
        scratch.width = atlas.tilePx
        scratch.height = atlas.tilePx
        const sctx = scratch.getContext('2d')

        if (sctx) {
          for (const [slot, kind] of slotKinds.entries()) {
            if (slot <= 0 || animatedSlotSet.has(slot)) continue
            if (kind === 'water' || kind === 'building') continue

            const cx = slot % atlas.cols
            const cy = Math.floor(slot / atlas.cols)
            const ox = cx * stride + atlas.paddingPx
            const oy = cy * stride + atlas.paddingPx

            sctx.clearRect(0, 0, atlas.tilePx, atlas.tilePx)
            drawRecreatedTopTile(sctx, kind, 0, 0, slot)

            if (textureMode === 'recreated') {
              ctx.drawImage(scratch, ox, oy)
            } else {
              // Blended: preserve original GBA artwork & borders while adding recreated pixel grain
              ctx.save()
              ctx.globalCompositeOperation = 'overlay'
              ctx.globalAlpha = 0.42
              ctx.drawImage(scratch, ox, oy)
              ctx.restore()
            }
            extrudePadding(ctx, ox, oy, atlas.tilePx, atlas.paddingPx)
          }
        }
      }

      if (generateNormal && st.normalCtx && st.normalMap) {
        const builtNormal = buildNormalMapCanvas(
          resources.canvas,
          atlas.tilePx,
          atlas.tilePx,
          atlas.paddingPx,
          2.2,
        )
        st.normalCtx.clearRect(0, 0, width, height)
        st.normalCtx.drawImage(builtNormal, 0, 0)
        st.normalMap.needsUpdate = true
      }

      st.baseLoaded = true
      st.texture.needsUpdate = true
    }
    baseImg.src = baseUrl

    if (atlas.animUrl && layerAnims.length > 0) {
      const animImg = new Image()
      animImg.crossOrigin = 'anonymous'
      animImg.onload = () => {
        if (cancelled) return
        st.animImg = animImg
      }
      animImg.src = atlas.animUrl
    }

    return () => {
      cancelled = true
    }
  }, [
    baseUrl,
    atlas.animUrl,
    atlas.cols,
    atlas.tilePx,
    atlas.paddingPx,
    stride,
    layer,
    layerAnims,
    animatedSlotSet,
    textureMode,
    slotKinds,
    generateNormal,
    resources,
    width,
    height,
  ])

  useEffect(() => {
    return () => {
      resources.texture.dispose()
      resources.normalMap?.dispose()
    }
  }, [resources])

  useFrame((frameState) => {
    const st = stateRef.current
    if (!st.baseLoaded || !st.animImg || !st.ctx || !st.texture || layerAnims.length === 0) {
      return
    }

    const elapsedMs = frameState.clock.elapsedTime * 1000
    let dirty = false

    for (let i = 0; i < layerAnims.length; i++) {
      const anim = layerAnims[i]
      const frameIdx = Math.floor(elapsedMs / anim.intervalMs) % anim.frames.length
      if (st.lastFrames[i] === frameIdx) continue

      st.lastFrames[i] = frameIdx
      const frame = anim.frames[frameIdx]
      const dstX = (anim.atlasIndex % atlas.cols) * stride
      const dstY = Math.floor(anim.atlasIndex / atlas.cols) * stride

      st.ctx.clearRect(dstX, dstY, stride, stride)
      st.ctx.drawImage(st.animImg, frame.x, frame.y, stride, stride, dstX, dstY, stride, stride)
      dirty = true
    }

    if (dirty) {
      st.texture.needsUpdate = true
    }
  })

  return { map: resources.texture, normalMap: resources.normalMap }
}
