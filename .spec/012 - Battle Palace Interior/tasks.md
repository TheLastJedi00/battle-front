# Spec 012 — Interior da Battle Palace: tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** uma branch `feat/<fase>` por fase. Consolidar em `release/012-battle-palace-interior`.
- **Commits:** um commit por task no formato `<tipo>(palace): <descrição>`, marcando `[x]` no mesmo commit.
- **TDD:** `battlePalaceScripts.ts` testado antes da implementação.

---

## Fase 1 — Extração das 3 Salas & Pokémon Overworld (`feat/palace-extractor`)

- [x] **1.1 Adicionar `BATTLE_PALACE_INTERIOR_SPECS` (3 salas) e sprites de Pokémon/Spenser ao extrator**
  - **Alterar** `scripts/pokeemerald/extractInteriorMap.ts`: declarar `BattlePalaceLobby` (`25×12`), `BattlePalaceCorridor` (`17×14`) e `BattlePalaceBattleRoom` (`15×10`), extraindo `azurill`, `kirlia`, `pikachu`, `azumarill`, `wingull`, `dusclops` e `spenser`.
  - **Alterar** `scripts/import-battle-frontier.ts` e `src/logic/interiorMap.ts`: registrar os 3 `MAP_BATTLE_FRONTIER_BATTLE_PALACE_*` + saída `(101, 57)`.
  - **Como verificar:** `npm run map:import` gera os 3 JSONs + 6 PNGs + sprites; `npx vitest run src/logic/interiorMap.test.ts` passa.

---

## Fase 2 — Scripts TDD & Cutscenes Zen (`feat/palace-scripts`)

- [x] **2.1 Testes TDD em `src/logic/battlePalaceScripts.test.ts` (falhando)**
  - Testar Singles/Doubles attendants no Lobby (`CHALLENGE` → `LV. 50`/`OPEN LEVEL` → warp `BattlePalaceCorridor`), `ShowSinglesResults`, `ShowDoublesResults`, `RulesBoard` multi-tópico (incluindo explicação de Naturezas) e os 4 visitantes (`BlackBelt`, `Maniac`, `Man`, `Beauty`);
  - Testar `buildBattlePalaceOnEnterSteps` para `Corridor` (escolta pelo jardim até `BattleRoom`) e `BattleRoom` (entrada com `Dusclops`/`Azurill` + retorno ao Lobby).

- [x] **2.2 Implementar `src/logic/battlePalaceScripts.ts` e conectar em `npcScripts.ts`/`App.tsx`**
  - Adicionar `palaceSession` em `worldStore.ts`, roteamento de scripts `BattleFrontier_BattlePalace*` e overrides de `LOCALID_PALACE_BATTLE_PLAYER` / `OPPONENT` em `Npcs.tsx`.
  - **Como verificar:** `npx vitest run src/logic/battlePalaceScripts.test.ts`, `npm run lint` e `npm run build` passam.

---

## Fase 3 — Cena 3D Oriental & Pátio Zen (`feat/palace-3d-props`)

- [x] **3.1 Criar `src/world/interiors/BattlePalaceProps3D.tsx` e plugar em `InteriorScene.tsx`**
  - Modelar pilares de madeira laqueada, lanternas quentes emissivas, balcões duplos do Lobby e iluminação crepuscular serena para os pátios `Corridor` e `BattleRoom`.
  - **Como verificar:** `npm run lint`, `npm run build` e conferência visual no Chrome nas 3 salas.

---

## Fase 4 — Integridade, E2E no Chrome & Documentação (`feat/palace-tests-docs`)

- [x] **4.1 Expandir `frontierIntegrity.test.ts` e criar `e2e/battle-palace.spec.ts`**
  - Validar os 3 JSONs + sprites de Pokémon + resolução de NPCs/signs do Lobby em `frontierIntegrity.test.ts`.
  - Criar `e2e/battle-palace.spec.ts` testando no Chrome: entrada/saída `(101, 56)` ↔ `(101, 57)` (`mus_b_palace`), `RulesBoard`, `ResultsBoard` e fluxo `Lobby → Corridor (7 NPCs/Pokémon) → BattleRoom → Lobby`.
  - **Como verificar:** `npm test` e `npm run e2e` passam 100%.

- [x] **4.2 Atualizar `AGENTS.md` / `CLAUDE.md`, validação final e merge em `release/012-battle-palace-interior`**

---

## Registro de alterações

_Nenhuma alteração registrada até o momento._
