export type SubTileEntry = {
  tileIndex: number
  flipH: boolean
  flipV: boolean
  paletteId: number
}

export type MetatileDef = {
  bottom: [SubTileEntry, SubTileEntry, SubTileEntry, SubTileEntry]
  middle?: [SubTileEntry, SubTileEntry, SubTileEntry, SubTileEntry]
  top: [SubTileEntry, SubTileEntry, SubTileEntry, SubTileEntry]
}

export type MetatileLayerType = 0 | 1 | 2 // 0 = Normal, 1 = Covered, 2 = Split

export type MetatileAttribute = {
  behavior: number
  layerType: MetatileLayerType
}

export type MapBinCell = {
  metatileId: number
  collision: number
  elevation: number
}

function decodeSubTile(word: number): SubTileEntry {
  return {
    tileIndex: word & 0x03ff,
    flipH: (word & 0x0400) !== 0,
    flipV: (word & 0x0800) !== 0,
    paletteId: (word >> 12) & 0x0f,
  }
}

export function parseMetatiles(bytes: Uint8Array, layersPerMetatile: 2 | 3 = 2): MetatileDef[] {
  const wordsPerMetatile = layersPerMetatile * 4
  const bytesPerMetatile = wordsPerMetatile * 2
  const count = Math.floor(bytes.byteLength / bytesPerMetatile)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const result: MetatileDef[] = []

  for (let i = 0; i < count; i++) {
    const base = i * bytesPerMetatile
    const readQuad = (offsetWords: number): [SubTileEntry, SubTileEntry, SubTileEntry, SubTileEntry] => [
      decodeSubTile(view.getUint16(base + offsetWords * 2, true)),
      decodeSubTile(view.getUint16(base + (offsetWords + 1) * 2, true)),
      decodeSubTile(view.getUint16(base + (offsetWords + 2) * 2, true)),
      decodeSubTile(view.getUint16(base + (offsetWords + 3) * 2, true)),
    ]

    if (layersPerMetatile === 3) {
      result.push({
        bottom: readQuad(0),
        middle: readQuad(4),
        top: readQuad(8),
      })
    } else {
      result.push({
        bottom: readQuad(0),
        top: readQuad(4),
      })
    }
  }

  return result
}

export function parseMetatileAttributes(
  bytes: Uint8Array,
  metatileCount: number,
): MetatileAttribute[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const is32Bit = bytes.byteLength >= metatileCount * 4
  const result: MetatileAttribute[] = []

  for (let i = 0; i < metatileCount; i++) {
    if (is32Bit) {
      const val = view.getUint32(i * 4, true)
      const behavior = val & 0x01ff
      const rawLayer = (val >>> 29) & 0x03
      const layerType = (rawLayer > 2 ? 0 : rawLayer) as MetatileLayerType
      result.push({ behavior, layerType })
    } else {
      const val = view.getUint16(i * 2, true)
      const behavior = val & 0x00ff
      const rawLayer = (val >>> 12) & 0x0f
      const layerType = (rawLayer > 2 ? 0 : rawLayer) as MetatileLayerType
      result.push({ behavior, layerType })
    }
  }

  return result
}

export function parseMapBin(bytes: Uint8Array, width: number, height: number): MapBinCell[] {
  const expectedBytes = width * height * 2
  if (bytes.byteLength !== expectedBytes) {
    throw new Error(
      `Invalid map.bin byte size: expected ${expectedBytes} (${width}x${height}x2), got ${bytes.byteLength}`,
    )
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const cells: MapBinCell[] = new Array(width * height)
  for (let i = 0; i < width * height; i++) {
    const word = view.getUint16(i * 2, true)
    cells[i] = {
      metatileId: word & 0x03ff,
      collision: (word >>> 10) & 0x03,
      elevation: (word >>> 12) & 0x0f,
    }
  }
  return cells
}

export function parseBehaviorsHeader(headerText: string): Record<string, number> {
  const map: Record<string, number> = {}
  const regex = /^\s*#define\s+(MB_[A-Z0-9_]+)\s+(0x[0-9a-fA-F]+|\d+)/gm
  let match: RegExpExecArray | null
  while ((match = regex.exec(headerText)) !== null) {
    const name = match[1]
    const rawVal = match[2]
    map[name] = rawVal.startsWith('0x') || rawVal.startsWith('0X')
      ? Number.parseInt(rawVal.slice(2), 16)
      : Number.parseInt(rawVal, 10)
  }
  return map
}
