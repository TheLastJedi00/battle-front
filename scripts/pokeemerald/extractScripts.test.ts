import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  extractBattleFrontierScripts,
  parseGbaStringLiteral,
  parseScriptsInc,
} from './extractScripts'

describe('parseGbaStringLiteral', () => {
  it('separa páginas em \\p, agrupa linhas em \\n e \\l, remove $ e preserva {PLAYER}', () => {
    const pages = parseGbaStringLiteral([
      '"{PLAYER} flashed the TICKET.\\p"',
      '"Perfect! That\'s all you need!\\n"',
      '"And where would you like to go?\\l"',
      '"Choose your destination!$"',
    ])

    expect(pages).toEqual([
      ['{PLAYER} flashed the TICKET.'],
      ["Perfect! That's all you need!", 'And where would you like to go?'],
      ['And where would you like to go?', 'Choose your destination!'],
    ])
  })

  it('decodifica POKéMON, reticências e múltiplas páginas limpas', () => {
    const pages = parseGbaStringLiteral([
      '"This is the BATTLE TOWER!\\n"',
      '"Keep the win streak as the toughest\\l"',
      '"TRAINER!\\p"',
      '"POKéMON… $"',
    ])

    expect(pages).toEqual([
      ['This is the BATTLE TOWER!', 'Keep the win streak as the toughest'],
      ['Keep the win streak as the toughest', 'TRAINER!'],
      ['POKéMON…'],
    ])
  })
})

describe('parseScriptsInc', () => {
  it('extrai labels de texto e metadados de scripts (MSGBOX_NPC, MSGBOX_SIGN, MSGBOX_DEFAULT)', () => {
    const source = `
Sample_EventScript_Npc::
\tmsgbox Sample_Text_Npc, MSGBOX_NPC
\tend

Sample_EventScript_Sign::
\tmsgbox Sample_Text_Sign, MSGBOX_SIGN
\tend

Sample_EventScript_Couple::
\tlock
\tmsgbox Sample_Text_Couple, MSGBOX_DEFAULT
\trelease
\tend

Sample_EventScript_Faced::
\tlock
\tfaceplayer
\tmsgbox Sample_Text_Faced, MSGBOX_DEFAULT
\trelease
\tend

Sample_Text_Npc:
\t.string "Hello there!\\n"
\t.string "Welcome!$"

Sample_Text_Sign:
\t.string "BATTLE DOME$"

Sample_Text_Couple:
\t.string "Talking together.$"

Sample_Text_Faced:
\t.string "Looking at you.$"
`
    const parsed = parseScriptsInc(source)
    expect(parsed.texts['Sample_Text_Npc']).toEqual([['Hello there!', 'Welcome!']])
    expect(parsed.texts['Sample_Text_Sign']).toEqual([['BATTLE DOME']])
    expect(parsed.scripts['Sample_EventScript_Npc']).toEqual({
      facePlayer: true,
      textLabels: ['Sample_Text_Npc'],
    })
    expect(parsed.scripts['Sample_EventScript_Sign']).toEqual({
      facePlayer: false,
      textLabels: ['Sample_Text_Sign'],
    })
    expect(parsed.scripts['Sample_EventScript_Couple']).toEqual({
      facePlayer: false,
      textLabels: ['Sample_Text_Couple'],
    })
    expect(parsed.scripts['Sample_EventScript_Faced']).toEqual({
      facePlayer: true,
      textLabels: ['Sample_Text_Faced'],
    })
  })
})

describe('extractBattleFrontierScripts', () => {
  const repoDir = resolve('vendor/pokeemerald-expansion')

  it.skipIf(!existsSync(repoDir))(
    'extrai todos os scripts de West, East, DomeLobby (Man3), placas comuns e Sudowoodo',
    () => {
      const db = extractBattleFrontierScripts(repoDir)

      // West Man3 lives in BattleFrontier_BattleDomeLobby/scripts.inc
      expect(db.scripts['BattleFrontier_OutsideWest_EventScript_Man3']).toEqual({
        facePlayer: true,
        textLabels: ['BattleFrontier_OutsideWest_Text_LongDreamedAboutBattleFrontier'],
      })
      expect(db.texts['BattleFrontier_OutsideWest_Text_LongDreamedAboutBattleFrontier']).toBeDefined()

      // Common signs
      expect(db.scripts['Common_EventScript_ShowPokemartSign']).toEqual({
        facePlayer: false,
        textLabels: ['Text_PokemartSign'],
      })
      expect(db.scripts['Common_EventScript_ShowPokemonCenterSign']).toEqual({
        facePlayer: false,
        textLabels: ['Text_PokecenterSign'],
      })
      expect(db.texts['Text_PokemartSign']?.[0]?.join(' ')).toContain('MART')
      expect(db.texts['Text_PokecenterSign']?.[0]?.join(' ')).toContain('CENTER')

      // Sudowoodo attacked text
      expect(db.texts['gText_Sudowoodo_Attacked']).toEqual([
        ["The weird tree doesn't like the", 'WAILMER PAIL!'],
        ['The weird tree attacked!'],
      ])

      // Couple without faceplayer
      expect(db.scripts['BattleFrontier_OutsideEast_EventScript_Cook']?.facePlayer).toBe(false)
      expect(db.scripts['BattleFrontier_OutsideEast_EventScript_Maniac2']?.facePlayer).toBe(false)
    },
  )
})
