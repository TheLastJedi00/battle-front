# Spec 010 — Interior da Battle Pike: tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** uma branch `feat/<fase>` por fase. Consolidar em `release/010-battle-pike-interior`.
- **Commits:** um commit por task no formato `<tipo>(pike): <descrição>`, marcando `[x]` no mesmo commit.
- **TDD:** `battlePikeRooms.ts` e `battlePikeScripts.ts` testados antes da implementação.

---

## Fase 1 — Extração das 6 Salas da Battle Pike & Sprites (`feat/pike-extractor`)

- [x] **1.1 Adicionar `BATTLE_PIKE_INTERIOR_SPECS` (6 salas) e sprites novos ao extrator**
  - **Alterar** `scripts/pokeemerald/extractInteriorMap.ts`: declarar `Lobby`, `Corridor`, `ThreePathRoom`, `RoomNormal`, `RoomWildMons` e `RoomFinal`, extraindo `OBJ_EVENT_GFX_LINK_RECEPTIONIST`, `OBJ_EVENT_GFX_LUCY`, `OBJ_EVENT_GFX_KIRLIA` e `OBJ_EVENT_GFX_DUSCLOPS`.
  - **Alterar** `scripts/import-battle-frontier.ts` e `src/logic/interiorMap.ts`: registrar os 6 `MAP_BATTLE_FRONTIER_BATTLE_PIKE_*` + retorno à porta externa `(42, 28)`.
  - **Como verificar:** `npm run map:import` gera os 6 JSONs + 12 PNGs em `public/maps/interiors/`; `npx vitest run src/logic/interiorMap.test.ts` passa.

---

## Fase 2 — Lógica das 3 Cortinas & Scripts TDD (`feat/pike-scripts`)

- [ ] **2.1 Testes TDD em `src/logic/battlePikeScripts.test.ts` (falhando)**
  - Testar `rollPikeThreePaths(seed)` e `getHintTextForRoomType(roomType)` (garantindo correspondência entre a dica do `HintGiver` e a cortina anunciada);
  - Testar Lobby (`Attendant`, `Hiker`, `Twin`, `Beauty`, `RulesBoard`, `ShowResults`), `Corridor` `onEnter`, `ThreePathRoom` (`HintGiver`, `Left/Center/RightRoomWarp`, `NoTurningBack`), `RoomNormal` (eventos de cura, StatusMon, NPC e saída), `RoomWildMons` (`NoTurningBack` + saída) e `RoomFinal` (parabéns + retorno ao Lobby).

- [ ] **2.2 Implementar `battlePikeRooms.ts`, `battlePikeScripts.ts` e `pikeSession` em `worldStore.ts`**
  - Criar `src/logic/battlePikeRooms.ts` e `src/logic/battlePikeScripts.ts`;
  - Adicionar `pikeSession` (`roomIndex`, `totalRooms`, `paths`, `hintedPath`, `activeRoomType`) em `worldStore.ts` e conectar em `npcScripts.ts` e `App.tsx`.
  - **Como verificar:** `npx vitest run src/logic/battlePikeScripts.test.ts`, `npm run lint` e `npm run build` passam.

---

## Fase 3 — Cena 3D Temática Seviper & Cortinas (`feat/pike-3d-props`)

- [ ] **3.1 Criar `src/world/interiors/BattlePikeProps3D.tsx` e plugar em `InteriorScene.tsx`**
  - Modelar os 3 pórticos com cortinas roxo/carmim 3D na `ThreePathRoom`, colunas serpentinas com anéis dourados, balcão do Lobby e iluminação dramática por caminho.
  - **Como verificar:** `npm run lint`, `npm run build` e conferência visual no Chrome nas 6 salas.

---

## Fase 4 — Integridade, E2E no Chrome & Documentação (`feat/pike-tests-docs`)

- [ ] **4.1 Expandir `frontierIntegrity.test.ts` e criar `e2e/battle-pike.spec.ts`**
  - Validar os 6 JSONs, 23 `coord_events` e scripts do Lobby em `frontierIntegrity.test.ts`.
  - Criar `e2e/battle-pike.spec.ts` testando no Chrome: entrada/saída `(42, 27)` ↔ `(42, 28)` (`mus_b_pike`), `RulesBoard`, `ShowResults`, fluxo completo `Lobby → Corridor → ThreePathRoom (HintGiver + NoTurningBack + escolha de cortina) → RoomNormal / RoomWildMons → RoomFinal → Lobby`.
  - **Como verificar:** `npm test` e `npm run e2e` passam 100%.

- [ ] **4.2 Atualizar `AGENTS.md` / `CLAUDE.md`, validação final e merge em `release/010-battle-pike-interior`**

---

## Registro de alterações

_Nenhuma alteração registrada até o momento._
