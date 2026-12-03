import { describe, expect, it } from 'vitest'
import type { MapAtlasInfo } from '../logic/types'
import { buildAtlasLayerGeometry } from './atlasGeometry'

const sampleAtlas: MapAtlasInfo = {
  groundUrl: '/ground.png',
  overheadUrl: '/overhead.png',
  cols: 4,
  rows: 2,
  tilePx: 16,
  paddingPx: 1,
  animations: [],
}

describe('buildAtlasLayerGeometry', () => {
  it('ignora índices 0 e cria 4 vértices + 6 índices por tile preenchido', () => {
    // 2x2 grid with 2 non-zero tiles: (0,0)=1 and (1,1)=5
    const geom = buildAtlasLayerGeometry([1, 0, 0, 5], 2, 2, sampleAtlas, 0.5)
    try {
      const pos = geom.getAttribute('position')
      const norm = geom.getAttribute('normal')
      const uv = geom.getAttribute('uv')
      const index = geom.getIndex()!

      expect(pos.count).toBe(8)
      expect(index.count).toBe(12)

      // First quad at (0,0) on y=0.5
      expect(pos.getX(0)).toBe(0)
      expect(pos.getY(0)).toBe(0.5)
      expect(pos.getZ(0)).toBe(0)
      expect(pos.getX(2)).toBe(1)
      expect(pos.getZ(2)).toBe(1)

      // Normal points +Y
      expect(norm.getX(0)).toBe(0)
      expect(norm.getY(0)).toBe(1)
      expect(norm.getZ(0)).toBe(0)

      // UV for slot 1 (col=1, row=0) in 4x2 atlas of stride 18 (72x36)
      // u0 = (18 + 1) / 72, u1 = (18 + 17) / 72, vTop = 1 - 1/36, vBot = 1 - 17/36
      expect(uv.getX(0)).toBeCloseTo(19 / 72, 6)
      expect(uv.getY(0)).toBeCloseTo(1 - 1 / 36, 6)
      expect(uv.getX(2)).toBeCloseTo(35 / 72, 6)
      expect(uv.getY(2)).toBeCloseTo(1 - 17 / 36, 6)
    } finally {
      geom.dispose()
    }
  })
})
