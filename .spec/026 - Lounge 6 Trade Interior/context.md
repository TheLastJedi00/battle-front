# Spec 026 — Interior do Lounge 6 (Troca Skitty ↔ Meowth)

## Contexto e relação com as Specs 001–025

- Esta **Spec 026** entrega o **Lounge 6** (`BattleFrontier_Lounge6`, `9×10` tiles, 59 linhas de script) — a casa da treinadora `Beauty` (`Trader` em `(2,4)`) que realiza a **única troca in-game da Battle Frontier**: troca o **Meowth** (apelido *MEOWOW*, segurando Retro Mail) dela por um **Skitty** do jogador!

## Catálogo da sala (`pokeemerald-expansion`)

Porta externa na ilha (`frontier.json`): **`(61, 8)` → `MAP_BATTLE_FRONTIER_LOUNGE6 #0`** (saída devolve o jogador a `(61, 9)` olhando `down`).

| Mapa original (`mapId`) | Dimensão | Tilesets | Música | NPCs | Warps |
|---|---:|---|---|---:|---|
| `BattleFrontier_Lounge6` | `9×10` | `gTileset_Building` + `gTileset_BattleFrontier` | `MUS_B_TOWER_RS` | 1 (`Trader` `BEAUTY` `(2,4)`) | 1 (`(4,9)`) |

## Escopo

### Incluído na Spec 026
- [ ] Extração de `BattleFrontier_Lounge6` (`9×10`) + cry `'meowth-cry'` + registro de warp `(61, 8)` ↔ `(61, 9)`.
- [ ] Script completo da troca `Skitty ↔ Meowth` em `src/logic/lounge6Scripts.ts` (interpolando `{STR_VAR_1}=SKITTY` e `{STR_VAR_2}=MEOWTH`, escolha `YES`/`NO`, animação curta com SFX/cry `meowth-cry` + `FLAG_BATTLE_FRONTIER_TRADE_DONE` e diálogo pós-troca `SkittySoMuchCuterThanImagined`).
- [ ] Reuso de `LoungeProps3D.tsx`, testes TDD, integridade e E2E (`e2e/lounge6.spec.ts`).
