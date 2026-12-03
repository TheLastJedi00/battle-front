import { beforeEach, describe, expect, it } from 'vitest'
import { MB_JUMP_SOUTH } from '../logic/behaviors'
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

  it('init define pos, facing down, moving false e moveKind walk', () => {
    const state = usePlayerStore.getState()
    expect(state.grid).toEqual({ pos: { x: 1, y: 1 }, facing: 'down' })
    expect(state.from).toEqual({ x: 1, y: 1 })
    expect(state.moving).toBe(false)
    expect(state.moveKind).toBe('walk')
  })

  it('step com caminho livre atualiza from, grid.pos, moving e retorna true', () => {
    const moved = usePlayerStore.getState().step(map, 'right')
    const state = usePlayerStore.getState()

    expect(moved).toBe(true)
    expect(state.from).toEqual({ x: 1, y: 1 })
    expect(state.grid).toEqual({ pos: { x: 2, y: 1 }, facing: 'right' })
    expect(state.moving).toBe(true)
    expect(state.moveKind).toBe('walk')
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

  it('step sobre ledge define moveKind jump e pula 2 tiles preservando elevation', () => {
    const ledgeMap: MapData = {
      width: 1,
      height: 3,
      ground: [1, 1, 1],
      blocked: [false, true, false],
      elevation: [3, 3, 3],
      behaviors: [0, MB_JUMP_SOUTH, 0],
      objects: [],
      spawn: { x: 0, y: 0 },
    }

    usePlayerStore.getState().init({ x: 0, y: 0 }, 3)
    const moved = usePlayerStore.getState().step(ledgeMap, 'down')
    const state = usePlayerStore.getState()

    expect(moved).toBe(true)
    expect(state.moveKind).toBe('jump')
    expect(state.from).toEqual({ x: 0, y: 0 })
    expect(state.grid).toEqual({ pos: { x: 0, y: 2 }, facing: 'down', elevation: 3 })
  })
})
