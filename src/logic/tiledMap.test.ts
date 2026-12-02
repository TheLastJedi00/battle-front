import { describe, expect, it } from 'vitest'
import { parseTiledMap, type TiledMapJson } from './tiledMap'

function createFixture(): TiledMapJson {
  return {
    width: 4,
    height: 3,
    tilewidth: 32,
    tileheight: 32,
    layers: [
      {
        type: 'tilelayer',
        name: 'ground',
        data: [1, 1, 2, 1, 1, 3, 2, 1, 1, 1, 1, 1],
      },
      {
        type: 'tilelayer',
        name: 'collision',
        data: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      },
      {
        type: 'objectgroup',
        name: 'objects',
        objects: [
          {
            id: 1,
            name: 'facility-a',
            type: 'building',
            x: 64,
            y: 0,
            width: 64,
            height: 32,
          },
          {
            id: 2,
            name: 'pine',
            class: 'tree',
            x: 0,
            y: 64,
            width: 32,
            height: 32,
          },
          {
            id: 3,
            name: 'player-spawn',
            type: 'spawn',
            x: 32,
            y: 64,
            width: 32,
            height: 32,
          },
        ],
      },
    ],
  }
}

describe('parseTiledMap', () => {
  it('lê width, height e copia ground', () => {
    const fixture = createFixture()
    const map = parseTiledMap(fixture)

    expect(map.width).toBe(4)
    expect(map.height).toBe(3)
    expect(map.ground).toEqual([1, 1, 2, 1, 1, 3, 2, 1, 1, 1, 1, 1])
    const groundLayer = fixture.layers[0]
    if (groundLayer.data) {
      groundLayer.data[0] = 99
    }
    expect(map.ground[0]).toBe(1)
  })

  it('marca collision != 0 como blocked', () => {
    const map = parseTiledMap(createFixture())
    expect(map.blocked[0]).toBe(true)
    expect(map.blocked[1]).toBe(false)
  })

  it('converte building e tree de px para tiles, lê type/class e variant, e bloqueia área ocupada', () => {
    const map = parseTiledMap(createFixture())

    expect(map.objects).toEqual([
      { id: 1, kind: 'building', variant: 'facility-a', x: 2, y: 0, w: 2, h: 1 },
      { id: 2, kind: 'tree', variant: 'pine', x: 0, y: 2, w: 1, h: 1 },
    ])
    // building ocupa (2,0) e (3,0) -> índices 2 e 3
    expect(map.blocked[2]).toBe(true)
    expect(map.blocked[3]).toBe(true)
    // tree ocupa (0,2) -> índice 8
    expect(map.blocked[8]).toBe(true)
  })

  it('define spawn e não inclui spawn em objects', () => {
    const map = parseTiledMap(createFixture())
    expect(map.spawn).toEqual({ x: 1, y: 2 })
    expect(map.objects.find((o) => (o.kind as string) === 'spawn')).toBeUndefined()
  })

  it('lança erro quando falta uma camada', () => {
    const fixture = createFixture()
    fixture.layers = fixture.layers.filter((l) => l.name !== 'collision')
    expect(() => parseTiledMap(fixture)).toThrow(/collision/i)
  })

  it('lança erro quando tilewidth !== 32', () => {
    const fixture = createFixture()
    fixture.tilewidth = 16
    expect(() => parseTiledMap(fixture)).toThrow(/32/)
  })

  it('lança erro quando não há spawn', () => {
    const fixture = createFixture()
    const objLayer = fixture.layers.find((l) => l.name === 'objects')!
    objLayer.objects = objLayer.objects!.filter((o) => o.type !== 'spawn')
    expect(() => parseTiledMap(fixture)).toThrow(/spawn/i)
  })
})
