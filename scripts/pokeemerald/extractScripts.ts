import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { DialogueDatabase, DialogueScriptMeta } from '../../src/logic/types'

export type ExtractedDialogues = Record<string, string[][]>
export type ExtractedScriptMeta = Record<string, DialogueScriptMeta>

function unquoteGbaString(raw: string): string {
  const trimmed = raw.trim()
  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) {
    return trimmed.slice(1, -1)
  }
  return trimmed
}

/**
 * Converts a list of `.string "..."` literal lines from pokeemerald `.inc` files
 * into GBA dialogue pages (each page = 1 or 2 visible lines).
 *
 * - `\p` starts a fresh page (clear box).
 * - `\n` moves to the second line on the current page.
 * - `\l` scrolls up 1 line (creating a new page keeping the previous bottom line on top).
 * - `$` terminates the string.
 */
export function parseGbaStringLiteral(rawLines: string[]): string[][] {
  const joined = rawLines.map(unquoteGbaString).join('')
  const withoutTerminator = joined.replace(/\$$/, '')

  const pages: string[][] = []
  let currentLines: string[] = ['']

  const pushCurrentPage = () => {
    const cleaned = currentLines.map((l) => l.trim()).filter((l) => l.length > 0)
    if (cleaned.length > 0) {
      pages.push(cleaned)
    }
  }

  let i = 0
  while (i < withoutTerminator.length) {
    if (withoutTerminator[i] === '\\' && i + 1 < withoutTerminator.length) {
      const code = withoutTerminator[i + 1]
      if (code === 'p') {
        pushCurrentPage()
        currentLines = ['']
        i += 2
        continue
      }
      if (code === 'n') {
        currentLines.push('')
        i += 2
        continue
      }
      if (code === 'l') {
        // Scroll line: emit current 2-line page, then start next page with the last line at top
        const cleaned = currentLines.map((l) => l.trim()).filter((l) => l.length > 0)
        if (cleaned.length > 0) {
          pages.push(cleaned)
          const carry = cleaned[cleaned.length - 1]
          currentLines = [carry, '']
        } else {
          currentLines = ['']
        }
        i += 2
        continue
      }
      if (code === '"') {
        currentLines[currentLines.length - 1] += '"'
        i += 2
        continue
      }
    }
    currentLines[currentLines.length - 1] += withoutTerminator[i]
    i++
  }

  pushCurrentPage()
  return pages
}

/**
 * Parses a pokeemerald `.inc` / `.s` script file, extracting both:
 * - `texts`: label -> string[][] (pages of lines)
 * - `scripts`: scriptLabel -> { facePlayer, textLabels }
 */
export function parseScriptsInc(source: string): DialogueDatabase {
  const texts: ExtractedDialogues = {}
  const scripts: ExtractedScriptMeta = {}

  const lines = source.split(/\r?\n/)
  let currentLabel: string | null = null
  let currentStrings: string[] = []
  let currentFacePlayer = false
  let currentTextLabels: string[] = []
  let isScriptBlock = false

  const flush = () => {
    if (!currentLabel) return
    if (currentStrings.length > 0) {
      texts[currentLabel] = parseGbaStringLiteral(currentStrings)
    } else if (isScriptBlock) {
      scripts[currentLabel] = {
        facePlayer: currentFacePlayer,
        textLabels: currentTextLabels,
      }
    }
    currentLabel = null
    currentStrings = []
    currentFacePlayer = false
    currentTextLabels = []
    isScriptBlock = false
  }

  for (const rawLine of lines) {
    // Strip inline @ comments outside quotes
    const line = rawLine.trim()
    if (!line || line.startsWith('@')) continue

    const labelMatch = /^([A-Za-z0-9_]+)::?$/.exec(line)
    if (labelMatch) {
      flush()
      currentLabel = labelMatch[1]
      continue
    }

    if (!currentLabel) continue

    const strMatch = /^\.string\s+(".+")$/.exec(line)
    if (strMatch) {
      currentStrings.push(strMatch[1])
      continue
    }

    // Script commands
    if (line === 'faceplayer') {
      currentFacePlayer = true
      isScriptBlock = true
      continue
    }

    const msgboxMatch = /^msgbox\s+([A-Za-z0-9_]+)(?:\s*,\s*([A-Za-z0-9_]+))?/.exec(line)
    if (msgboxMatch) {
      const textLabel = msgboxMatch[1]
      const msgType = msgboxMatch[2] ?? 'MSGBOX_DEFAULT'
      currentTextLabels.push(textLabel)
      if (msgType === 'MSGBOX_NPC') {
        currentFacePlayer = true
      }
      isScriptBlock = true
      continue
    }

    const messageMatch = /^message\s+([A-Za-z0-9_]+)/.exec(line)
    if (messageMatch) {
      currentTextLabels.push(messageMatch[1])
      isScriptBlock = true
      continue
    }

    if (/^(lock|lockall|end|goto|call|applymovement|release|return)\b/.test(line)) {
      isScriptBlock = true
    }
  }

  flush()
  return { texts, scripts }
}

