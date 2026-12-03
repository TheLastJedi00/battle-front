import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useMapStore } from './mapStore'

const validMapJson = {
  width: 2,
  height: 2,
  tilewidth: 32,
  tileheight: 32,
  layers: [
    { type: 'tilelayer', name: 'ground', data: [1, 1, 1, 1] },
    { type: 'tilelayer', name: 'collision', data: [0, 0, 0, 0] },
    {
      type: 'objectgroup',
      name: 'objects',
      objects: [{ id: 1, name: 'spawn', type: 'spawn', x: 0, y: 0, width: 32, height: 32 }],
    },
  ],
}

describe('mapStore', () => {
  beforeEach(() => {
    useMapStore.setState({ map: null, status: 'idle', error: undefined })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('carrega e parseia o mapa com sucesso', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => validMapJson,
      }),
    )

    await useMapStore.getState().load('/maps/hub.json')

    const state = useMapStore.getState()
    expect(state.status).toBe('ready')
    expect(state.map?.width).toBe(2)
    expect(state.error).toBeUndefined()
  })

  it('detecta e carrega mapa Battle Frontier version 2', async () => {
    const frontierJson = {
      version: 2,
      name: 'BattleFrontier_Outside',
      tileSize: 16,
      width: 2,
      height: 2,
      spawn: { x: 0, y: 0 },
      spawnElevation: 3,
      ground: [1, 1, 1, 1],
      overhead: [0, 0, 0, 0],
      blocked: [false, false, false, false],
      elevation: [3, 3, 3, 3],
      behaviors: [0, 0, 0, 0],
      warps: [],
      npcs: [],
      atlas: {
        groundUrl: '/maps/battle-frontier/ground-atlas.png',
        overheadUrl: '/maps/battle-frontier/overhead-atlas.png',
        cols: 32,
        rows: 1,
        tilePx: 16,
        paddingPx: 1,
        animations: [],
      },
      elevatedObjects: [],
    }

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => frontierJson,
      }),
    )

    await useMapStore.getState().load('/maps/battle-frontier/frontier.json')

    const state = useMapStore.getState()
    expect(state.status).toBe('ready')
    expect(state.map?.tileSize).toBe(16)
    expect(state.map?.atlas?.groundUrl).toBe('/maps/battle-frontier/ground-atlas.png')
  })

  it('marca status error quando fetch falha', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        statusText: 'Not Found',
      }),
    )

    await useMapStore.getState().load('/maps/missing.json')

    const state = useMapStore.getState()
    expect(state.status).toBe('error')
    expect(state.map).toBeNull()
    expect(state.error).toMatch(/404/)
  })
})
