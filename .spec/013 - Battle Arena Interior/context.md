# Spec 013 — Interior da Battle Arena

## Contexto e relação com as Specs 001–012

- Esta **Spec 013** entrega o interior completo da **Battle Arena** — o dojo japonês de artes marciais comandado pela Arena Tycoon Greta, famoso pelo sistema de julgamento em 3 turnos (**Mind / Skill / Body** — Mente, Técnica e Corpo).
- Sem lógica de batalhas: foco total nas **3 salas originais** (`Lobby`, `Corridor`, `BattleRoom`), nos 15 NPCs (incluindo os 4 guardas Black Belt nos cantos do dojo e o árbitro-locutor), no painel interativo explicativo do julgamento Mind/Skill/Body e na atmosfera de dojo HD-2D.

## Catálogo das 3 salas da Battle Arena (`pokeemerald-expansion`)

Porta externa na ilha (`frontier.json`): **`(95, 29)` → `MAP_BATTLE_FRONTIER_BATTLE_ARENA_LOBBY #0`** (saída devolve o jogador a `(95, 30)` olhando `down`).

| # | Mapa original (`mapId`) | Dimensão | Tilesets | Música | NPCs | Signs | Função & Fluxo fiel (sem batalha) |
|---|---|---:|---|---|---:|---:|---|
| 1 | `BattleFrontier_BattleArenaLobby` | `16×13` | `gTileset_Building` + `gTileset_BattleArena` | `MUS_B_ARENA` | 5 | 2 | Recepção do dojo: `Attendant` `BLACK_BELT` (`(7,7)`), `ShowResults` `(5,9)`, `RulesBoard` `(1,7)` explicando as regras de 3 turnos + Mind/Skill/Body, e 4 visitantes (`Woman`, `Man`, `Camper`, `Youngster`). |
| 2 | `BattleFrontier_BattleArenaCorridor` | `18×14` | `gTileset_Building` + `gTileset_BattleArena` | `MUS_B_ARENA` | 1 | 0 | Corredor do dojo: `BLACK_BELT` (`(9,12)`) conduz o desafiante até o salão central de combate. |
| 3 | `BattleFrontier_BattleArenaBattleRoom` | `16×11` | `gTileset_Building` + `gTileset_BattleArena` | `MUS_B_ARENA` | 9 | 0 | **Dojo Principal**: **4 guardas `BLACK_BELT`** nos cantos do tatame, 2 assistentes laterais, locutor/árbitro (`(7,4)`), jogador entrando pela esquerda (`(0,6)`) e oponente pela direita (`(15,6)`, com cameo da **Arena Tycoon Greta**), gongo (`se_ding_dong` / SFX marcial), apresentação do placar **Mind / Skill / Body** e escolha `RETURN TO LOBBY` / `LOOK AROUND`. |

## Decisões arquitetônicas

| # | Decisão | Motivo |
|---|---|---|
| 1 | **Cartão demonstrativo Mind / Skill / Body (reaproveitando `ResultsBoard.tsx` ou overlay compacto):** ao interagir com o `RulesBoard` ou assistir à introdução do árbitro na `BattleRoom`, apresentar de forma visual os 3 critérios oficiais (`MIND`, `SKILL`, `BODY`) com os textos reais extraídos de `BattleArenaLobby/scripts.inc` e `BattleArenaBattleRoom/scripts.inc`. | Valoriza a identidade única da Battle Arena sem criar sistemas complexos de combate. |
| 2 | **Volumetria de Dojo Japonês (`BattleArenaProps3D.tsx`):** tatame elevado central na `BattleRoom`, vigas de cedro escuro, estandartes marciais vermelhos/brancos nas paredes norte, gongo/sino decorativo e balcão tradicional no Lobby. | Destaca o contraste estético com a Battle Palace e Battle Tower. |

## Escopo

### Incluído na Spec 013
- [ ] Extração das 3 salas da Battle Arena + sprite `greta` em `extractInteriorMap.ts`.
- [ ] Registro dos 3 `MAP_BATTLE_FRONTIER_BATTLE_ARENA_*` + porta externa `(95, 29)` ↔ `(95, 30)`.
- [ ] Scripts completos do Lobby, cutscene do `Corridor` e entrada bilateral do jogador + oponente na `BattleRoom` em `src/logic/battleArenaScripts.ts`.
- [ ] Mobiliário 3D de dojo em `BattleArenaProps3D.tsx`.
- [ ] Testes TDD, integridade e E2E no Chrome (`e2e/battle-arena.spec.ts`).

### Fora da Spec 013
- Execução real de batalhas de 3 turnos com cálculo de julgamento Mind/Skill/Body.

## Impacto na arquitetura

```text
scripts/pokeemerald/
  extractInteriorMap.ts          # adiciona BATTLE_ARENA_INTERIOR_SPECS (3 salas)
src/logic/
  battleArenaScripts.ts          # scripts do Lobby, Corridor e BattleRoom (entrada bilateral)
  battleArenaScripts.test.ts     # testes TDD
src/world/interiors/
  BattleArenaProps3D.tsx         # tatame 3D, estandartes, vigas de cedro e balcão do dojo
e2e/
  battle-arena.spec.ts           # suíte E2E no Chrome das 3 salas
```
