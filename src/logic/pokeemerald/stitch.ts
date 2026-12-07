import type { MapBinCell } from './metatiles'

export const PRIMARY_METATILE_COUNT = 512
export const SECONDARY_WEST_OFFSET = 512
export const SECONDARY_EAST_OFFSET = 1024

export type RawWarpEvent = {
  x: number
  y: number
  destMap: string
  destWarpId: number
}

export type RawNpcEvent = {
  id: string
  x: number
  y: number
  elevation: number
  graphicsId: string
  movementType: string
  movementRangeX?: number
  movementRangeY?: number
  scriptId?: string
  flag?: string
}

export type RawSignEvent = {
  id: string
  x: number
  y: number
  scriptId: string
}

export type RawPokeMapInput = {
  width: number
  height: number
  cells: MapBinCell[]
  borderMetatiles: number[]
  borderWidth: number
  borderHeight: number
  warps: RawWarpEvent[]
  npcs: RawNpcEvent[]
  signs?: RawSignEvent[]
}

export type StitchedPokeMap = {
  width: number
  height: number
  westOrigin: { x: number; y: number }
  eastOrigin: { x: number; y: number }
  cells: MapBinCell[]
  warps: RawWarpEvent[]
  npcs: RawNpcEvent[]
  signs: RawSignEvent[]
}

function remapMetatileId(rawId: number, isEast: boolean): number {
  if (rawId < PRIMARY_METATILE_COUNT) {
    return rawId
  }
  const localSecondary = rawId - PRIMARY_METATILE_COUNT
  return (isEast ? SECONDARY_EAST_OFFSET : SECONDARY_WEST_OFFSET) + localSecondary
}

function pickBorderMetatile(
  map: RawPokeMapInput,
  gx: number,
  gy: number,
  isEast: boolean,
): number {
  const bw = Math.max(1, map.borderWidth)
  const bh = Math.max(1, map.borderHeight)
  const bx = ((gx % bw) + bw) % bw
  const by = ((gy % bh) + bh) % bh
  const raw = map.borderMetatiles[by * bw + bx] ?? 0
  return remapMetatileId(raw, isEast)
}

export function stitchHorizontalMaps(
  west: RawPokeMapInput,
  east: RawPokeMapInput,
  eastOffsetY: number,
): StitchedPokeMap {
  const minY = Math.min(0, eastOffsetY)
  const maxY = Math.max(west.height, eastOffsetY + east.height)

  const westOrigin = { x: 0, y: -minY }
  const eastOrigin = { x: west.width, y: eastOffsetY - minY }
  const width = west.width + east.width
  const height = maxY - minY

  const cells: MapBinCell[] = new Array(width * height)

  for (let gy = 0; gy < height; gy++) {
    for (let gx = 0; gx < width; gx++) {
      const idx = gy * width + gx
      const isEastColumn = gx >= west.width

      if (!isEastColumn) {
        const wy = gy - westOrigin.y
        if (wy >= 0 && wy < west.height) {
          const src = west.cells[wy * west.width + gx]
          cells[idx] = {
            metatileId: remapMetatileId(src.metatileId, false),
            collision: src.collision,
            elevation: src.elevation,
          }
        } else {
          cells[idx] = {
            metatileId: pickBorderMetatile(west, gx, gy, false),
            collision: 1,
            elevation: 0,
          }
        }
      } else {
        const ex = gx - eastOrigin.x
        const ey = gy - eastOrigin.y
        if (ey >= 0 && ey < east.height) {
          const src = east.cells[ey * east.width + ex]
          cells[idx] = {
            metatileId: remapMetatileId(src.metatileId, true),
            collision: src.collision,
            elevation: src.elevation,
          }
        } else {
          cells[idx] = {
            metatileId: pickBorderMetatile(east, gx, gy, true),
            collision: 1,
            elevation: 0,
          }
        }
      }
    }
  }

  const warps: RawWarpEvent[] = [
    ...west.warps.map((w) => ({
      ...w,
      x: w.x + westOrigin.x,
      y: w.y + westOrigin.y,
    })),
    ...east.warps.map((w) => ({
      ...w,
      x: w.x + eastOrigin.x,
      y: w.y + eastOrigin.y,
    })),
  ]

  const npcs: RawNpcEvent[] = [
    ...west.npcs.map((n) => ({
      ...n,
      x: n.x + westOrigin.x,
      y: n.y + westOrigin.y,
    })),
    ...east.npcs.map((n) => ({
      ...n,
      x: n.x + eastOrigin.x,
      y: n.y + eastOrigin.y,
    })),
  ]

  const signs: RawSignEvent[] = [
    ...(west.signs ?? []).map((s) => ({
      ...s,
      x: s.x + westOrigin.x,
      y: s.y + westOrigin.y,
    })),
    ...(east.signs ?? []).map((s) => ({
      ...s,
      x: s.x + eastOrigin.x,
      y: s.y + eastOrigin.y,
    })),
  ]

  return {
    width,
    height,
    westOrigin,
    eastOrigin,
    cells,
    warps,
    npcs,
    signs,
  }
}
