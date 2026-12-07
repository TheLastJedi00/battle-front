import { create } from 'zustand'
import { DIRECTION_VECTORS } from '../logic/grid'
import {
  createNpcRuntimeState,
  isTileOccupiedByNpcs,
  type NpcAnimationOverride,
  type NpcRuntimeState,
} from '../logic/npcMovement'
import type { Direction, NpcPlacement, TilePos } from '../logic/types'

export type NpcSnapshot = {
  id: string
  spriteKey: string
  x: number
  y: number
  originX: number
  originY: number
  facing: Direction
  movementType: string
  rangeX: number
  rangeY: number
  scriptId: string
  moving: boolean
  locked: boolean
  hidden: boolean
}

export type NpcStoreState = {
  runtime: Map<string, NpcRuntimeState>
  flags: Record<string, boolean>
  version: number
  init: (npcs: NpcPlacement[]) => void
  isTileOccupied: (pos: TilePos, ignoreId?: string) => boolean
  getNpcAt: (pos: TilePos) => NpcRuntimeState | null
  getNpcById: (id: string) => NpcRuntimeState | null
  setNpcLocked: (id: string, locked: boolean) => void
  setNpcFacing: (id: string, facing: Direction) => void
  setNpcAnimation: (id: string, anim: NpcAnimationOverride | null) => void
  setNpcVisible: (id: string, visible: boolean) => void
  moveNpcStep: (id: string, dir: Direction, stepDurationMs?: number) => void
  hideNpc: (id: string) => void
  setFlag: (flag: string, value: boolean) => void
  hasFlag: (flag: string) => boolean
  getSnapshot: () => NpcSnapshot[]
}

export const useNpcStore = create<NpcStoreState>((set, get) => ({
  runtime: new Map(),
  flags: {},
  version: 0,

  init(npcs: NpcPlacement[]) {
    const runtime = new Map<string, NpcRuntimeState>()
    for (const npc of npcs) {
      runtime.set(npc.id, createNpcRuntimeState(npc))
    }
    set((s) => ({ runtime, flags: {}, version: s.version + 1 }))
  },

  isTileOccupied(pos: TilePos, ignoreId?: string) {
    return isTileOccupiedByNpcs(get().runtime.values(), pos, ignoreId)
  },

  getNpcAt(pos: TilePos) {
    for (const npc of get().runtime.values()) {
      if (npc.hidden) continue
      if (npc.x === pos.x && npc.y === pos.y) return npc
    }
    return null
  },

  getNpcById(id: string) {
    return get().runtime.get(id) ?? null
  },

  setNpcLocked(id: string, locked: boolean) {
    const npc = get().runtime.get(id)
    if (npc) {
      npc.locked = locked
    }
  },

  setNpcFacing(id: string, facing: Direction) {
    const npc = get().runtime.get(id)
    if (npc) {
      npc.facing = facing
    }
  },

  setNpcAnimation(id: string, anim: NpcAnimationOverride | null) {
    const npc = get().runtime.get(id)
    if (npc) {
      npc.animOverride = anim
    }
  },

  setNpcVisible(id: string, visible: boolean) {
    const npc = get().runtime.get(id)
    if (npc) {
      npc.hidden = !visible
      if (!visible) {
        npc.moving = false
        npc.animOverride = null
      }
      set((s) => ({ version: s.version + 1 }))
    }
  },

  moveNpcStep(id: string, dir: Direction, stepDurationMs = 170) {
    const npc = get().runtime.get(id)
    if (!npc) return
    const delta = DIRECTION_VECTORS[dir]
    npc.fromX = npc.x
    npc.fromY = npc.y
    npc.x = npc.x + delta.x
    npc.y = npc.y + delta.y
    npc.facing = dir
    npc.stepDurationMs = stepDurationMs
    npc.moving = true
    npc.moveProgress = 0
  },

  hideNpc(id: string) {
    const npc = get().runtime.get(id)
    if (npc) {
      npc.hidden = true
      npc.moving = false
      npc.locked = false
      npc.animOverride = null
      set((s) => ({ version: s.version + 1 }))
    }
  },

  setFlag(flag: string, value: boolean) {
    set((s) => ({
      flags: { ...s.flags, [flag]: value },
    }))
  },

  hasFlag(flag: string) {
    return Boolean(get().flags[flag])
  },

  getSnapshot() {
    return Array.from(get().runtime.values()).map((n) => ({
      id: n.id,
      spriteKey: n.spriteKey,
      x: n.x,
      y: n.y,
      originX: n.originX,
      originY: n.originY,
      facing: n.facing,
      movementType: n.movementType,
      rangeX: n.rangeX,
      rangeY: n.rangeY,
      scriptId: n.scriptId,
      moving: n.moving,
      locked: n.locked,
      hidden: n.hidden,
    }))
  },
}))
