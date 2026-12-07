import { describe, expect, it } from 'vitest'
import {
  classifyInteriorStructure,
  computeReachable,
  FACADE_SPRITE_OFFSET,
  projectOntoFacade,
} from './interiorStructure'
import type { InteriorStructureOverrides, TilePos } from './types'

const MB_COUNTER = 0x80

/**
 * Builds a synthetic interior from ASCII rows:
 *  `#` blocked, `.` floor, `C` MB_COUNTER (blocked), `0` empty slot (void),
 *  `W` warp (floor + seed), `F` floor with a distinct slot (to test floorFillSlot).
 */
function makeGrid(rows: string[], overrides?: InteriorStructureOverrides, extraSeeds: TilePos[] = []) {
  const height = rows.length
  const width = rows[0].length
  const ground: number[] = []
  const blocked: boolean[] = []
  const behaviors: number[] = []
  const seeds: TilePos[] = [...extraSeeds]
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const ch = rows[y][x]
      ground.push(ch === '0' ? 0 : ch === '#' ? 2 : ch === 'C' ? 3 : ch === 'F' ? 4 : 1)
      blocked.push(ch === '#' || ch === 'C')
      behaviors.push(ch === 'C' ? MB_COUNTER : 0)
      if (ch === 'W') seeds.push({ x, y })
    }
  }
  const input = {
    width,
    height,
    ground,
    blocked,
    behaviors,
    mbCounter: MB_COUNTER,
    seeds,
    voidSlots: [] as number[],
    overrides,
  }
  return { input, result: () => classifyInteriorStructure(input) }
}

const kindsAsRows = (kinds: string[], width: number): string[] => {
  const map: Record<string, string> = { floor: '.', wall: 'w', counter: 'c', furniture: 'f', void: '0' }
  const rows: string[] = []
  for (let i = 0; i < kinds.length; i += width) {
    rows.push(
      kinds
        .slice(i, i + width)
        .map((k) => map[k])
        .join(''),
    )
  }
  return rows
}

describe('computeReachable', () => {
  it('flood-fills 4-neighbour floor from seeds without crossing blocked cells', () => {
    const blocked = [false, true, false, false, true, false, false, false, false]
    const r = computeReachable(3, 3, blocked, [{ x: 0, y: 2 }])
    expect(r).toEqual([true, false, true, true, false, true, true, true, true])
  })

  it('marks a blocked seed as reachable but does not expand from it', () => {
    const blocked = [true, false, false, false]
    const r = computeReachable(2, 2, blocked, [{ x: 0, y: 0 }])
    expect(r).toEqual([true, false, false, false])
  })
})

