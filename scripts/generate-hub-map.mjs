/* global console */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const WIDTH = 40
const HEIGHT = 30
const TILE_SIZE = 32

const ground = Array(WIDTH * HEIGHT).fill(1)

// Cross paths: x in [19, 20], y in [14, 15]
for (let y = 0; y < HEIGHT; y++) {
  for (let x = 0; x < WIDTH; x++) {
    if (x === 19 || x === 20 || y === 14 || y === 15) {
      ground[y * WIDTH + x] = 2
    }
  }
}

// Central 6x6 plaza: x in [17..22], y in [12..17]
for (let y = 12; y <= 17; y++) {
  for (let x = 17; x <= 22; x++) {
    ground[y * WIDTH + x] = 3
  }
}

// 1-tile collision border
const collision = Array(WIDTH * HEIGHT).fill(0)
for (let y = 0; y < HEIGHT; y++) {
  for (let x = 0; x < WIDTH; x++) {
    if (x === 0 || x === WIDTH - 1 || y === 0 || y === HEIGHT - 1) {
      collision[y * WIDTH + x] = 1
    }
  }
}

let nextId = 1
const objects = []

// 4 buildings (4x3 tiles), one per quadrant
const buildings = [
  { name: 'facility-a', x: 8, y: 6 },
  { name: 'facility-b', x: 28, y: 6 },
  { name: 'facility-c', x: 8, y: 20 },
  { name: 'facility-d', x: 28, y: 20 },
]

for (const b of buildings) {
  objects.push({
    id: nextId++,
    name: b.name,
    type: 'building',
    x: b.x * TILE_SIZE,
    y: b.y * TILE_SIZE,
    width: 4 * TILE_SIZE,
    height: 3 * TILE_SIZE,
  })
}

// 25 deterministic trees along borders and clusters
const trees = [
  { name: 'pine', x: 3, y: 3 },
  { name: 'oak', x: 5, y: 3 },
  { name: 'pine', x: 3, y: 5 },
  { name: 'oak', x: 14, y: 3 },
  { name: 'pine', x: 16, y: 4 },
  { name: 'oak', x: 23, y: 4 },
  { name: 'pine', x: 25, y: 3 },
  { name: 'oak', x: 34, y: 3 },
  { name: 'pine', x: 36, y: 3 },
  { name: 'oak', x: 36, y: 5 },
  { name: 'pine', x: 3, y: 11 },
  { name: 'oak', x: 5, y: 12 },
  { name: 'pine', x: 34, y: 11 },
  { name: 'oak', x: 36, y: 12 },
  { name: 'pine', x: 3, y: 18 },
  { name: 'oak', x: 5, y: 18 },
  { name: 'pine', x: 34, y: 18 },
  { name: 'oak', x: 36, y: 18 },
  { name: 'pine', x: 3, y: 25 },
  { name: 'oak', x: 5, y: 26 },
  { name: 'pine', x: 14, y: 25 },
  { name: 'oak', x: 16, y: 26 },
  { name: 'pine', x: 24, y: 25 },
  { name: 'oak', x: 34, y: 26 },
  { name: 'pine', x: 36, y: 25 },
]

for (const t of trees) {
  objects.push({
    id: nextId++,
    name: t.name,
    type: 'tree',
    x: t.x * TILE_SIZE,
    y: t.y * TILE_SIZE,
    width: TILE_SIZE,
    height: TILE_SIZE,
  })
}

// Player spawn at (20, 26)
objects.push({
  id: nextId,
  name: 'spawn',
  type: 'spawn',
  x: 20 * TILE_SIZE,
  y: 26 * TILE_SIZE,
  width: TILE_SIZE,
  height: TILE_SIZE,
})

const mapJson = {
  compressionlevel: -1,
  height: HEIGHT,
  infinite: false,
  orientation: 'orthogonal',
  renderorder: 'right-down',
  tiledversion: '1.10.2',
  tileheight: TILE_SIZE,
  tilewidth: TILE_SIZE,
  type: 'map',
  version: '1.10',
  width: WIDTH,
  tilesets: [
    {
      firstgid: 1,
      name: 'ground',
      tilewidth: TILE_SIZE,
      tileheight: TILE_SIZE,
      tilecount: 3,
      columns: 3,
      image: '../sprites/ground.png',
      imagewidth: TILE_SIZE * 3,
      imageheight: TILE_SIZE,
    },
  ],
  layers: [
    {
      id: 1,
      name: 'ground',
      type: 'tilelayer',
      width: WIDTH,
      height: HEIGHT,
      opacity: 1,
      visible: true,
      x: 0,
      y: 0,
      data: ground,
    },
    {
      id: 2,
      name: 'collision',
      type: 'tilelayer',
      width: WIDTH,
      height: HEIGHT,
      opacity: 1,
      visible: true,
      x: 0,
      y: 0,
      data: collision,
    },
    {
      id: 3,
      name: 'objects',
      type: 'objectgroup',
      draworder: 'topdown',
      opacity: 1,
      visible: true,
      x: 0,
      y: 0,
      objects,
    },
  ],
}

const outPath = resolve('public/maps/hub.json')
mkdirSync(dirname(outPath), { recursive: true })
writeFileSync(outPath, `${JSON.stringify(mapJson, null, 2)}\n`, 'utf8')
console.log(`Generated ${outPath}`)
