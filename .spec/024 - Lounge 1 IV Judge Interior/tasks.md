# Spec 024 — Interior do Lounge 1 (IV Judge / Stats Breeder): tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** `feat/<fase>`, consolidando em `release/024-lounge1-iv-judge`.
- **Commits:** `<tipo>(lounge1): <descrição>`, marcando `[x]` no mesmo commit.
- **TDD:** `lounge1Scripts.test.ts` antes da implementação.

---

## Fase 1 — Extração, Fórmula do IV Judge (TDD) & E2E (`feat/lounge1`)

- [x] **1.1 Adicionar `BattleFrontier_Lounge1` ao extrator e registrar warp `(60, 44)` ↔ `(60, 45)`**
  - **Alterar** `scripts/pokeemerald/extractInteriorMap.ts`, `scripts/import-battle-frontier.ts` e `src/logic/interiorMap.ts`.

- [x] **1.2 Testes TDD e implementação de `src/logic/lounge1Scripts.ts`**
  - Testar a fórmula fiel do IV Judge (`sum <= 90` / `<= 120` / `<= 150` / `> 150` e `bestIv <= 15` / `<= 25` / `<= 30` / `=== 31`), menu interativo de escolha de Pokémon para avaliação pelo `Breeder`, e diálogos de `Boy1` e `Boy2`.

- [x] **1.3 Expandir `frontierIntegrity.test.ts`, criar `e2e/lounge1.spec.ts` e atualizar docs**
  - Testar no Chrome entrada/saída `(60,44)` ↔ `(60,45)`, avaliação de IVs no `Breeder` e diálogos de `Boy1`/`Boy2`; consolidar em `release/024-lounge1-iv-judge`.
  - **Como verificar:** `npm run lint`, `npm test`, `npm run build` e `npm run e2e` passam 100%.

---

## Registro de alterações

_Nenhuma alteração registrada até o momento._
