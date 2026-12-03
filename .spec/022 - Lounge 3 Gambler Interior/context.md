# Spec 022 — Interior do Lounge 3 (Gambler / Apostas BP)

## Contexto e relação com as Specs 001–021

- Esta **Spec 022** entrega o **Lounge 3** (`BattleFrontier_Lounge3`, `9×10` tiles, 469 linhas de script) — a casa do famoso **Gambler de Battle Points**, onde o apostador propõe desafios de aposta (`5 BP`, `10 BP` ou `15 BP`) ligados a uma instalação específica da Battle Frontier (Tower Singles/Doubles, Dome, Palace, Arena, Factory, Pike ou Pyramid), acompanhado de 4 frequentadores (`FatMan`, `Woman`, `PokefanF`, `Man`).

## Catálogo da sala (`pokeemerald-expansion`)

Porta externa na ilha (`frontier.json`): **`(121, 31)` → `MAP_BATTLE_FRONTIER_LOUNGE3 #0`** (saída devolve o jogador a `(121, 32)` olhando `down`).

| Mapa original (`mapId`) | Dimensão | Tilesets | Música | NPCs | Warps |
|---|---:|---|---|---:|---|
| `BattleFrontier_Lounge3` | `9×10` | `gTileset_Building` + `gTileset_BattleFrontier` | `MUS_B_TOWER_RS` | 5 (`Gambler`, `FatMan`, `Woman`, `PokefanF`, `Man`) | 1 (`(4,9)`) |

## Escopo

### Incluído na Spec 022
- [ ] Extração de `BattleFrontier_Lounge3` (`9×10`) + registro de warp `(121, 31)` ↔ `(121, 32)`.
- [ ] Scripts completos do `Gambler` (menu interativo de aposta `5 BP` / `10 BP` / `15 BP` / `CANCEL` vinculado ao `worldStore.battlePoints` + estado de aposta ativa e textos reais de `BattleFrontier_Lounge3/scripts.inc`) e dos 4 frequentadores em `src/logic/lounge3Scripts.ts`.
- [ ] Reuso de `LoungeProps3D.tsx`, testes TDD, integridade e E2E (`e2e/lounge3.spec.ts`).