describe('classifyInteriorStructure', () => {
  it('turns fully blocked top rows into back wall with per-column heights', () => {
    const { result } = makeGrid(['#####', '#####', '#####', '.....', '..W..'])
    const s = result()
    expect(kindsAsRows(s.cellKinds, 5)).toEqual(['wwwww', 'wwwww', 'wwwww', '.....', '.....'])
    expect(s.wallHeights).toEqual([3, 3, 3, 3, 3])
  })

  it('treats a free but unreachable top row as wall (Battle Palace Lobby layout)', () => {
    const { result } = makeGrid(['.....', '#####', '.....', '..W..'])
    const s = result()
    expect(kindsAsRows(s.cellKinds, 5)).toEqual(['wwwww', 'wwwww', '.....', '.....'])
    expect(s.wallHeights).toEqual([2, 2, 2, 2, 2])
  })

  it('uses wallRows for rooms without collision (Battle Dome Battle Room layout)', () => {
    const { result } = makeGrid(['.....', '.....', '.....', '..W..'], { wallRows: [0, 1] })
    const s = result()
    expect(kindsAsRows(s.cellKinds, 5)).toEqual(['wwwww', 'wwwww', '.....', '.....'])
    expect(s.wallHeights).toEqual([2, 2, 2, 2, 2])
  })

  it('honours wallCells and noBackWall', () => {
    const { result } = makeGrid(['#...#', '.....', '..W..'], {
      noBackWall: true,
      wallCells: [{ x: 2, y: 0 }],
    })
    const s = result()
    expect(kindsAsRows(s.cellKinds, 5)).toEqual(['f.w.f', '.....', '.....'])
  })

  it('extends the wall with interior wall runs that hang from it above reachable floor', () => {
    const { result } = makeGrid(['#####', '#####', '.#.#.', '.#.#.', '..W..'])
    const s = result()
    expect(kindsAsRows(s.cellKinds, 5)).toEqual(['wwwww', 'wwwww', '.w.w.', '.w.w.', '.....'])
    expect(s.wallHeights).toEqual([2, 4, 2, 4, 2])
  })

  it('classifies MB_COUNTER and reception desks as counters grouped in segments', () => {
    const { result } = makeGrid(
      ['#######', '.......', 'CCC.##.', '.......', '...W...'],
      { receptionDesks: [{ x: 4, y: 2 }, { x: 5, y: 2 }] },
      [{ x: 0, y: 1 }],
    )
    const s = result()
    expect(kindsAsRows(s.cellKinds, 7)).toEqual(['wwwwwww', '.......', 'ccc.cc.', '.......', '.......'])
    expect(s.counters).toHaveLength(2)
    expect(s.counters[0].cells).toHaveLength(3)
    expect(s.counters[0].height).toBeCloseTo(0.9)
    expect(s.counters[1].cells).toEqual([
      { x: 4, y: 2 },
      { x: 5, y: 2 },
    ])
  })

  it('stops the back wall scan at counters', () => {
    const { result } = makeGrid(['###', '#C#', '.W.'])
    const s = result()
    expect(kindsAsRows(s.cellKinds, 3)).toEqual(['www', 'wcw', '...'])
    expect(s.wallHeights).toEqual([2, 1, 2])
  })

  it('groups loose blocked cells into furniture components with manifest kinds', () => {
    const { result } = makeGrid(['#######', '.......', '.##..#.', '.##....', '...W...'], {
      furniture: [{ at: { x: 2, y: 3 }, kind: 'shelf' }],
    })
    const s = result()
    expect(kindsAsRows(s.cellKinds, 7)).toEqual(['wwwwwww', '.......', '.ff..f.', '.ff....', '.......'])
    expect(s.furniture).toHaveLength(2)
    const shelf = s.furniture.find((f) => f.minX === 1)!
    expect(shelf).toMatchObject({ kind: 'shelf', height: 1.6, minX: 1, minY: 2, maxX: 2, maxY: 3 })
    expect(shelf.cells).toHaveLength(4)
    const generic = s.furniture.find((f) => f.minX === 5)!
    expect(generic).toMatchObject({ kind: 'generic', height: 0.75, id: 'furn-5-2' })
  })

  it('allows a manifest height override for furniture', () => {
    const { result } = makeGrid(['###', '...', '.#.', '.W.'], {
      furniture: [{ at: { x: 1, y: 2 }, kind: 'table', height: 0.4 }],
    })
    expect(result().furniture[0]).toMatchObject({ kind: 'table', height: 0.4 })
  })

  it('marks empty slot 0 and voidSlots as void and skips them in wall heights', () => {
    const { input } = makeGrid(['00000', '#####', '.....', '..W..'])
    input.ground[2 * 5 + 4] = 9
    input.voidSlots = [9]
    const s = classifyInteriorStructure(input)
    expect(kindsAsRows(s.cellKinds, 5)).toEqual(['00000', 'wwwww', '....0', '.....'])
    expect(s.wallHeights).toEqual([1, 1, 1, 1, 1])
  })

  it('floorCells force floor with the highest priority after void', () => {
    const { result } = makeGrid(['###', '#.#', '.W.'], { floorCells: [{ x: 0, y: 1 }] })
    const s = result()
    expect(kindsAsRows(s.cellKinds, 3)).toEqual(['www', '..w', '...'])
  })

  it('uses the most frequent reachable floor slot as floorFillSlot', () => {
    const { result } = makeGrid(['###', 'FFF', 'FW.'])
    expect(result().floorFillSlot).toBe(4)
  })

  it('caps the back wall scan with backWallHeight; deeper blocked cells become furniture', () => {
    const { result } = makeGrid(['#####', '#####', '#####', '#...#', '..W..'], { backWallHeight: 2 })
    const s = result()
    expect(kindsAsRows(s.cellKinds, 5)).toEqual(['wwwww', 'wwwww', 'fffff', 'f...f', '.....'])
    expect(s.wallHeights).toEqual([2, 2, 2, 2, 2])
  })

  it('continues the scan below forced wall rows', () => {
    const { result } = makeGrid(['.....', '.....', '##.##', '..W..'], { wallRows: [0, 1] })
    const s = result()
    expect(kindsAsRows(s.cellKinds, 5)).toEqual(['wwwww', 'wwwww', 'ww.ww', '.....'])
  })

  it('flatFurniture keeps leftover blocked cells flat as floor', () => {
    const { result } = makeGrid(['###', '...', '.#.', '.W.'], { flatFurniture: true })
    const s = result()
    expect(kindsAsRows(s.cellKinds, 3)).toEqual(['www', '...', '...', '...'])
    expect(s.furniture).toHaveLength(0)
  })

  it('ignores reception desks on walkable cells', () => {
    const { result } = makeGrid(['###', '...', '.W.'], { receptionDesks: [{ x: 0, y: 1 }] })
    expect(result().counters).toHaveLength(0)
  })

  it('is pure: never mutates collision, behaviors or ground', () => {
    const { input } = makeGrid(['###', '.C.', '.W.'])
    const snapshot = JSON.stringify([input.blocked, input.behaviors, input.ground])
    classifyInteriorStructure(input)
    expect(JSON.stringify([input.blocked, input.behaviors, input.ground])).toBe(snapshot)
  })
})

describe('projectOntoFacade', () => {
  it('lifts a sprite on a wall cell onto the facade plane in front of the run', () => {
    const { result } = makeGrid(['###', '###', '###', '.W.'])
    const s = result()
    expect(projectOntoFacade(s, 3, 4, 1, 0)).toEqual({ lift: 2, z: 3 + FACADE_SPRITE_OFFSET })
    expect(projectOntoFacade(s, 3, 4, 1, 2)).toEqual({ lift: 0, z: 3 + FACADE_SPRITE_OFFSET })
    expect(projectOntoFacade(s, 3, 4, 1, 3)).toBeNull()
    expect(projectOntoFacade(s, 3, 4, 9, 9)).toBeNull()
  })
})
