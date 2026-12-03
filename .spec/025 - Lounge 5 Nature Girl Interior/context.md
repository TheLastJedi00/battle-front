# Spec 025 — Interior do Lounge 5 (Nature Girl / Battle Palace Specialist)

## Contexto e relação com as Specs 001–024

- Esta **Spec 025** entrega o **Lounge 5** (`BattleFrontier_Lounge5`, `13×8` tiles, 126 linhas de script) — a casa da **Nature Girl** (`LITTLE_GIRL` em `(12,4)`), especialista que identifica como a **Natureza** de qualquer Pokémon influencia seu comportamento em batalha na Battle Palace (HP alto vs HP baixo), acompanhada por `Gentleman`, `BlackBelt` e `LittleBoy`.

## Catálogo da sala (`pokeemerald-expansion`)

Porta externa na ilha (`frontier.json`): **`(78, 51)` → `MAP_BATTLE_FRONTIER_LOUNGE5 #0`** (saída devolve o jogador a `(78, 52)` olhando `down`).

| Mapa original (`mapId`) | Dimensão | Tilesets | Música | NPCs | Warps |
|---|---:|---|---|---:|---|
| `BattleFrontier_Lounge5` | `13×8` | `gTileset_Building` + `gTileset_BattleFrontier` | `MUS_B_TOWER_RS` | 4 (`NatureGirl`, `Gentleman`, `BlackBelt`, `LittleBoy`) | 2 (`(1,7)`, `(2,7)`) |

## Escopo

### Incluído na Spec 025
- [ ] Extração de `BattleFrontier_Lounge5` (`13×8`) + sprites `little_girl`, `little_boy` + registro de warp `(78, 51)` ↔ `(78, 52)`.
- [ ] Tabela oficial das **25 Naturezas** da Battle Palace + scripts interativos da `NatureGirl` (escolher Pokémon/Natureza e ler o texto exato correspondente dentre os 15 textos extraídos de `BattleFrontier_Lounge5/scripts.inc`) e dos 3 visitantes em `src/logic/lounge5Scripts.ts`.
- [ ] Reuso de `LoungeProps3D.tsx`, testes TDD, integridade e E2E (`e2e/lounge5.spec.ts`).
