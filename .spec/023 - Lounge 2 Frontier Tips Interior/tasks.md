# Spec 023 — Interior do Lounge 2 (Frontier Tips & Maniacs): tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** `feat/<fase>`, consolidando em `release/023-lounge2-frontier-tips`.
- **Commits:** `<tipo>(lounge2): <descrição>`, marcando `[x]` no mesmo commit.
- **TDD:** `lounge2Scripts.test.ts` antes da implementação.

---

## Fase 1 — Extração, Scripts TDD & E2E (`feat/lounge2`)

- [x] **1.1 Adicionar `BattleFrontier_Lounge2` e `OBJ_EVENT_GFX_RUNNING_TRIATHLETE_F` ao extrator e registrar warp `(45, 44)` ↔ `(45, 45)`**
  - **Alterar** `scripts/pokeemerald/extractInteriorMap.ts`, `scripts/import-battle-frontier.ts` e `src/logic/interiorMap.ts`.

- [x] **1.2 Testes TDD e implementação de `src/logic/lounge2Scripts.ts`**
  - Testar `FrontierManiac` (dicas das instalações com escolha de tópico + textos originais), `Maniac1`, `Maniac2`, `Maniac3` e `TriathleteF`.

- [ ] **1.3 Expandir `frontierIntegrity.test.ts`, criar `e2e/lounge2.spec.ts` e atualizar docs**
  - Testar no Chrome entrada/saída `(45,44)` ↔ `(45,45)` e interação com os 5 NPCs; consolidar em `release/023-lounge2-frontier-tips`.
  - **Como verificar:** `npm run lint`, `npm test`, `npm run build` e `npm run e2e` passam 100%.

---

## Registro de alterações

_Nenhuma alteração registrada até o momento._
