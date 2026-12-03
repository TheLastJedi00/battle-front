import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { MetatileDef } from '../../src/logic/pokeemerald/metatiles'
import type { IndexedImage, Palette16 } from '../../src/logic/pokeemerald/palette'
import type { StitchedPokeMap } from '../../src/logic/pokeemerald/stitch'
import type { LoadedTileset } from './buildAtlas'
import { extractElevatedObjects } from './elevatedObjects'

function makeDummyTileset(): LoadedTileset {
  const tiles: IndexedImage = {
    width: 128,
    height: 16,
    indices: new Uint8Array(128 * 16).fill(1),
  }
  const sub = { tileIndex: 0, flipH: false, flipV: false, paletteId: 0 }
  const def: MetatileDef = {
    bottom: [sub, sub, sub, sub],
    top: [sub, sub, sub, sub],
  }
  const pal: Palette16 = Array.from({ length: 16 }, (_, i) => [i * 15, i * 10, i * 5])
  return {
    tiles,
    metatiles: [def, def],
    attributes: [
      { behavior: 0, layerType: 0 },
      { behavior: 0, layerType: 1 },
    ],
    palettes: Array.from({ length: 16 }, () => pal),
  }
}

describe('extractElevatedObjects', () => {
  it('gera PNG recortado da fachada, limpa overhead na pegada e retorna ElevatedObject', () => {
    const tmpDir = mkdtempSync(join(tmpdir(), 'frontier-25d-'))
    try {
      const ts = makeDummyTileset()
      const stitched: StitchedPokeMap = {
        width: 4,
        height: 4,
        westOrigin: { x: 0, y: 0 },
        eastOrigin: { x: 4, y: 0 },
        cells: Array.from({ length: 16 }, (_, i) => ({
          metatileId: i < 8 ? 0 : 1,
          collision: i >= 4 && i < 8 ? 1 : 0,
          elevation: 3,
        })),
        warps: [],
        npcs: [],
      }

      const groundGrid = Array(16).fill(2)
      const overheadGrid = Array(16).fill(5)

      const objects = extractElevatedObjects(
        stitched,
        groundGrid,
        overheadGrid,
        ts,
        ts,
        ts,
        tmpDir,
        [{ id: 'test-tower', x: 1, y: 1, w: 2, h: 2, heightTiles: 3 }],
      )

      expect(objects).toHaveLength(1)
      expect(objects[0]).toMatchObject({
        id: 'test-tower',
        spriteUrl: '/sprites/pokeemerald/objects/test-tower.png',
        x: 1,
        y: 1,
        w: 2,
        h: 2,
        heightTiles: 3,
      })
      expect(existsSync(join(tmpDir, 'test-tower.png'))).toBe(true)
      // Overhead cleared inside footprint (1,1) and (2,1)
      expect(overheadGrid[1 * 4 + 1]).toBe(0)
      expect(overheadGrid[1 * 4 + 2]).toBe(0)
      // Outside footprint untouched
      expect(overheadGrid[0]).toBe(5)
    } finally {
      rmSync(tmpDir, { recursive: true, force: true })
    }
  })
})
