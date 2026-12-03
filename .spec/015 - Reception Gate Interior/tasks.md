# Spec 015 — Interior do Reception Gate: tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** uma branch `feat/<fase>` por fase. Consolidar em `release/015-reception-gate`.
- **Commits:** `<tipo>(gate): <descrição>`, marcando `[x]` no mesmo commit.
- **TDD:** `interiorMap.test.ts` (warps bidirecionais) e `receptionGateScripts.test.ts` antes da implementação.

---

## Fase 1 — Extração, Sprite Scott & Warps Bidirecionais (`feat/gate-extractor-warps`)

- [x] **1.1 Adicionar `BattleFrontier_ReceptionGate` e `OBJ_EVENT_GFX_SCOTT` ao extrator e suportar warps `#0`/`#1`**
  - **Alterar** `scripts/pokeemerald/extractInteriorMap.ts` e `scripts/import-battle-frontier.ts`: importar `BattleFrontier_ReceptionGate` (`9×14`) + sprite `scott`.
  - **Alterar** `src/logic/interiorMap.test.ts` e `src/logic/interiorMap.ts`: testar e implementar `resolveWarpSpawn` bidirecional (`(26,65)` ↔ `(4,13)` e `(26,61)` ↔ `(4,1)`), e atualizar `Player.tsx` para saída norte ao pressionar `up` no warp `(4,1)`.
  - **Como verificar:** `npm run map:import` e `npx vitest run src/logic/interiorMap.test.ts` passam.

---

## Fase 2 — Scripts TDD dos 4 Guias & Scott (`feat/gate-scripts`)

- [ ] **2.1 Testes TDD em `src/logic/receptionGateScripts.test.ts` (falhando)**
  - Testar `Greeter`, `FacilityGuide` (menu com as 7 instalações + `EXIT` com `reopenParentChoice`), `RulesGuide`, `FrontierPassGuide` e interação com `Scott`.

- [ ] **2.2 Implementar `src/logic/receptionGateScripts.ts` e conectar em `npcScripts.ts`**
  - **Como verificar:** `npx vitest run src/logic/receptionGateScripts.test.ts`, `npm run lint` e `npm run build` passam.

---

## Fase 3 — Cena 3D, Integridade, E2E & Documentação (`feat/gate-3d-e2e`)

- [ ] **3.1 Criar `ReceptionGateProps3D.tsx`, expandir `frontierIntegrity.test.ts` e criar `e2e/reception-gate.spec.ts`**
  - Modelar os 4 balcões simétricos (`MB_COUNTER`) e pórticos norte/sul em `src/world/interiors/ReceptionGateProps3D.tsx`.
  - Testar no Chrome: entrar pelo sul `(26,65)` → conversar com `FacilityGuide` via `MB_COUNTER` → atravessar e sair pelo norte em `(26,60)` → voltar pelo norte `(26,61)` e sair pelo sul `(26,66)`.
  - Atualizar `AGENTS.md` / `CLAUDE.md` e consolidar em `release/015-reception-gate`.
  - **Como verificar:** `npm run lint`, `npm test`, `npm run build` e `npm run e2e` passam 100%.

---

## Registro de alterações

_Nenhuma alteração registrada até o momento._
