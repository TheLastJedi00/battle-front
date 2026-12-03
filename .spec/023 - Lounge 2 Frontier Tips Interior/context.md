# Spec 023 — Interior do Lounge 2 (Frontier Tips & Maniacs)

## Contexto e relação com as Specs 001–022

- Esta **Spec 023** entrega o **Lounge 2** (`BattleFrontier_Lounge2`, `13×8` tiles, 370 linhas de script) — a casa dos **4 Frontier Maniacs** (que oferecem análises e rumores sobre todas as 7 instalações da Frontier, incluindo dicas sobre o próximo desafio da Battle Tower, Battle Dome, Battle Palace, Battle Arena, Battle Factory, Battle Pike e Battle Pyramid) e da corredora `TriathleteF`.

## Catálogo da sala (`pokeemerald-expansion`)

Porta externa na ilha (`frontier.json`): **`(45, 44)` → `MAP_BATTLE_FRONTIER_LOUNGE2 #0`** (saída devolve o jogador a `(45, 45)` olhando `down`).

| Mapa original (`mapId`) | Dimensão | Tilesets | Música | NPCs | Warps |
|---|---:|---|---|---:|---|
| `BattleFrontier_Lounge2` | `13×8` | `gTileset_Building` + `gTileset_BattleFrontier` | `MUS_B_TOWER_RS` | 5 (`FrontierManiac`, `Maniac1`, `Maniac2`, `Maniac3`, `TriathleteF`) | 2 (`(1,7)`, `(2,7)`) |

## Escopo

### Incluído na Spec 023
- [ ] Extração de `BattleFrontier_Lounge2` (`13×8`) + sprite `running_triathlete_f` + registro de warp `(45,44)` ↔ `(45,45)`.
- [ ] Scripts completos em `src/logic/lounge2Scripts.ts`: `FrontierManiac` com menu/seleção de dica por instalação da Frontier (expondo todos os 35 textos originais extraídos de `BattleFrontier_Lounge2/scripts.inc`), `Maniac1..3` e `TriathleteF`.
- [ ] Reuso de `LoungeProps3D.tsx`, testes TDD, integridade e E2E (`e2e/lounge2.spec.ts`).
