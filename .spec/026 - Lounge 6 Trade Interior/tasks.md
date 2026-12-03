# Spec 026 — Interior do Lounge 6 (Troca Skitty ↔ Meowth): tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** `feat/<fase>`, consolidando em `release/026-lounge6-trade`.
- **Commits:** `<tipo>(lounge6): <descrição>`, marcando `[x]` no mesmo commit.
- **TDD:** `lounge6Scripts.test.ts` antes da implementação.

---

## Fase 1 — Extração, Script da Troca (TDD) & E2E (`feat/lounge6`)

- [x] **1.1 Adicionar `BattleFrontier_Lounge6` e cry `'meowth-cry'` ao extrator e registrar warp `(61, 8)` ↔ `(61, 9)`**
  - **Alterar** `scripts/pokeemerald/extractInteriorMap.ts`, `scripts/pokeemerald/extractAudio.ts`, `scripts/import-battle-frontier.ts` e `src/logic/interiorMap.ts`.

- [ ] **1.2 Testes TDD e implementação de `src/logic/lounge6Scripts.ts`**
  - Testar proposta de troca `Skitty ↔ Meowth` (sem `{STR_VAR_*}` pendentes), recusa (`NO` → `WellThatsFineToo`), aceite (`YES` → `setFlag('FLAG_BATTLE_FRONTIER_TRADE_DONE')` + cry `meowth-cry` + `PromiseIllBeGoodToIt`) e conversa pós-troca (`SkittySoMuchCuterThanImagined`).

- [ ] **1.3 Expandir `frontierIntegrity.test.ts`, criar `e2e/lounge6.spec.ts` e atualizar docs**
  - Testar no Chrome entrada/saída `(61,8)` ↔ `(61,9)`, recusa + conclusão da troca e diálogo pós-troca; consolidar em `release/026-lounge6-trade`.
  - **Como verificar:** `npm run lint`, `npm test`, `npm run build` e `npm run e2e` passam 100%.

---

## Registro de alterações

_Nenhuma alteração registrada até o momento._
