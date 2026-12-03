# Spec 009 — Interior da Battle Pyramid: tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** uma branch `feat/<fase>` por fase. Consolidar em `release/009-battle-pyramid-interior`.
- **Commits:** um commit por task no formato `<tipo>(pyramid): <descrição>`, marcando `[x]` no mesmo commit.
- **TDD:** lógica pura (`battlePyramidFloor.ts`, `battlePyramidScripts.ts`) testada antes da implementação.

---

## Fase 1 — Extração das 3 Salas, Sprite Brandon & Música do Topo (`feat/pyramid-extractor`)

- [x] **1.1 Adicionar `BATTLE_PYRAMID_INTERIOR_SPECS`, `OBJ_EVENT_GFX_BRANDON` e `mus_b_pyramid_top` ao pipeline**
  - **Alterar** `scripts/pokeemerald/extractInteriorMap.ts`: declarar `BattleFrontier_BattlePyramidLobby` (`15×18`), `BattleFrontier_BattlePyramidFloor` (`8×8` + metadados dos metatiles de parede/chão/portal azul) e `BattleFrontier_BattlePyramidTop` (`34×23`), extraindo `OBJ_EVENT_GFX_BRANDON` e `OBJ_EVENT_GFX_ITEM_BALL`.
  - **Alterar** `scripts/pokeemerald/extractAudio.ts` e `src/audio/types.ts`: adicionar `mus_b_pyramid_top`.
  - **Alterar** `scripts/import-battle-frontier.ts` e `src/logic/interiorMap.ts`: registrar os 3 `MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_*` + retorno à porta externa `(114, 15)`.
  - **Como verificar:** `npm run map:import` gera os 3 JSONs + PNGs e `brandon.png`; `npx vitest run src/logic/interiorMap.test.ts` passa.

---

## Fase 2 — Gerador de Andar Escuro & Scripts TDD (`feat/pyramid-logic-scripts`)

- [x] **2.1 Testes TDD em `src/logic/battlePyramidScripts.test.ts` (falhando)**
  - Testar `generatePyramidFloorLayout(floorNumber)` (caminho garantido por BFS do spawn até o portal azul, posicionamento de itens e guias, cálculo de direção cardeal para a escada);
  - Testar `buildBattlePyramidInteractionSteps` para Lobby (`Attendant`, `HintGiver`, `Woman`, `FatMan`, `RulesBoard`, `ShowResults`), guias/itens no `Floor` (aumentam `lightRadius`) e `BattlePyramidTop` (`Attendant` + `coord_event` `BattleBrandon`).

- [ ] **2.2 Implementar `battlePyramidFloor.ts`, `battlePyramidScripts.ts` e gatilho de `coord_events` em `Player.tsx`**
  - **Alterar** `src/player/Player.tsx`: ao concluir passo (`finishStep`), verificar `map.coordEvents` e disparar o script correspondente (reutilizável pela Spec 010 Battle Pike!).
  - **Criar** `src/logic/battlePyramidFloor.ts` e `src/logic/battlePyramidScripts.ts`; adicionar `pyramidSession` (`floor`, `lightRadius`, `itemsCollected`, `totalFloors`) em `src/state/worldStore.ts`.
  - **Como verificar:** `npx vitest run src/logic/battlePyramidScripts.test.ts`, `npm run lint` e `npm run build` passam.

---

## Fase 3 — Cena 3D da Pirâmide, Lanterna Dinâmica & Cume (`feat/pyramid-3d-scene`)

- [ ] **3.1 Criar `src/world/interiors/BattlePyramidProps3D.tsx` e iluminação radial de escuridão**
  - **Criar** `src/world/interiors/BattlePyramidProps3D.tsx`:
    - `BattlePyramidLobby`: pilares de arenito, tochas laterais com glow e estátua/pórtico da escada;
    - `BattlePyramidFloor`: `PointLight` quente seguindo `playerVisual` com distância proporcional a `pyramidSession.lightRadius` + ambiente escuro profundo (`#04060a`), portal azul emissivo pulsando no tile de saída e itens brilhantes;
    - `BattlePyramidTop`: céu crepuscular aberto de altitude (`#1c243b`), escadaria 3D de arenito e iluminação dramática no pedestal de Brandon.
  - **Alterar** `src/world/interiors/InteriorScene.tsx` para integrar `<BattlePyramidProps3D map={map} />` e o modo escuro da Pirâmide.
  - **Como verificar:** `npm run lint`, `npm run build` e inspeção visual no Chrome nas 3 salas.

---

## Fase 4 — Integridade, E2E no Chrome & Documentação (`feat/pyramid-tests-docs`)

- [ ] **4.1 Expandir `frontierIntegrity.test.ts` e criar `e2e/battle-pyramid.spec.ts`**
  - Validar os 3 interiores + `mus_b_pyramid_top` + `brandon.png` em `frontierIntegrity.test.ts`.
  - Criar `e2e/battle-pyramid.spec.ts` testando no Chrome: entrada/saída por `(114, 14)` ↔ `(114, 15)`, `HintGiver`, `RulesBoard`, `ShowResults`, desafio no `BattlePyramidFloor` (aumento do `lightRadius` ao falar com guia / coletar item + warp pelo portal azul), chegada ao `BattlePyramidTop` (`mus_b_pyramid_top` + `coord_event` com Brandon) e retorno ao Lobby.
  - **Como verificar:** `npm test` e `npm run e2e` passam 100%.

- [ ] **4.2 Atualizar `AGENTS.md` / `CLAUDE.md`, validação final e merge em `release/009-battle-pyramid-interior`**

---

## Registro de alterações

_Nenhuma alteração registrada até o momento._
