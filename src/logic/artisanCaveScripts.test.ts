import { describe, expect, it } from 'vitest'
import { buildArtisanCaveInteractionSteps } from './artisanCaveScripts'
import { createNpcRuntimeState } from './npcMovement'

describe('artisanCaveScripts', () => {
  it('coleta Poké Ball Common_EventScript_FindItem com hideNpc, setFlag e nome do item', () => {
    const ball = createNpcRuntimeState(
      {
        id: 'artisan-cave-b1f-npc-0',
        x: 32,
        y: 38,
        elevation: 3,
        spriteKey: 'item_ball',
        facing: 'down',
        movementType: 'MOVEMENT_TYPE_LOOK_AROUND',
        scriptId: 'Common_EventScript_FindItem',
        flag: 'FLAG_ITEM_ARTISAN_CAVE_B1F_HP_UP',
      },
      () => 0.5,
    )
    const steps = buildArtisanCaveInteractionSteps({ kind: 'npc', npc: ball }, {}, 'BRENDAN')
    expect(steps).not.toBeNull()
    expect(steps!.some((s) => s.type === 'hideNpc' && s.npcId === ball.id)).toBe(true)
    expect(
      steps!.some(
        (s) => s.type === 'setFlag' && s.flag === 'FLAG_ITEM_ARTISAN_CAVE_B1F_HP_UP' && s.value,
      ),
    ).toBe(true)
    const text = steps!
      .filter((s) => s.type === 'message')
      .flatMap((s) => s.pages.flat())
      .join(' ')
    expect(text).toContain('HP UP')
  })

  it('coleta hidden_item apenas uma vez na sessão via flag', () => {
    const sign = {
      id: 'artisan-cave-b1f-sign-0',
      x: 32,
      y: 29,
      scriptId: 'Common_EventScript_HiddenItem_ITEM_ZINC',
    }
    const first = buildArtisanCaveInteractionSteps({ kind: 'sign', sign }, {}, 'BRENDAN')
    expect(first).not.toBeNull()
    expect(first!.length).toBeGreaterThan(0)
    const setFlag = first!.find((s) => s.type === 'setFlag')
    expect(setFlag).toBeDefined()
    const flagName = setFlag && setFlag.type === 'setFlag' ? setFlag.flag : ''

    const text = first!
      .filter((s) => s.type === 'message')
      .flatMap((s) => s.pages.flat())
      .join(' ')
    expect(text).toContain('ZINC')

    const second = buildArtisanCaveInteractionSteps(
      { kind: 'sign', sign },
      { [flagName]: true },
      'BRENDAN',
    )
    expect(second).toEqual([])
  })
})