const FALLBACK_COMMON_TEXTS: Record<string, string[][]> = {
  Text_PokemartSign: [['All your item needs fulfilled!', 'POKéMON MART']],
  Text_PokecenterSign: [['Heal Your POKéMON!', 'POKéMON CENTER']],
  gText_Sudowoodo_Attacked: [
    ["The weird tree doesn't like the", 'WAILMER PAIL!'],
    ['The weird tree attacked!'],
  ],
}

export function extractBattleFrontierScripts(repoDir: string): DialogueDatabase {
  const texts: ExtractedDialogues = {}
  const scripts: ExtractedScriptMeta = {}

  const sources = [
    'data/maps/BattleFrontier_OutsideWest/scripts.inc',
    'data/maps/BattleFrontier_OutsideEast/scripts.inc',
    'data/maps/BattleFrontier_BattleDomeLobby/scripts.inc',
    'data/scripts/flavor_text.inc',
  ]

  for (const rel of sources) {
    const full = resolve(repoDir, rel)
    if (!existsSync(full)) continue
    const parsed = parseScriptsInc(readFileSync(full, 'utf8'))
    Object.assign(texts, parsed.texts)
    Object.assign(scripts, parsed.scripts)
  }

  // Extract gText_Sudowoodo_Attacked from data/event_scripts.s if available
  const eventScriptsPath = resolve(repoDir, 'data/event_scripts.s')
  if (existsSync(eventScriptsPath)) {
    const raw = readFileSync(eventScriptsPath, 'utf8')
    const idx = raw.indexOf('gText_Sudowoodo_Attacked::')
    if (idx !== -1) {
      const slice = raw.slice(idx, idx + 400)
      const parsed = parseScriptsInc(slice)
      if (parsed.texts['gText_Sudowoodo_Attacked']) {
        texts['gText_Sudowoodo_Attacked'] = parsed.texts['gText_Sudowoodo_Attacked']
      }
    }
  }

  // Ensure common sign & Sudowoodo texts exist even if repo structure varies
  for (const [label, pages] of Object.entries(FALLBACK_COMMON_TEXTS)) {
    if (!texts[label]) {
      texts[label] = pages
    }
  }

  // Map Common_EventScript_ShowPokemartSign / ShowPokemonCenterSign aliases
  scripts['Common_EventScript_ShowPokemartSign'] = {
    facePlayer: false,
    textLabels: ['Text_PokemartSign'],
  }
  scripts['Common_EventScript_ShowPokemonCenterSign'] = {
    facePlayer: false,
    textLabels: ['Text_PokecenterSign'],
  }

  // Keep only Battle Frontier Outside + common texts/scripts to keep frontier.json compact
  const filteredScripts: ExtractedScriptMeta = {}
  const keptTextLabels = new Set<string>([
    'Text_PokemartSign',
    'Text_PokecenterSign',
    'gText_Sudowoodo_Attacked',
  ])

  for (const [key, meta] of Object.entries(scripts)) {
    if (
      key.startsWith('BattleFrontier_OutsideWest_') ||
      key.startsWith('BattleFrontier_OutsideEast_') ||
      key === 'Common_EventScript_ShowPokemartSign' ||
      key === 'Common_EventScript_ShowPokemonCenterSign'
    ) {
      filteredScripts[key] = meta
      for (const lbl of meta.textLabels) {
        keptTextLabels.add(lbl)
      }
    }
  }

  const filteredTexts: ExtractedDialogues = {}
  for (const [key, pages] of Object.entries(texts)) {
    if (
      keptTextLabels.has(key) ||
      key.startsWith('BattleFrontier_OutsideWest_Text_') ||
      key.startsWith('BattleFrontier_OutsideEast_Text_')
    ) {
      filteredTexts[key] = pages
    }
  }

  return {
    texts: filteredTexts,
    scripts: filteredScripts,
  }
}
