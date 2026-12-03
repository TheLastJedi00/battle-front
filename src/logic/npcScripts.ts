import { MB_COUNTER } from './behaviors'
import { buildArtisanCaveInteractionSteps } from './artisanCaveScripts'
import { buildBattleArenaInteractionSteps } from './battleArenaScripts'
import { buildBattleDomeInteractionSteps } from './battleDomeScripts'
import {
  buildBattleFactoryInteractionSteps,
  type FactorySessionView,
} from './battleFactoryScripts'
import type { RentalPokemonEntry } from './battleFactorySets'
import { buildBattlePalaceInteractionSteps } from './battlePalaceScripts'
import {
  buildBattlePikeCoordEventSteps,
  buildBattlePikeInteractionSteps,
  type PikeSessionView,
} from './battlePikeScripts'
import {
  buildBattlePyramidCoordEventSteps,
  buildBattlePyramidInteractionSteps,
} from './battlePyramidScripts'
import { buildBattleTowerInteractionSteps } from './battleTowerScripts'
import { buildExchangeCornerInteractionSteps } from './exchangeCornerScripts'
import { buildLounge1InteractionSteps } from './lounge1Scripts'
import { buildLounge2InteractionSteps } from './lounge2Scripts'
import { buildLounge3InteractionSteps } from './lounge3Scripts'
import { buildLounge5InteractionSteps } from './lounge5Scripts'
import { buildLounge6InteractionSteps } from './lounge6Scripts'
import { buildLounge7InteractionSteps } from './lounge7Scripts'
import { buildPokemonCenterInteractionSteps } from './pokemonCenterScripts'
import { buildPokeMartInteractionSteps } from './pokeMartScripts'
import { buildRankingHallInteractionSteps } from './rankingHallScripts'
import { buildReceptionGateInteractionSteps } from './receptionGateScripts'
import { buildScottsHouseInteractionSteps } from './scottsHouseScripts'
import { DIRECTION_VECTORS } from './grid'
import type { NpcAnimationKind, NpcRuntimeState } from './npcMovement'
import type { DialogueDatabase, Direction, MapData, SignPlacement, TilePos } from './types'

export type GbaSfxId =
  | 'blip'
  | 'select'
  | 'cancel'
  | 'wall-hit'
  | 'ledge'
  | 'sudowoodo-shake'
  | 'water'
  | 'zigzagoon-cry'
  | 'sudowoodo-cry'
  | 'door'
  | 'exit'
  | 'sliding-door'
  | 'elevator'
  | 'ding-dong'
  | 'applause'
  | 'heal'
  | 'skitty-cry'
  | 'meowth-cry'

export type InteractionTarget =
  | { kind: 'npc'; npc: NpcRuntimeState }
  | { kind: 'sign'; sign: SignPlacement }

export type ScriptChoiceOption = {
  label: string
  steps: ScriptStep[]
  /** If true, returns to the previous choice menu after running `steps`. */
  reopenParentChoice?: boolean
}

export type TowerSessionPatch = {
  mode?: 'singles' | 'doubles' | 'multis' | 'link-multis'
  levelMode?: 'lv50' | 'open'
  chosenPartnerId?: string | null
  partnerSpriteKey?: string | null
  partnerName?: string | null
  partnerClass?: string | null
  floor?: number
  visitedCount?: number
}

export type ResultsCardData = {
  title: string
  modeLabel: string
  lines: string[]
}

export type TourneyEntrant = {
  seed: number
  name: string
  trainerClass: string
  style: string
  pokemon: [string, string]
}

export type TourneyTreeData = {
  title: string
  entrants: TourneyEntrant[]
}

export type DomeSessionPatch = {
  mode?: 'singles' | 'doubles'
  levelMode?: 'lv50' | 'open'
  round?: number
}

