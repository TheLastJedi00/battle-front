import { describe, expect, it } from 'vitest'
import { createNpcRuntimeState } from './npcMovement'
import type { ScriptStep } from './npcScripts'
import { buildReceptionGateInteractionSteps } from './receptionGateScripts'
import type { DialogueDatabase } from './types'

function makeNpc(id: string, scriptId: string) {
  return createNpcRuntimeState(
    { id, x: 8, y: 11, elevation: 3, spriteKey: 'teala', facing: 'left', scriptId },
    () => 0,
  )
}

describe('receptionGateScripts', () => {
  it('resolve FacilityGuide com as 7 instalações, Greeter, RulesGuide, FrontierPassGuide e Scott', () => {
    const dialogues: DialogueDatabase = { texts: {}, scripts: {} }

    const guide = buildReceptionGateInteractionSteps(
      {
        kind: 'npc',
        npc: makeNpc(
          'LOCALID_FRONTIER_RECEPTION_GUIDE',
          'BattleFrontier_ReceptionGate_EventScript_FacilityGuide',
        ),
      },
      dialogues,
      'BRENDAN',
    )!
    const choice = guide.find(
      (s): s is Extract<ScriptStep, { type: 'choice' }> => s.type === 'choice',
    )
    expect(choice?.options.length).toBe(8) // 7 facilities + EXIT
    expect(choice?.options[0].reopenParentChoice).toBe(true)

    for (const [id, script] of [
      ['LOCALID_FRONTIER_RECEPTION_GREETER', 'BattleFrontier_ReceptionGate_EventScript_Greeter'],
      ['rules', 'BattleFrontier_ReceptionGate_EventScript_RulesGuide'],
      ['pass', 'BattleFrontier_ReceptionGate_EventScript_FrontierPassGuide'],
      ['LOCALID_FRONTIER_RECEPTION_SCOTT', '0x0'],
    ]) {
      const steps = buildReceptionGateInteractionSteps(
        { kind: 'npc', npc: makeNpc(id, script) },
        dialogues,
        'BRENDAN',
      )
      expect(steps && steps.length > 0, `expected steps for ${id}`).toBe(true)
    }
  })
})
