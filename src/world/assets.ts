import * as THREE from 'three'
import { createPlaceholder } from './placeholders'

export type SpriteKey =
  | 'ground-1'
  | 'ground-2'
  | 'ground-3'
  | 'building-facility-a'
  | 'building-facility-b'
  | 'building-facility-c'
  | 'building-facility-d'
  | 'tree-pine'
  | 'tree-oak'
  | 'player'

export type SpriteMeta = {
  url?: string
  widthTiles: number
  heightTiles: number
  frames?: { cols: number; rows: number }
}

export const SPRITES: Record<SpriteKey, SpriteMeta> = {
  'ground-1': { widthTiles: 1, heightTiles: 1 },
  'ground-2': { widthTiles: 1, heightTiles: 1 },
  'ground-3': { widthTiles: 1, heightTiles: 1 },
  'building-facility-a': { widthTiles: 4, heightTiles: 4 },
  'building-facility-b': { widthTiles: 4, heightTiles: 4 },
  'building-facility-c': { widthTiles: 4, heightTiles: 4 },
  'building-facility-d': { widthTiles: 4, heightTiles: 4 },
  'tree-pine': { widthTiles: 1, heightTiles: 2 },
  'tree-oak': { widthTiles: 1, heightTiles: 2 },
  player: { widthTiles: 1, heightTiles: 1, frames: { cols: 3, rows: 4 } },
}

const textureCache = new Map<SpriteKey, THREE.Texture>()
const externalTextureCache = new Map<string, THREE.Texture>()
const imagePromiseCache = new Map<string, Promise<HTMLImageElement>>()
const loader = new THREE.TextureLoader()

function configurePixelTexture(tex: THREE.Texture): THREE.Texture {
  tex.magFilter = THREE.NearestFilter
  tex.minFilter = THREE.NearestFilter
  tex.generateMipmaps = false
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

/**
 * Troca a imagem de uma textura já enviada à GPU. O three aloca o armazenamento
 * imutável (`texStorage2D`) no primeiro upload; se a nova imagem tiver outro
 * tamanho, ela seria gravada num canto da alocação antiga e o `repeat`/`offset`
 * amostraria pixels errados (ex.: dois quadros da spritesheet). `dispose()`
 * força a realocação no próximo uso.
 */
export function swapTextureImage(tex: THREE.Texture, img: HTMLImageElement): void {
  const prev = tex.image as { width?: number; height?: number } | null | undefined
  if (!prev || prev.width !== img.width || prev.height !== img.height) {
    tex.dispose()
  }
  tex.image = img
  tex.needsUpdate = true
}

function loadCachedImage(url: string): Promise<HTMLImageElement> {
  let promise = imagePromiseCache.get(url)
  if (!promise) {
    promise = new Promise((resolveImg, rejectImg) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => resolveImg(img)
      img.onerror = (err) => rejectImg(err)
      img.src = url
    })
    imagePromiseCache.set(url, promise)
  }
  return promise
}

export function loadSpriteTexture(key: SpriteKey): THREE.Texture {
  const cached = textureCache.get(key)
  if (cached) return cached

  const meta = SPRITES[key]
  const tex = meta.url
    ? configurePixelTexture(loader.load(meta.url))
    : configurePixelTexture(createPlaceholder(key, meta))

  textureCache.set(key, tex)
  return tex
}

export function loadExternalSpriteTexture(
  url: string,
  fallbackKey: SpriteKey = 'building-facility-a',
): THREE.Texture {
  const cached = externalTextureCache.get(url)
  if (cached) return cached

  const fallback = loadSpriteTexture(fallbackKey)
  const tex = configurePixelTexture(new THREE.Texture(fallback.image))
  externalTextureCache.set(url, tex)

  void loadCachedImage(url)
    .then((img) => swapTextureImage(tex, img))
    .catch(() => {
      // keep placeholder fallback image
    })

  return tex
}

export function createExternalSpriteSheetTexture(
  url: string,
  cols: number,
  rows: number,
  fallbackKey: SpriteKey = 'player',
): THREE.Texture {
  const fallback = loadSpriteTexture(fallbackKey)
  const tex = configurePixelTexture(new THREE.Texture(fallback.image))
  tex.repeat.set(1 / cols, 1 / rows)
  tex.offset.set(0, 1 - 1 / rows)

  void loadCachedImage(url)
    .then((img) => swapTextureImage(tex, img))
    .catch(() => {
      // keep placeholder fallback image
    })

  return tex
}