export type PyramidSessionPatch = {
  levelMode?: 'lv50' | 'open'
  floor?: number
  lightRadius?: number
  lightRadiusDelta?: number
  itemsCollected?: number
  itemsCollectedDelta?: number
}

export type PikeSessionPatch = Partial<PikeSessionView>

export type FactorySessionPatch = Partial<FactorySessionView>

export type RentalTerminalData = {
  title: string
  hint: string
  candidates: RentalPokemonEntry[]
}

export type ShopCatalogItem = {
  id: string
  name: string
  price: number
  description: string
}

export type ShopCatalogData = {
  title: string
  currency: 'BP' | '₽'
  items: ShopCatalogItem[]
}

export type ScriptStep =
  | { type: 'lockNpcs'; npcIds: string[] }
  | { type: 'facePlayer'; npcId: string }
  | { type: 'face'; npcId: string; dir: Direction }
  | { type: 'faceAwayPlayer'; npcId: string }
  | { type: 'faceOriginal'; npcId: string }
  | { type: 'message'; pages: string[][] }
  | {
      type: 'choice'
      promptPages?: string[][]
      options: ScriptChoiceOption[]
      cancelIndex: number
    }
  | { type: 'animate'; npcId: string; anim: { kind: NpcAnimationKind; durationMs: number } }
  | { type: 'moveNpc'; npcId: string; path: Direction[]; stepMs?: number }
  | { type: 'movePlayer'; path: Direction[]; stepMs?: number }
  | { type: 'setNpcVisible'; npcId: string; visible: boolean }
  | { type: 'setPlayerVisible'; visible: boolean }
  | { type: 'cameraShake'; intensity: number; durationMs: number }
  | {
      type: 'warp'
      mapId: string
      warpId?: number
      x?: number
      y?: number
      facing?: Direction
      sfx?: GbaSfxId
    }
  | { type: 'setTowerSession'; patch: TowerSessionPatch }
  | { type: 'setDomeSession'; patch: DomeSessionPatch }
  | { type: 'setPyramidSession'; patch: PyramidSessionPatch }
  | { type: 'setPikeSession'; patch: PikeSessionPatch }
  | { type: 'setFactorySession'; patch: FactorySessionPatch }
  | { type: 'showResults'; card: ResultsCardData }
  | { type: 'showTourneyTree'; data: TourneyTreeData }
  | { type: 'showRentalTerminal'; data: RentalTerminalData }
  | { type: 'showShopCatalog'; data: ShopCatalogData }
  | { type: 'adjustBattlePoints'; delta: number }
  | { type: 'sfx'; sound: GbaSfxId }
  | { type: 'delay'; durationMs: number }
  | { type: 'setFlag'; flag: string; value: boolean }
  | { type: 'hideNpc'; npcId: string }

export function oppositeDirection(dir: Direction): Direction {
  switch (dir) {
    case 'up':
      return 'down'
    case 'down':
      return 'up'
    case 'left':
      return 'right'
    case 'right':
      return 'left'
  }
}

export function formatDialoguePages(pages: string[][], playerName: string): string[][] {
  return pages.map((lines) => lines.map((line) => line.replaceAll('{PLAYER}', playerName)))
}

