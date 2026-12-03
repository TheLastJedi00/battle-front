import { create } from 'zustand'
import { playGbaSfx } from '../audio/gbaSfx'
import {
  buildInteractionSteps,
  findInteractionTarget,
  oppositeDirection,
  type ScriptChoiceOption,
  type ScriptStep,
} from '../logic/npcScripts'
import type { Direction, MapData, TilePos } from '../logic/types'
import { useAudioStore } from './audioStore'
import { useNpcStore } from './npcStore'

export type InteractionMode = 'idle' | 'message' | 'choice' | 'busy'

type ChoiceStep = Extract<ScriptStep, { type: 'choice' }>

const CHARS_PER_SEC = 52

function pageLength(pages: string[][], pageIndex: number): number {
  const lines = pages[pageIndex] ?? []
  return lines.join('\n').length
}

export type InteractionStoreState = {
  active: boolean
  mode: InteractionMode
  pages: string[][]
  pageIndex: number
  revealedChars: number
  pageComplete: boolean
  choices: string[]
  selectedChoice: number
  lockedNpcIds: string[]
  soundEnabled: boolean
  startInteraction: (
    map: MapData,
    playerPos: TilePos,
    playerFacing: Direction,
    playerName: string,
  ) => boolean
  confirm: () => void
  cancel: () => void
  moveChoice: (delta: -1 | 1) => void
  selectChoiceIndex: (index: number) => void
  tickTypewriter: (dtMs: number) => void
  toggleSound: () => void
  setSoundEnabled: (enabled: boolean) => void
  reset: () => void
}

let queue: ScriptStep[] = []
let activeChoiceStep: ChoiceStep | null = null
let parentChoiceStack: ChoiceStep[] = []
let activePlayerFacing: Direction = 'down'
let pendingTimer: ReturnType<typeof setTimeout> | null = null

function clearPendingTimer() {
  if (pendingTimer !== null) {
    clearTimeout(pendingTimer)
    pendingTimer = null
  }
}

