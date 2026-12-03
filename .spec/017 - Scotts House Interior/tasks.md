# Spec 017 — Interior da Scott's House: tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** uma branch `feat/<fase>` por fase. Consolidar em `release/017-scotts-house`.
- **Commits:** `<tipo>(scott): <descrição>`, marcando `[x]` no mesmo commit.
- **TDD:** `scottsHouseScripts.ts` testado antes da implementação.

---

## Fase 1 — Extração & Scripts TDD (`feat/scott-house`)

- [x] **1.1 Adicionar `BattleFrontier_ScottsHouse` ao extrator e registrar warp `(44, 5)` ↔ `(44, 6)`**
  - **Alterar** `scripts/pokeemerald/extractInteriorMap.ts`, `scripts/import-battle-frontier.ts` e `src/logic/interiorMap.ts`.
  - **Como verificar:** `npm run map:import` gera `scotts-house.json` (`6×8`, 1 NPC, 17 textos).

- [ ] **1.2 Testes TDD e implementação de `src/logic/scottsHouseScripts.ts`**
  - Escrever `src/logic/scottsHouseScripts.test.ts` (primeira visita com boas-vindas/BP + segunda visita com menu de marcos Silver/Gold e comentários de Scott), depois implementar `scottsHouseScripts.ts` e plugar em `npcScripts.ts`.
  - **Como verificar:** `npx vitest run src/logic/scottsHouseScripts.test.ts` passa 100%.

---

## Fase 2 — Cena 3D, Integridade, E2E & Documentação (`feat/scott-3d-e2e`)

- [ ] **2.1 Criar `ScottsHouseProps3D.tsx`, expandir `frontierIntegrity.test.ts` e criar `e2e/scotts-house.spec.ts`**
  - Modelar mesa, estante, poltrona e iluminação cálida em `src/world/interiors/ScottsHouseProps3D.tsx`.
  - Testar no Chrome entrada/saída `(44, 5)` ↔ `(44, 6)` (`mus_b_tower_rs`) e 1ª + 2ª conversas com Scott.
  - Atualizar `AGENTS.md` / `CLAUDE.md` e consolidar em `release/017-scotts-house`.
  - **Como verificar:** `npm run lint`, `npm test`, `npm run build` e `npm run e2e` passam 100%.

---

## Registro de alterações

_Nenhuma alteração registrada até o momento._
