import { describe, expect, it } from 'vitest'
import { isInvalidChoiceError, type BattleEngine, type EngineFactory } from '../ports'
import type { BattleEvent, BattleOptions, BattleRequest, Choice, Side } from '../types'

function pickAutoChoice(req: BattleRequest): Choice {
  if (req.forceSwitch) {
    const target = req.switches.find((s) => !s.fainted && !s.active)
    if (!target) {
      throw new Error(`No valid switch target for ${req.side}`)
    }
    return { kind: 'switch', slot: target.slot }
  }
  const action = req.actions.find((a) => !a.disabled)
  if (!action) {
    const fallbackSwitch = req.switches.find((s) => !s.fainted && !s.active)
    if (!fallbackSwitch) {
      throw new Error(`No valid action or switch for ${req.side}`)
    }
    return { kind: 'switch', slot: fallbackSwitch.slot }
  }
  return { kind: 'action', index: action.index }
}

async function runAutoBattle(
  engine: BattleEngine,
  fixture: BattleOptions,
  maxSteps = 100,
): Promise<BattleEvent[]> {
  const allEvents: BattleEvent[] = [...(await engine.start(fixture))]
  const sides: Side[] = ['p1', 'p2']

  for (let step = 0; step < maxSteps; step++) {
    if (allEvents.some((e) => e.type === 'end')) break

    const reqs = await Promise.all(sides.map((s) => engine.request(s)))
    const pending: BattleRequest[] = reqs.filter((r): r is BattleRequest => r !== null)
    if (pending.length === 0) break

    for (const req of pending) {
      const events = await engine.choose(req.side, pickAutoChoice(req))
      allEvents.push(...events)
      if (allEvents.some((e) => e.type === 'end')) break
    }
  }

  return allEvents
}

export function describeEngineContract(
  name: string,
  factory: EngineFactory,
  fixture: BattleOptions,
) {
  describe(`BattleEngine contract: ${name}`, () => {
    it('start emite start como primeiro evento e um switch por lado', async () => {
      const { engine } = await factory()
      try {
        const events = await engine.start(fixture)
        expect(events[0]).toEqual({ type: 'start' })
        const switches = events.filter((e) => e.type === 'switch')
        expect(switches.some((e) => e.side === 'p1')).toBe(true)
        expect(switches.some((e) => e.side === 'p2')).toBe(true)
      } finally {
        await engine.dispose()
      }
    })

    it('após start, request(p1) e request(p2) não são null e listam ao menos uma ação', async () => {
      const { engine } = await factory()
      try {
        await engine.start(fixture)
        const r1 = await engine.request('p1')
        const r2 = await engine.request('p2')
        expect(r1).not.toBeNull()
        expect(r2).not.toBeNull()
        expect(r1!.actions.length).toBeGreaterThan(0)
        expect(r2!.actions.length).toBeGreaterThan(0)
      } finally {
        await engine.dispose()
      }
    })

    it('choose com índice inexistente rejeita com InvalidChoiceError', async () => {
      const { engine } = await factory()
      try {
        await engine.start(fixture)
        let caught: unknown
        try {
          await engine.choose('p1', { kind: 'action', index: 99 })
        } catch (err) {
          caught = err
        }
        expect(isInvalidChoiceError(caught)).toBe(true)
      } finally {
        await engine.dispose()
      }
    })

    it('num turno normal, o primeiro choose devolve [] e o segundo devolve eventos com turn', async () => {
      const { engine } = await factory()
      try {
        await engine.start(fixture)
        const r1 = (await engine.request('p1'))!
        const r2 = (await engine.request('p2'))!

        const first = await engine.choose('p1', pickAutoChoice(r1))
        expect(first).toEqual([])

        const second = await engine.choose('p2', pickAutoChoice(r2))
        expect(second.some((e) => e.type === 'turn')).toBe(true)
      } finally {
        await engine.dispose()
      }
    })

    it('é determinístico com o mesmo seed e as mesmas escolhas', async () => {
      const a = await factory()
      const b = await factory()
      try {
        const eventsA = await runAutoBattle(a.engine, fixture)
        const eventsB = await runAutoBattle(b.engine, fixture)
        expect(eventsA).toEqual(eventsB)
      } finally {
        await a.engine.dispose()
        await b.engine.dispose()
      }
    })

    it('termina em até 100 turnos com end, zera requests e todos creatureId existem no dex', async () => {
      const { engine, dex } = await factory()
      try {
        const events = await runAutoBattle(engine, fixture, 100)
        expect(events.some((e) => e.type === 'end')).toBe(true)
        expect(await engine.request('p1')).toBeNull()
        expect(await engine.request('p2')).toBeNull()

        const switches = events.filter((e) => e.type === 'switch')
        expect(switches.length).toBeGreaterThan(0)
        for (const sw of switches) {
          expect(dex.get(sw.creatureId), `dex.get(${sw.creatureId})`).toBeDefined()
        }
      } finally {
        await engine.dispose()
      }
    })

    it('rejeita choose após dispose', async () => {
      const { engine } = await factory()
      await engine.start(fixture)
      await engine.dispose()
      await expect(engine.choose('p1', { kind: 'action', index: 0 })).rejects.toThrow()
    })
  })
}
