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
const loader = new THREE.TextureLoader()

function configurePixelTexture(tex: THREE.Texture): THREE.Texture {
  tex.magFilter = THREE.NearestFilter
  tex.minFilter = THREE.NearestFilter
  tex.generateMipmaps = false
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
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
