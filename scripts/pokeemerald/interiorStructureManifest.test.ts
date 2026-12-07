import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { INTERIOR_MAP_URLS } from '../../src/logic/interiorMap'
import type { TilePos } from '../../src/logic/types'
import { INTERIOR_STRUCTURE_MANIFEST } from './interiorStructureManifest'

const slugOf = (url: string) => url.split('/').pop()!.replace(/\.json$/, '')
const SLUGS = Object.values(INTERIOR_MAP_URLS).map(slugOf)
const PUBLIC_DIR = resolve(__dirname, '../../public')
const HAS_INTERIORS = SLUGS.every((s) => existsSync(resolve(PUBLIC_DIR, `maps/interiors/${s}.json`)))

describe('INTERIOR_STRUCTURE_MANIFEST', () => {
  it('cobre exatamente os 47 interiores registrados em INTERIOR_MAP_URLS', () => {
    expect(SLUGS).toHaveLength(47)
    expect(Object.keys(INTERIOR_STRUCTURE_MANIFEST).sort()).toEqual([...SLUGS].sort())
  })

  it.skipIf(!HAS_INTERIORS)('mantém todas as coordenadas e linhas dentro dos limites de cada mapa', () => {
    for (const slug of SLUGS) {
      const map = JSON.parse(
        readFileSync(resolve(PUBLIC_DIR, `maps/interiors/${slug}.json`), 'utf8'),
      ) as { width: number; height: number }
      const o = INTERIOR_STRUCTURE_MANIFEST[slug]
      const inside = (p: TilePos) => p.x >= 0 && p.y >= 0 && p.x < map.width && p.y < map.height
      const points = [
        ...(o.wallCells ?? []),
        ...(o.floorCells ?? []),
        ...(o.receptionDesks ?? []),
        ...(o.furniture ?? []).map((f) => f.at),
      ]
      for (const p of points) expect(inside(p), `${slug} (${p.x},${p.y})`).toBe(true)
      for (const y of o.wallRows ?? []) {
        expect(y >= 0 && y < map.height, `${slug} wallRow ${y}`).toBe(true)
      }
      if (o.backWallHeight !== undefined) {
        expect(o.backWallHeight).toBeGreaterThan(0)
        expect(o.backWallHeight).toBeLessThan(map.height)
      }
    }
  })
})
