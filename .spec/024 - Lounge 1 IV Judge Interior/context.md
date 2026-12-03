# Spec 024 — Interior do Lounge 1 (IV Judge / Stats Breeder)

## Contexto e relação com as Specs 001–023

- Esta **Spec 024** entrega o lendário **Lounge 1** (`BattleFrontier_Lounge1`, `9×10` tiles, 259 linhas de script) — a casa do **primeiro IV Judge (Stats Judge) da história de Pokémon**, o `Breeder` (`OLD_MAN` em `(0,6)`) que avalia o potencial geral dos IVs (`Average` / `Above Average` / `Quite Impressive` / `Wonderfully Outstanding`) e o melhor atributo (`HP`, `Attack`, `Defense`, `Sp. Atk`, `Sp. Def`, `Speed` — `Flawless` / `Impressive` / `Quite Good` / `Decent`) de qualquer Pokémon da equipe, acompanhado por `Boy1` e `Boy2`.

## Catálogo da sala (`pokeemerald-expansion`)

Porta externa na ilha (`frontier.json`): **`(60, 44)` → `MAP_BATTLE_FRONTIER_LOUNGE1 #0`** (saída devolve o jogador a `(60, 45)` olhando `down`).

| Mapa original (`mapId`) | Dimensão | Tilesets | Música | NPCs | Warps |
|---|---:|---|---|---:|---|
| `BattleFrontier_Lounge1` | `9×10` | `gTileset_Building` + `gTileset_BattleFrontier` | `MUS_B_TOWER_RS` | 3 (`Breeder`, `Boy1`, `Boy2`) | 1 (`(4,9)`) |

## Escopo

### Incluído na Spec 024
- [ ] Extração de `BattleFrontier_Lounge1` (`9×10`) + registro de warp `(60, 44)` ↔ `(60, 45)`.
- [ ] Motor puro da fórmula oficial de avaliação de IVs do Emerald + menu de seleção de Pokémon de demonstração da equipe do jogador em `src/logic/lounge1Scripts.ts` (exibindo exatamente os 21 textos oficiais do `Breeder` + `Boy1` e `Boy2`).
- [ ] Reuso de `LoungeProps3D.tsx`, testes TDD, integridade e E2E (`e2e/lounge1.spec.ts`).
