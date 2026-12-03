import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { MapAtlasInfo } from '../logic/types'

export function useAnimatedAtlasTexture(
  baseUrl: string,
  atlas: MapAtlasInfo,
  layer: 'ground' | 'overhead',
): THREE.CanvasTexture {
  const stride = atlas.tilePx + atlas.paddingPx * 2
  const width = atlas.cols * stride
  const height = atlas.rows * stride

  const layerAnims = useMemo(
    () => atlas.animations.filter((a) => a.layer === layer && a.frames.length > 1),
    [atlas.animations, layer],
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
    return { texture, ctx }
  }, [width, height])

  const stateRef = useRef<{
    texture: THREE.CanvasTexture | null
    ctx: CanvasRenderingContext2D | null
    animImg: HTMLImageElement | null
    baseLoaded: boolean
    lastFrames: number[]
  }>({
    texture: null,
    ctx: null,
    animImg: null,
    baseLoaded: false,
    lastFrames: [],
  })

  useEffect(() => {
    let cancelled = false
    const st = stateRef.current
    st.texture = resources.texture
    st.ctx = resources.ctx
    st.baseLoaded = false
    st.animImg = null
    st.lastFrames = layerAnims.map(() => -1)

    const baseImg = new Image()
    baseImg.crossOrigin = 'anonymous'
    baseImg.onload = () => {
      if (cancelled || !st.ctx || !st.texture) return
      st.ctx.clearRect(0, 0, width, height)
      st.ctx.drawImage(baseImg, 0, 0)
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
  }, [baseUrl, atlas.animUrl, layerAnims, resources, width, height])

  useEffect(() => {
    return () => {
      resources.texture.dispose()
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

  return resources.texture
}
