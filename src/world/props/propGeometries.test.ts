import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { createFacetedBoulderGeometry } from './propGeometries'

function positionsOf(geo: THREE.BufferGeometry): number[] {
  return Array.from(geo.getAttribute('position').array as Float32Array)
}

describe('createFacetedBoulderGeometry', () => {
  it('é determinística para a mesma semente', () => {
    expect(positionsOf(createFacetedBoulderGeometry(0.6, 7))).toEqual(
      positionsOf(createFacetedBoulderGeometry(0.6, 7)),
    )
  })

  it('muda de forma com outra semente', () => {
    expect(positionsOf(createFacetedBoulderGeometry(0.6, 7))).not.toEqual(
      positionsOf(createFacetedBoulderGeometry(0.6, 8)),
    )
  })

  it('mantém a malha fechada: vértices coincidentes recebem o mesmo deslocamento', () => {
    const base = new THREE.IcosahedronGeometry(0.6, 1)
    const basePos = positionsOf(base)
    const pos = positionsOf(createFacetedBoulderGeometry(0.6, 3))
    const seen = new Map<string, string>()
    for (let i = 0; i < basePos.length; i += 3) {
      const key = basePos.slice(i, i + 3).map((v) => v.toFixed(4)).join(',')
      const moved = pos.slice(i, i + 3).map((v) => v.toFixed(5)).join(',')
      const prev = seen.get(key)
      if (prev) expect(moved).toBe(prev)
      else seen.set(key, moved)
    }
  })

  it('apoia a base no chão (y mínimo = 0) e tem normais facetadas', () => {
    const geo = createFacetedBoulderGeometry(0.6, 5)
    geo.computeBoundingBox()
    expect(geo.boundingBox!.min.y).toBeCloseTo(0, 5)
    expect(geo.getAttribute('normal')).toBeDefined()
  })
})
