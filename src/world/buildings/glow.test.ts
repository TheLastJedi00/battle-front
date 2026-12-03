import { describe, expect, it } from 'vitest'
import { DAY_GLOW_CAP, dayGlow } from './glow'

describe('dayGlow', () => {
  it('mantém o canal mais forte abaixo do limiar do bloom', () => {
    const [r, g, b] = dayGlow([1.65, 1.5, 0.32])
    expect(Math.max(r, g, b)).toBeCloseTo(DAY_GLOW_CAP)
    expect(DAY_GLOW_CAP).toBeLessThan(1.05)
  })

  it('preserva a proporção entre os canais (mesmo tom)', () => {
    const [r, g, b] = dayGlow([0.42, 0.92, 1.55])
    expect(r / b).toBeCloseTo(0.42 / 1.55)
    expect(g / b).toBeCloseTo(0.92 / 1.55)
  })

  it('não altera cores que já estão abaixo do teto', () => {
    expect(dayGlow([0.5, 0.6, 0.7])).toEqual([0.5, 0.6, 0.7])
  })
})