export const useInteractionStore = create<InteractionStoreState>((set, get) => {
  const finishInteraction = () => {
    clearPendingTimer()
    const locked = get().lockedNpcIds
    const npcStore = useNpcStore.getState()
    for (const id of locked) {
      npcStore.setNpcLocked(id, false)
    }
    queue = []
    activeChoiceStep = null
    parentChoiceStack = []
    set({
      active: false,
      mode: 'idle',
      pages: [],
      pageIndex: 0,
      revealedChars: 0,
      pageComplete: false,
      choices: [],
      selectedChoice: 0,
      lockedNpcIds: [],
    })
  }

  const showChoiceStep = (step: ChoiceStep) => {
    activeChoiceStep = step
    const promptPages = step.promptPages
    if (promptPages && promptPages.length > 0) {
      const total = pageLength(promptPages, 0)
      set({
        active: true,
        mode: 'choice',
        pages: promptPages,
        pageIndex: 0,
        revealedChars: total,
        pageComplete: true,
        choices: step.options.map((o) => o.label),
        selectedChoice: 0,
      })
    } else {
      // Keep the previous message visible beneath the choice box (e.g. Ferry Attendant)
      set({
        active: true,
        mode: 'choice',
        choices: step.options.map((o) => o.label),
        selectedChoice: 0,
      })
    }
  }

  const processNextStep = () => {
    clearPendingTimer()
    const npcStore = useNpcStore.getState()

    while (queue.length > 0) {
      const step = queue.shift()!

      switch (step.type) {
        case 'lockNpcs': {
          for (const id of step.npcIds) {
            npcStore.setNpcLocked(id, true)
          }
          const merged = Array.from(new Set([...get().lockedNpcIds, ...step.npcIds]))
          set({ lockedNpcIds: merged })
          break
        }
        case 'facePlayer': {
          npcStore.setNpcFacing(step.npcId, oppositeDirection(activePlayerFacing))
          break
        }
        case 'face': {
          npcStore.setNpcFacing(step.npcId, step.dir)
          break
        }
        case 'faceAwayPlayer': {
          npcStore.setNpcFacing(step.npcId, activePlayerFacing)
          break
        }
        case 'faceOriginal': {
          const npc = npcStore.getNpcById(step.npcId)
          if (npc) {
            npcStore.setNpcFacing(step.npcId, npc.originalFacing)
          }
          break
        }
        case 'sfx': {
          playGbaSfx(step.sound)
          break
        }
        case 'setFlag': {
          npcStore.setFlag(step.flag, step.value)
          break
        }
        case 'hideNpc': {
          npcStore.hideNpc(step.npcId)
          break
        }
        case 'animate': {
          npcStore.setNpcAnimation(step.npcId, {
            kind: step.anim.kind,
            startedAtMs: performance.now(),
            durationMs: step.anim.durationMs,
          })
          set({ active: true, mode: 'busy' })
          pendingTimer = setTimeout(() => {
            pendingTimer = null
            processNextStep()
          }, step.anim.durationMs)
          return
        }
        case 'delay': {
          set({ active: true, mode: 'busy' })
          pendingTimer = setTimeout(() => {
            pendingTimer = null
            processNextStep()
          }, step.durationMs)
          return
        }
        case 'message': {
          const pages = step.pages.length > 0 ? step.pages : [['…']]
          set({
            active: true,
            mode: 'message',
            pages,
            pageIndex: 0,
            revealedChars: 0,
            pageComplete: pageLength(pages, 0) === 0,
            choices: [],
            selectedChoice: 0,
          })
          return
        }
        case 'choice': {
          showChoiceStep(step)
          return
        }
      }
    }

    finishInteraction()
  }

  const pickOption = (option: ScriptChoiceOption, currentChoice: ChoiceStep) => {
    const nextSteps: ScriptStep[] = [...option.steps]
    if (option.reopenParentChoice && parentChoiceStack.length > 0) {
      const parentChoice = parentChoiceStack.pop()!
      nextSteps.push(parentChoice)
    } else if (option.steps.some((s) => s.type === 'choice')) {
      parentChoiceStack.push(currentChoice)
    }
    activeChoiceStep = null
    queue = [...nextSteps, ...queue]
    set({ choices: [], selectedChoice: 0 })
    processNextStep()
  }

  return {
    active: false,
    mode: 'idle',
    pages: [],
    pageIndex: 0,
    revealedChars: 0,
    pageComplete: false,
    choices: [],
    selectedChoice: 0,
    lockedNpcIds: [],
    soundEnabled: true,

    startInteraction(map, playerPos, playerFacing, playerName) {
      if (get().active) return false
      const npcStore = useNpcStore.getState()
      const target = findInteractionTarget(map, playerPos, playerFacing, npcStore.runtime.values())
      if (!target) return false

      const steps = buildInteractionSteps(target, map.dialogues, npcStore.flags, playerName)
      if (steps.length === 0) return false

      activePlayerFacing = playerFacing
      queue = [...steps]
      activeChoiceStep = null
      parentChoiceStack = []
      playGbaSfx('blip')
      set({ active: true, mode: 'busy', lockedNpcIds: [] })
      processNextStep()
      return true
    },

    confirm() {
      const state = get()
      if (!state.active || state.mode === 'busy') return

      if (state.mode === 'message') {
        const total = pageLength(state.pages, state.pageIndex)
        if (!state.pageComplete) {
          set({ revealedChars: total, pageComplete: true })
          return
        }
        playGbaSfx('blip')
        if (state.pageIndex + 1 < state.pages.length) {
          const nextIdx = state.pageIndex + 1
          set({
            pageIndex: nextIdx,
            revealedChars: 0,
            pageComplete: pageLength(state.pages, nextIdx) === 0,
          })
          return
        }
        processNextStep()
        return
      }

      if (state.mode === 'choice' && activeChoiceStep) {
        const chosen = activeChoiceStep.options[state.selectedChoice]
        if (!chosen) return
        playGbaSfx('blip')
        pickOption(chosen, activeChoiceStep)
      }
    },

    cancel() {
      const state = get()
      if (!state.active) return

      if (state.mode === 'message') {
        // B button also speeds up or advances dialogue like in Pokémon Emerald
        get().confirm()
        return
      }

      if (state.mode === 'choice' && activeChoiceStep) {
        const cancelOpt =
          activeChoiceStep.options[activeChoiceStep.cancelIndex] ??
          activeChoiceStep.options[activeChoiceStep.options.length - 1]
        if (!cancelOpt) return
        playGbaSfx('cancel')
        pickOption(cancelOpt, activeChoiceStep)
      }
    },

    moveChoice(delta) {
      const state = get()
      if (state.mode !== 'choice' || state.choices.length === 0) return
      const next = (state.selectedChoice + delta + state.choices.length) % state.choices.length
      if (next !== state.selectedChoice) {
        playGbaSfx('select')
        set({ selectedChoice: next })
      }
    },

    selectChoiceIndex(index) {
      const state = get()
      if (state.mode !== 'choice' || !activeChoiceStep) return
      const opt = activeChoiceStep.options[index]
      if (!opt) return
      playGbaSfx('blip')
      set({ selectedChoice: index })
      pickOption(opt, activeChoiceStep)
    },

    tickTypewriter(dtMs) {
      const state = get()
      if (state.mode !== 'message' || state.pageComplete) return
      const total = pageLength(state.pages, state.pageIndex)
      const nextChars = state.revealedChars + (dtMs / 1000) * CHARS_PER_SEC
      if (nextChars >= total) {
        set({ revealedChars: total, pageComplete: true })
      } else {
        set({ revealedChars: nextChars })
      }
    },

    toggleSound() {
      useAudioStore.getState().toggleMuted()
      set({ soundEnabled: !useAudioStore.getState().muted })
    },

    setSoundEnabled(enabled) {
      useAudioStore.getState().setMuted(!enabled)
      set({ soundEnabled: enabled })
    },

    reset() {
      finishInteraction()
    },
  }
})
