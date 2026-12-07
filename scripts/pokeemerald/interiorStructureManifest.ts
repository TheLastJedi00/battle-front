import type { InteriorStructureOverrides, TilePos } from '../../src/logic/types'

const row = (y: number, xs: number[]): TilePos[] => xs.map((x) => ({ x, y }))
const range = (from: number, to: number): number[] =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i)

/**
 * Per-interior overrides for `classifyInteriorStructure` (Spec 028).
 *
 * Every one of the 47 Battle Frontier interiors has an entry (even `{}`) so the
 * manifest test can guarantee full coverage. Values were checked against the
 * original pokeemerald-expansion art (back wall rows, reception desks).
 */
export const INTERIOR_STRUCTURE_MANIFEST: Record<string, InteriorStructureOverrides> = {
  // Battle Tower (Spec 007)
  'battle-tower-lobby': {},
  'battle-tower-elevator': { wallRows: [0, 1, 2] },
  'battle-tower-corridor': {},
  'battle-tower-battle-room': { backWallHeight: 2 },
  'battle-tower-multi-partner-room': {},
  'battle-tower-multi-corridor': {},
  'battle-tower-multi-battle-room': { backWallHeight: 2 },

  // Battle Dome (Spec 008)
  'battle-dome-lobby': {
    receptionDesks: row(10, [...range(2, 4), ...range(6, 8), ...range(14, 16), ...range(18, 20)]),
  },
  'battle-dome-corridor': { wallRows: [0, 1, 2, 3] },
  'battle-dome-pre-battle-room': {},
  'battle-dome-battle-room': { wallRows: [0, 1, 2, 3] },

  // Battle Pyramid (Spec 009)
  'battle-pyramid-lobby': {
    backWallHeight: 4,
    receptionDesks: row(12, [...range(0, 6), ...range(8, 14)]),
  },
  'battle-pyramid-floor': { noBackWall: true },
  'battle-pyramid-top': { backWallHeight: 6, flatFurniture: true },

  // Battle Pike (Spec 010)
  'battle-pike-lobby': { backWallHeight: 3, receptionDesks: row(5, [4, 6]) },
  'battle-pike-corridor': { backWallHeight: 3 },
  'battle-pike-three-path-room': { backWallHeight: 3 },
  'battle-pike-room-normal': { backWallHeight: 3 },
  'battle-pike-room-wild-mons': { backWallHeight: 3 },
  'battle-pike-room-final': { backWallHeight: 3 },

  // Battle Factory (Spec 011)
  'battle-factory-lobby': { backWallHeight: 4 },
  'battle-factory-pre-battle-room': { backWallHeight: 4 },
  'battle-factory-battle-room': { wallRows: [0, 1] },

  // Battle Palace (Spec 012)
  'battle-palace-lobby': {
    wallRows: [0, 1, 2, 3],
    backWallHeight: 5,
    receptionDesks: row(6, [4, 6, 18, 20]),
  },
  'battle-palace-corridor': { backWallHeight: 4 },
  'battle-palace-battle-room': { backWallHeight: 2 },

  // Battle Arena (Spec 013)
  'battle-arena-lobby': {
    backWallHeight: 3,
    receptionDesks: row(7, [6, 8]),
    // Raised wooden stage behind the attendant: a low platform, not a tall block.
    furniture: [{ at: { x: 0, y: 4 }, kind: 'generic', height: 0.25 }],
  },
  'battle-arena-corridor': {},
  'battle-arena-battle-room': { backWallHeight: 3 },

  // Specs 014–020
  'exchange-service-corner': { backWallHeight: 2 },
  'reception-gate': { backWallHeight: 2 },
  'ranking-hall': {},
  'scotts-house': {},
  'artisan-cave-1f': { noBackWall: true },
  'artisan-cave-b1f': { noBackWall: true },
  'pokemon-center-1f': { backWallHeight: 2, receptionDesks: row(3, [4, 5, 6, 8, 9]) },
  'pokemon-center-2f': { backWallHeight: 2 },
  'poke-mart': { backWallHeight: 2 },

  // Lounges (Specs 021–027)
  'lounge-1': {},
  'lounge-2': {},
  'lounge-3': {},
  'lounge-4': {},
  'lounge-5': {},
  'lounge-6': {},
  'lounge-7': {},
  'lounge-8': {},
  'lounge-9': {},
}