export function findInteractionTarget(
  map: MapData,
  playerPos: TilePos,
  playerFacing: Direction,
  npcs: Iterable<NpcRuntimeState>,
): InteractionTarget | null {
  const delta = DIRECTION_VECTORS[playerFacing]
  const targetX = playerPos.x + delta.x
  const targetY = playerPos.y + delta.y

  const npcList = Array.isArray(npcs) ? npcs : Array.from(npcs)

  const findNpcAt = (tx: number, ty: number): InteractionTarget | null => {
    for (const npc of npcList) {
      if (npc.hidden) continue
      if (npc.x === tx && npc.y === ty) {
        const isInteractiveInteriorNpc =
          map.kind === 'interior' &&
          (npc.id.startsWith('LOCALID_') || npc.id.startsWith('lounge-9-'))
        if ((!npc.scriptId || npc.scriptId === '0x0') && !isInteractiveInteriorNpc) {
          return null
        }
        return { kind: 'npc', npc }
      }
    }
    return null
  }

  const directNpc = findNpcAt(targetX, targetY)
  if (directNpc) return directNpc

  for (const sign of map.signs ?? []) {
    if (sign.x === targetX && sign.y === targetY && sign.scriptId && sign.scriptId !== '0x0') {
      return { kind: 'sign', sign }
    }
  }

  // GBA MB_COUNTER rule: if the tile directly in front is a reception counter, reach 1 tile past it
  if (
    map.behaviors &&
    targetX >= 0 &&
    targetX < map.width &&
    targetY >= 0 &&
    targetY < map.height
  ) {
    const mbCounter = map.behaviorConstants?.MB_COUNTER ?? MB_COUNTER
    if (map.behaviors[targetY * map.width + targetX] === mbCounter) {
      return findNpcAt(targetX + delta.x, targetY + delta.y)
    }
  }

  return null
}

function getPages(dialogues: DialogueDatabase, label: string, playerName: string): string[][] {
  const raw = dialogues.texts[label]
  if (!raw || raw.length === 0) return [['…']]
  return formatDialoguePages(raw, playerName)
}

function buildFerrySteps(
  npcId: string,
  dialogues: DialogueDatabase,
  playerName: string,
): ScriptStep[] {
  const cancelSteps: ScriptStep[] = [
    {
      type: 'message',
      pages: getPages(dialogues, 'BattleFrontier_OutsideWest_Text_SailWithUsAnotherTime', playerName),
    },
  ]

  const confirmDestination = (confirmLabel: string): ScriptStep[] => [
    {
      type: 'choice',
      promptPages: getPages(dialogues, confirmLabel, playerName),
      cancelIndex: 1,
      options: [
        {
          label: 'Yes',
          steps: [
            {
              type: 'message',
              pages: getPages(
                dialogues,
                'BattleFrontier_OutsideWest_Text_PleaseBoardFerry',
                playerName,
              ),
            },
            {
              type: 'message',
              pages: [['The S.S. TIDAL is currently docked', 'at the BATTLE FRONTIER.']],
            },
          ],
        },
        {
          label: 'No',
          reopenParentChoice: true,
          steps: [
            {
              type: 'message',
              pages: getPages(
                dialogues,
                'BattleFrontier_OutsideWest_Text_ThenWhereWouldYouLikeToGo',
                playerName,
              ),
            },
          ],
        },
      ],
    },
  ]

  return [
    { type: 'lockNpcs', npcIds: [npcId] },
    { type: 'facePlayer', npcId },
    {
      type: 'message',
      pages: getPages(dialogues, 'BattleFrontier_OutsideWest_Text_MayISeeYourTicket', playerName),
    },
    {
      type: 'message',
      pages: getPages(
        dialogues,
        'BattleFrontier_OutsideWest_Text_WhereWouldYouLikeToGo',
        playerName,
      ),
    },
    {
      type: 'choice',
      cancelIndex: 2,
      options: [
        {
          label: 'SLATEPORT CITY',
          steps: confirmDestination('BattleFrontier_OutsideWest_Text_SlateportItIs'),
        },
        {
          label: 'LILYCOVE CITY',
          steps: confirmDestination('BattleFrontier_OutsideWest_Text_LilycoveItIs'),
        },
        {
          label: 'CANCEL',
          steps: cancelSteps,
        },
      ],
    },
  ]
}

export function buildCoordEventSteps(
  scriptId: string,
  dialogues: DialogueDatabase | undefined,
  playerName: string,
  pikeSession?: PikeSessionView,
): ScriptStep[] {
  if (scriptId.startsWith('BattleFrontier_BattlePyramid')) {
    return buildBattlePyramidCoordEventSteps(scriptId, dialogues, playerName)
  }
  if (scriptId.startsWith('BattleFrontier_BattlePike') && pikeSession) {
    return buildBattlePikeCoordEventSteps(scriptId, dialogues, pikeSession, playerName)
  }
  return []
}

