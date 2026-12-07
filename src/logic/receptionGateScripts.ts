import { formatDialoguePages, type InteractionTarget, type ScriptStep } from './npcScripts'
import type { DialogueDatabase } from './types'

const FACILITY_INFO: [string, string][] = [
  ['BATTLE TOWER', 'Challenge 7 Trainers in a row across Single, Double, or Multi Battle Rooms!'],
  ['BATTLE DOME', 'Compete in a 16-Trainer knockout tournament with scouting on the Tourney Tree!'],
  ['BATTLE PALACE', 'POKéMON battle autonomously according to their Nature and bond with you!'],
  ['BATTLE ARENA', 'Three-turn matches decided by Mind, Skill, and Body judgment!'],
  ['BATTLE FACTORY', 'Rent 3 POKéMON from 6 candidates and swap after each win!'],
  ['BATTLE PIKE', 'Trust your luck across halls of three curtains guided by hints!'],
  ['BATTLE PYRAMID', 'Brave dark labyrinth floors with a lantern to reach Pyramid King Brandon!'],
]

export function buildReceptionGateInteractionSteps(
  target: InteractionTarget,
  dialogues: DialogueDatabase,
  playerName: string,
): ScriptStep[] | null {
  if (target.kind !== 'npc') return null
  const { npc } = target
  const s = npc.scriptId

  if (s === 'BattleFrontier_ReceptionGate_EventScript_FacilityGuide') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'choice',
        promptPages: formatDialoguePages(
          [['Welcome to the BATTLE FRONTIER!', 'Which facility would you like to learn about?']],
          playerName,
        ),
        cancelIndex: 7,
        options: [
          ...FACILITY_INFO.map(([label, desc]) => ({
            label,
            reopenParentChoice: true,
            steps: [
              {
                type: 'message' as const,
                pages: formatDialoguePages([[desc]], playerName),
              },
            ],
          })),
          { label: 'EXIT', steps: [] },
        ],
      },
    ]
  }

  if (s === 'BattleFrontier_ReceptionGate_EventScript_Greeter') {
    const raw = dialogues.texts.BattleFrontier_ReceptionGate_Text_WelcomeToBattleFrontier
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: formatDialoguePages(
          raw && raw.length > 0
            ? raw
            : [['Welcome to the BATTLE FRONTIER, {PLAYER}!', 'Step north to enter the main plaza!']],
          playerName,
        ),
      },
    ]
  }

  if (s === 'BattleFrontier_ReceptionGate_EventScript_RulesGuide') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: formatDialoguePages(
          [
            ['Every Battle Frontier facility tests a unique facet of a TRAINER’s skill!'],
            ['Earn Battle Points (BP) and collect all seven Frontier Symbols!'],
          ],
          playerName,
        ),
      },
    ]
  }

  if (s === 'BattleFrontier_ReceptionGate_EventScript_FrontierPassGuide') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: formatDialoguePages(
          [
            ['Your FRONTIER PASS records all 7 Silver and Gold Symbols,'],
            ['your Battle Points, and your favorite Frontier highlights!'],
          ],
          playerName,
        ),
      },
    ]
  }

  if (npc.id === 'LOCALID_FRONTIER_RECEPTION_SCOTT') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: formatDialoguePages(
          [
            ['SCOTT: Hey there, {PLAYER}! Glad you made it to the BATTLE FRONTIER!'],
            ['Go ahead through the northern exit and explore all seven facilities!'],
          ],
          playerName,
        ),
      },
    ]
  }

  return null
}
