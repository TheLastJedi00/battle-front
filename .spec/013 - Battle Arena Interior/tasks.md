# Spec 013 — Interior da Battle Arena: tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** uma branch `feat/<fase>` por fase. Consolidar em `release/013-battle-arena-interior`.
- **Commits:** um commit por task no formato `<tipo>(arena): <descrição>`, marcando `[x]` no mesmo commit.
- **TDD:** `battleArenaScripts.ts` testado antes da implementação.

---

## Fase 1 — Extração das 3 Salas & Sprite Greta (`feat/arena-extractor`)

- [x] **1.1 Adicionar `BATTLE_ARENA_INTERIOR_SPECS` (3 salas) e `OBJ_EVENT_GFX_GRETA` ao extrator**
  - **Alterar** `scripts/pokeemerald/extractInteriorMap.ts`: declarar `BattleArenaLobby` (`16×13`), `BattleArenaCorridor` (`18×14`) e `BattleArenaBattleRoom` (`16×11`), resolvendo `VAR_0` (oponente / Greta) e `VAR_1` (protagonista).
  - **Alterar** `scripts/import-battle-frontier.ts` e `src/logic/interiorMap.ts`: registrar os 3 `MAP_BATTLE_FRONTIER_BATTLE_ARENA_*` + retorno `(95, 30)`.
  - **Como verificar:** `npm run map:import` gera os 3 JSONs + 6 PNGs; `npx vitest run src/logic/interiorMap.test.ts` passa.

---

## Fase 2 — Scripts TDD & Entrada Bilateral no Dojo (`feat/arena-scripts`)

- [x] **2.1 Testes TDD em `src/logic/battleArenaScripts.test.ts` (falhando)**
  - Testar Lobby (`Attendant` `CHALLENGE`/`INFO`/`CANCEL`, `ShowResults`, `RulesBoard` com regras Mind/Skill/Body, 4 visitantes), `Corridor` `onEnter` e `BattleRoom` `onEnter` (entrada simultânea do jogador pela esquerda e oponente pela direita, anúncio do juiz e retorno ao Lobby).

- [x] **2.2 Implementar `src/logic/battleArenaScripts.ts` e integrar em `npcScripts.ts`/`App.tsx`/`Npcs.tsx`**
  - Adicionar `arenaSession` em `worldStore.ts` e overrides de `LOCALID_ARENA_BATTLE_PLAYER`/`OPPONENT` em `Npcs.tsx`.
  - **Como verificar:** `npx vitest run src/logic/battleArenaScripts.test.ts`, `npm run lint` e `npm run build` passam.

---

## Fase 3 — Cena 3D do Dojo (`feat/arena-3d-props`)

- [x] **3.1 Criar `src/world/interiors/BattleArenaProps3D.tsx` e plugar em `InteriorScene.tsx`**
  - Modelar o tatame elevado, estandartes vermelhos/brancos, colunas de madeira escura e balcão do dojo.
  - **Como verificar:** `npm run lint`, `npm run build` e conferência visual no Chrome nas 3 salas.

---

## Fase 4 — Integridade, E2E no Chrome & Documentação (`feat/arena-tests-docs`)

- [x] **4.1 Expandir `frontierIntegrity.test.ts` e criar `e2e/battle-arena.spec.ts`**
  - Validar os 3 JSONs + resolução de scripts do Lobby em `frontierIntegrity.test.ts`.
  - Criar `e2e/battle-arena.spec.ts` testando no Chrome: entrada/saída `(95, 29)` ↔ `(95, 30)` (`mus_b_arena`), `RulesBoard`, `ShowResults` e fluxo `Lobby → Corridor → BattleRoom (9 NPCs) → Lobby`.
  - **Como verificar:** `npm test` e `npm run e2e` passam 100%.

- [x] **4.2 Atualizar `AGENTS.md` / `CLAUDE.md`, validação final e merge em `release/013-battle-arena-interior`**

---

## Registro de alterações

_Nenhuma alteração registrada até o momento._
