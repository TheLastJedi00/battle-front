import { beforeEach, describe, expect, it } from 'vitest'
import type { MapData } from '../logic/types'
import { usePlayerStore } from './playerStore'

const map: MapData = {
  width: 3,
  height: 3,
  ground: Array(9).fill(1),
  blocked: [false, true, false, false, false, false, false, false, false],
  objects: [],
  spawn: { x: 1, y: 1 },
}

describe('playerStore', () => {
  beforeEach(() => {
    usePlayerStore.getState().init(map.spawn)
  })

  it('init define pos, facing down e moving false', () => {
    const state = usePlayerStore.getState()
    expect(state.grid).toEqual({ pos: { x: 1, y: 1 }, facing: 'down' })
    expect(state.from).toEqual({ x: 1, y: 1 })
    expect(state.moving).toBe(false)
  })

  it('step com caminho livre atualiza from, grid.pos, moving e retorna true', () => {
    const moved = usePlayerStore.getState().step(map, 'right')
    const state = usePlayerStore.getState()

    expect(moved).toBe(true)
    expect(state.from).toEqual({ x: 1, y: 1 })
    expect(state.grid).toEqual({ pos: { x: 2, y: 1 }, facing: 'right' })
    expect(state.moving).toBe(true)
  })

  it('step com destino bloqueado só altera facing e retorna false', () => {
    const moved = usePlayerStore.getState().step(map, 'up')
    const state = usePlayerStore.getState()

    expect(moved).toBe(false)
    expect(state.grid).toEqual({ pos: { x: 1, y: 1 }, facing: 'up' })
    expect(state.moving).toBe(false)
  })

  it('step é ignorado enquanto moving === true e finishStep encerra movimento', () => {
    expect(usePlayerStore.getState().step(map, 'right')).toBe(true)
    expect(usePlayerStore.getState().step(map, 'down')).toBe(false)
    expect(usePlayerStore.getState().grid.pos).toEqual({ x: 2, y: 1 })

    usePlayerStore.getState().finishStep()
    expect(usePlayerStore.getState().moving).toBe(false)
  })
})