export function buildInteractionSteps(
  target: InteractionTarget,
  dialogues: DialogueDatabase | undefined,
  flags: Record<string, boolean>,
  playerName: string,
  rng: () => number = Math.random,
  pikeSession?: PikeSessionView,
): ScriptStep[] {
  if (!dialogues) return []

  const scriptIdForRoute = target.kind === 'npc' ? target.npc.scriptId : target.sign.scriptId
  const isTowerLocalNpc = target.kind === 'npc' && target.npc.id.startsWith('LOCALID_TOWER_')
  if (scriptIdForRoute.startsWith('BattleFrontier_BattleTower') || isTowerLocalNpc) {
    const towerSteps = buildBattleTowerInteractionSteps(target, dialogues, playerName)
    if (towerSteps) return towerSteps
  }
  const isDomeLocalNpc = target.kind === 'npc' && target.npc.id.startsWith('LOCALID_DOME_')
  if (scriptIdForRoute.startsWith('BattleFrontier_BattleDome') || isDomeLocalNpc) {
    const domeSteps = buildBattleDomeInteractionSteps(target, dialogues, playerName)
    if (domeSteps) return domeSteps
  }
  const isPyramidLocalNpc =
    target.kind === 'npc' &&
    (target.npc.id.startsWith('LOCALID_PYRAMID_') || target.npc.id === 'LOCALID_BRANDON')
  if (scriptIdForRoute.startsWith('BattleFrontier_BattlePyramid') || isPyramidLocalNpc) {
    const pyramidSteps = buildBattlePyramidInteractionSteps(target, dialogues, playerName)
    if (pyramidSteps) return pyramidSteps
  }
  if (scriptIdForRoute.startsWith('BattleFrontier_BattlePike')) {
    const defaultPike: PikeSessionView = pikeSession ?? {
      levelMode: 'lv50',
      roomIndex: 1,
      totalRooms: 2,
      paths: { left: 'HEAL_FULL', center: 'WILD_MONS', right: 'PIKE_QUEEN_LUCY' },
      hintedPath: 'left',
      activeRoomType: 'HEAL_FULL',
    }
    const pikeSteps = buildBattlePikeInteractionSteps(target, dialogues, defaultPike, playerName)
    if (pikeSteps) return pikeSteps
  }
  const isFactoryLocalNpc = target.kind === 'npc' && target.npc.id.startsWith('LOCALID_FACTORY_')
  if (scriptIdForRoute.startsWith('BattleFrontier_BattleFactory') || isFactoryLocalNpc) {
    const factorySteps = buildBattleFactoryInteractionSteps(target, dialogues, playerName)
    if (factorySteps) return factorySteps
  }
  const isPalaceLocalNpc = target.kind === 'npc' && target.npc.id.startsWith('LOCALID_PALACE_')
  if (scriptIdForRoute.startsWith('BattleFrontier_BattlePalace') || isPalaceLocalNpc) {
    const palaceSteps = buildBattlePalaceInteractionSteps(target, dialogues, playerName)
    if (palaceSteps) return palaceSteps
  }
  const isArenaLocalNpc = target.kind === 'npc' && target.npc.id.startsWith('LOCALID_ARENA_')
  if (scriptIdForRoute.startsWith('BattleFrontier_BattleArena') || isArenaLocalNpc) {
    const arenaSteps = buildBattleArenaInteractionSteps(target, dialogues, playerName)
    if (arenaSteps) return arenaSteps
  }
  if (scriptIdForRoute.startsWith('BattleFrontier_ExchangeServiceCorner')) {
    const exSteps = buildExchangeCornerInteractionSteps(target, dialogues, playerName)
    if (exSteps) return exSteps
  }
  if (
    scriptIdForRoute.startsWith('BattleFrontier_ReceptionGate') ||
    (target.kind === 'npc' && target.npc.id === 'LOCALID_FRONTIER_RECEPTION_SCOTT')
  ) {
    const gateSteps = buildReceptionGateInteractionSteps(target, dialogues, playerName)
    if (gateSteps) return gateSteps
  }
  if (scriptIdForRoute.startsWith('BattleFrontier_RankingHall')) {
    const rankSteps = buildRankingHallInteractionSteps(target, dialogues, playerName)
    if (rankSteps) return rankSteps
  }
  if (
    scriptIdForRoute.startsWith('BattleFrontier_ScottsHouse') ||
    (target.kind === 'npc' && target.npc.id === 'LOCALID_SCOTTS_HOUSE_SCOTT')
  ) {
    const scottSteps = buildScottsHouseInteractionSteps(target, dialogues, flags, playerName)
    if (scottSteps) return scottSteps
  }

  if (
    scriptIdForRoute.startsWith('BattleFrontier_PokemonCenter') ||
    scriptIdForRoute === 'Common_EventScript_UnionRoomAttendant' ||
    scriptIdForRoute === 'Common_EventScript_WirelessClubAttendant' ||
    scriptIdForRoute === 'Common_EventScript_DirectCornerAttendant' ||
    scriptIdForRoute === 'CableClub_EventScript_MysteryGiftMan'
  ) {
    const pcSteps = buildPokemonCenterInteractionSteps(target, dialogues, playerName)
    if (pcSteps) return pcSteps
  }
  if (scriptIdForRoute.startsWith('BattleFrontier_Mart')) {
    const martSteps = buildPokeMartInteractionSteps(target, dialogues, playerName)
    if (martSteps) return martSteps
  }
  if (scriptIdForRoute.startsWith('BattleFrontier_Lounge7')) {
    const l7Steps = buildLounge7InteractionSteps(target, dialogues, flags, playerName)
    if (l7Steps) return l7Steps
  }
  if (scriptIdForRoute.startsWith('BattleFrontier_Lounge3')) {
    const l3Steps = buildLounge3InteractionSteps(target, dialogues, flags, playerName)
    if (l3Steps) return l3Steps
  }
  if (scriptIdForRoute.startsWith('BattleFrontier_Lounge2')) {
    const l2Steps = buildLounge2InteractionSteps(target, dialogues, flags, playerName)
    if (l2Steps) return l2Steps
  }
  if (scriptIdForRoute.startsWith('BattleFrontier_Lounge1')) {
    const l1Steps = buildLounge1InteractionSteps(target, dialogues, flags, playerName)
    if (l1Steps) return l1Steps
  }
  if (scriptIdForRoute.startsWith('BattleFrontier_Lounge5')) {
    const l5Steps = buildLounge5InteractionSteps(target, dialogues, playerName)
    if (l5Steps) return l5Steps
  }
  if (scriptIdForRoute.startsWith('BattleFrontier_Lounge6')) {
    const l6Steps = buildLounge6InteractionSteps(target, dialogues, flags, playerName)
    if (l6Steps) return l6Steps
  }
  if (target.kind === 'npc' && target.npc.id.startsWith('lounge-9-')) {
    return [
      { type: 'lockNpcs', npcIds: [target.npc.id] },
      { type: 'facePlayer', npcId: target.npc.id },
      {
        type: 'message',
        pages: [
          ['Oh, hello there!'],
          ['It is so peaceful in this quiet', 'BATTLE FRONTIER rest house…'],
        ],
      },
    ]
  }
  if (
    scriptIdForRoute === 'Common_EventScript_FindItem' ||
    scriptIdForRoute.startsWith('Common_EventScript_HiddenItem_')
  ) {
    const caveSteps = buildArtisanCaveInteractionSteps(target, flags, playerName)
    if (caveSteps) return caveSteps
  }

  if (target.kind === 'sign') {
    const meta = dialogues.scripts[target.sign.scriptId]
    const label = meta?.textLabels[0]
    if (!label) return []
    return [{ type: 'message', pages: getPages(dialogues, label, playerName) }]
  }

  const { npc } = target
  const scriptId = npc.scriptId

  // 1. Maniac 1 & Maniac 2 duo conversation (Battle Factory)
  if (
    scriptId === 'BattleFrontier_OutsideWest_EventScript_Maniac1' ||
    scriptId === 'BattleFrontier_OutsideWest_EventScript_Maniac2'
  ) {
    const m1 = 'LOCALID_FRONTIER_MANIAC_1'
    const m2 = 'LOCALID_FRONTIER_MANIAC_2'
    return [
      { type: 'lockNpcs', npcIds: [m1, m2] },
      { type: 'face', npcId: m1, dir: 'right' },
      { type: 'animate', npcId: m1, anim: { kind: 'walk-in-place-fast', durationMs: 260 } },
      {
        type: 'message',
        pages: getPages(
          dialogues,
          'BattleFrontier_OutsideWest_Text_SureWeCanChallengeWithNoMons',
          playerName,
        ),
      },
      { type: 'face', npcId: m2, dir: 'left' },
      { type: 'animate', npcId: m2, anim: { kind: 'walk-in-place-fast', durationMs: 260 } },
      {
        type: 'message',
        pages: getPages(
          dialogues,
          'BattleFrontier_OutsideWest_Text_BigGuySaidIllLendYouMons',
          playerName,
        ),
      },
      { type: 'delay', durationMs: 320 },
      { type: 'face', npcId: m1, dir: 'up' },
      { type: 'face', npcId: m2, dir: 'up' },
    ]
  }

  // 2. Girl (Battle Pike Seviper shudder)
  if (scriptId === 'BattleFrontier_OutsideWest_EventScript_Girl') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      { type: 'animate', npcId: npc.id, anim: { kind: 'walk-in-place-fast', durationMs: 520 } },
      {
        type: 'message',
        pages: getPages(
          dialogues,
          'BattleFrontier_OutsideWest_Text_ScaredOfPikeBecauseSeviper',
          playerName,
        ),
      },
    ]
  }

  // 3. Woman 2 (Rock, Paper, Scissors 50/50)
  if (scriptId === 'BattleFrontier_OutsideWest_EventScript_Woman2') {
    const won = rng() >= 0.5
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: getPages(
          dialogues,
          'BattleFrontier_OutsideWest_Text_LetsPlayRockPaperScissors',
          playerName,
        ),
      },
      {
        type: 'message',
        pages: getPages(
          dialogues,
          won
            ? 'BattleFrontier_OutsideWest_Text_WonIllTakePikeChallenge'
            : 'BattleFrontier_OutsideWest_Text_LostIllPutOffPikeChallenge',
          playerName,
        ),
      },
    ]
  }

  // 4. Fisherman 2 (seasick -> faces away from player)
  if (scriptId === 'BattleFrontier_OutsideWest_EventScript_Fisherman2') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: getPages(
          dialogues,
          'BattleFrontier_OutsideWest_Text_GotSeasickOnWayHere',
          playerName,
        ),
      },
      { type: 'faceAwayPlayer', npcId: npc.id },
    ]
  }

  // 5. Camper (looks back up toward Battle Factory)
  if (scriptId === 'BattleFrontier_OutsideWest_EventScript_Camper') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      { type: 'delay', durationMs: 280 },
      { type: 'face', npcId: npc.id, dir: 'up' },
      { type: 'animate', npcId: npc.id, anim: { kind: 'walk-in-place-fast', durationMs: 260 } },
      {
        type: 'message',
        pages: getPages(
          dialogues,
          'BattleFrontier_OutsideWest_Text_WhosRaisingThoseRentalMons',
          playerName,
        ),
      },
    ]
  }

  // 6. Man 4 (watches Dome Ace fans, returns to original direction)
  if (scriptId === 'BattleFrontier_OutsideWest_EventScript_Man4') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      {
        type: 'message',
        pages: getPages(
          dialogues,
          'BattleFrontier_OutsideWest_Text_FansOverThereUsedToBeTrainers',
          playerName,
        ),
      },
      { type: 'faceOriginal', npcId: npc.id },
    ]
  }

  // 7. Zigzagoon (plays cry + vacant message)
  if (scriptId === 'BattleFrontier_OutsideEast_EventScript_Zigzagoon') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      { type: 'sfx', sound: 'zigzagoon-cry' },
      {
        type: 'message',
        pages: getPages(
          dialogues,
          'BattleFrontier_OutsideEast_Text_ZigzagoonLooksVacant',
          playerName,
        ),
      },
    ]
  }

  // 8. Ferry Attendant (S.S. Ticket + destination menu)
  if (scriptId === 'BattleFrontier_OutsideWest_EventScript_FerryAttendant') {
    return buildFerrySteps(npc.id, dialogues, playerName)
  }

  // 9a. Sudowoodo (wiggles + Wailmer Pail prompt -> attacks, sets flag, hides)
  if (scriptId === 'BattleFrontier_OutsideEast_EventScript_Sudowoodo') {
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      { type: 'sfx', sound: 'sudowoodo-shake' },
      { type: 'animate', npcId: npc.id, anim: { kind: 'sudowoodo-shake', durationMs: 920 } },
      {
        type: 'choice',
        promptPages: [['It is a weird tree that wiggles…', 'Use the WAILMER PAIL?']],
        cancelIndex: 1,
        options: [
          {
            label: 'Yes',
            steps: [
              { type: 'sfx', sound: 'water' },
              { type: 'animate', npcId: npc.id, anim: { kind: 'water-splash', durationMs: 650 } },
              { type: 'sfx', sound: 'sudowoodo-shake' },
              {
                type: 'animate',
                npcId: npc.id,
                anim: { kind: 'sudowoodo-shake', durationMs: 920 },
              },
              {
                type: 'message',
                pages: getPages(dialogues, 'gText_Sudowoodo_Attacked', playerName),
              },
              { type: 'sfx', sound: 'sudowoodo-cry' },
              { type: 'setFlag', flag: 'FLAG_DEFEATED_SUDOWOODO', value: true },
              { type: 'hideNpc', npcId: npc.id },
            ],
          },
          {
            label: 'No',
            steps: [],
          },
        ],
      },
    ]
  }

  // 9b. Old Woman (changes dialogue once FLAG_DEFEATED_SUDOWOODO is set)
  if (scriptId === 'BattleFrontier_OutsideEast_EventScript_OldWoman') {
    const label = flags['FLAG_DEFEATED_SUDOWOODO']
      ? 'BattleFrontier_OutsideEast_Text_OnceAnOddTreePastHere'
      : 'BattleFrontier_OutsideEast_Text_OddTreeHereSeemsToWiggle'
    return [
      { type: 'lockNpcs', npcIds: [npc.id] },
      { type: 'facePlayer', npcId: npc.id },
      { type: 'message', pages: getPages(dialogues, label, playerName) },
    ]
  }

  // Standard NPC dialogue (MSGBOX_NPC vs MSGBOX_DEFAULT)
  const meta = dialogues.scripts[scriptId]
  if (!meta || meta.textLabels.length === 0) return []

  const steps: ScriptStep[] = [{ type: 'lockNpcs', npcIds: [npc.id] }]
  if (meta.facePlayer) {
    steps.push({ type: 'facePlayer', npcId: npc.id })
  }
  for (const label of meta.textLabels) {
    steps.push({ type: 'message', pages: getPages(dialogues, label, playerName) })
  }
  return steps
}
