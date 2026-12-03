# Spec 016 — Interior do Ranking Hall: tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** uma branch `feat/<fase>` por fase. Consolidar em `release/016-ranking-hall`.
- **Commits:** `<tipo>(ranking): <descrição>`, marcando `[x]` no mesmo commit.
- **TDD:** `rankingHallScripts.ts` testado antes da implementação.

---

## Fase 1 — Extração do Salão `53×15` & `MUS_LILYCOVE_MUSEUM` (`feat/ranking-extractor`)

- [x] **1.1 Adicionar `BattleFrontier_RankingHall`, `OBJ_EVENT_GFX_BOY_3` e `mus_lilycove_museum` ao pipeline**
  - **Alterar** `scripts/pokeemerald/extractInteriorMap.ts`, `scripts/pokeemerald/extractAudio.ts`, `src/audio/types.ts`, `scripts/import-battle-frontier.ts` e `src/logic/interiorMap.ts`.
  - **Como verificar:** `npm run map:import` gera `ranking-hall.json` (`53×15`, 12 signs, 3 NPCs) e `mus_lilycove_museum`.

---

## Fase 2 — Scripts TDD dos 12 Quadros & 3 NPCs (`feat/ranking-scripts`)

- [x] **2.1 Testes TDD em `src/logic/rankingHallScripts.test.ts` (falhando)**
  - Testar resolução dos 10 quadros de recordes (emitem `showResults` com título/modalidade corretos), das 2 placas direcionais e dos 3 NPCs (`Attendant`, `NinjaBoy`, `Boy`).

- [ ] **2.2 Implementar `src/logic/rankingHallScripts.ts` e conectar em `npcScripts.ts`**
  - **Como verificar:** `npx vitest run src/logic/rankingHallScripts.test.ts`, `npm run lint` e `npm run build` passam.

---

## Fase 3 — Galeria 3D, Integridade, E2E & Documentação (`feat/ranking-3d-e2e`)

- [ ] **3.1 Criar `RankingHallProps3D.tsx`, expandir `frontierIntegrity.test.ts` e criar `e2e/ranking-hall.spec.ts`**
  - Modelar molduras douradas 3D dos 10 quadros, pedestais e colunas ao longo dos 53 tiles.
  - Testar no Chrome entrada/saída `(91, 12)` ↔ `(91, 13)` (`mus_lilycove_museum`), leitura de placas direcionais e abertura de `[data-testid="results-board"]` em quadros das alas Oeste, Centro e Leste.
  - Atualizar `AGENTS.md` / `CLAUDE.md` e consolidar em `release/016-ranking-hall`.
  - **Como verificar:** `npm run lint`, `npm test`, `npm run build` e `npm run e2e` passam 100%.

---

## Registro de alterações

_Nenhuma alteração registrada até o momento._
