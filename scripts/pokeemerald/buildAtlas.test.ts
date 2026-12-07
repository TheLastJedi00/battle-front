import { describe, expect, it } from 'vitest'
import { computeInteriorVoidSlots, detectVoidSlots } from './buildAtlas'

function makeAtlas(fill: (slot: number) => [number, number, number, number]) {
  const tilePx = 2
  const paddingPx = 1
  const cols = 3
  const rows = 1
  const stride = tilePx + paddingPx * 2
  const w = cols * stride
  const h = rows * stride
  const rgba = new Uint8Array(w * h * 4)
  for (let slot = 0; slot < cols; slot++) {
    const [r, g, b, a] = fill(slot)
    for (let y = 0; y < tilePx; y++) {
      for (let x = 0; x < tilePx; x++) {
        const px = slot * stride + paddingPx + x
        const py = paddingPx + y
        const o = (py * w + px) * 4
        rgba.set([r, g, b, a], o)
      }
    }
  }
  return { rgba, atlas: { cols, rows, tilePx, paddingPx } }
}

describe('detectVoidSlots', () => {
  it('returns slots whose pixels are all transparent or all near-black', () => {
    const { rgba, atlas } = makeAtlas((slot) =>
      slot === 0 ? [0, 0, 0, 255] : slot === 1 ? [200, 10, 10, 0] : [120, 160, 200, 255],
    )
    expect(detectVoidSlots(rgba, atlas)).toEqual([0, 1])
  })

  it('treats a dark but not black tile as non-void', () => {
    const { rgba, atlas } = makeAtlas((slot) => (slot === 2 ? [8, 8, 8, 255] : [40, 30, 20, 255]))
    expect(detectVoidSlots(rgba, atlas)).toEqual([2])
  })
})

describe('computeInteriorVoidSlots', () => {
  it('keeps a transparent ground slot out of void when its overhead layer has art', () => {
    const ground = makeAtlas(() => [0, 0, 0, 0])
    const overhead = makeAtlas((slot) => (slot === 1 ? [150, 120, 90, 255] : [0, 0, 0, 0]))
    expect(
      computeInteriorVoidSlots(ground.rgba, overhead.rgba, [false, true, true], ground.atlas),
    ).toEqual([0, 2])
  })
})
