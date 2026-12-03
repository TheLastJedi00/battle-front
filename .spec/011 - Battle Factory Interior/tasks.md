# Spec 011 — Interior da Battle Factory: tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** uma branch `feat/<fase>` por fase. Consolidar em `release/011-battle-factory-interior`.
- **Commits:** um commit por task no formato `<tipo>(factory): <descrição>`, marcando `[x]` no mesmo commit.
- **TDD:** `battleFactorySets.ts` e `battleFactoryScripts.ts` testados antes da implementação.

---

## Fase 1 — Extração das 3 Salas & Sprites da Factory (`feat/factory-extractor`)

- [x] **1.1 Adicionar `BATTLE_FACTORY_INTERIOR_SPECS` (3 salas) e novos sprites ao extrator**
  - **Alterar** `scripts/pokeemerald/extractInteriorMap.ts`: declarar `Lobby` (`19×12`), `PreBattleRoom` (`17×14`) e `BattleRoom` (`13×12`), extraindo `OBJ_EVENT_GFX_SCIENTIST_1`, `OBJ_EVENT_GFX_WOMAN_1`, `OBJ_EVENT_GFX_PICNICKER` e `OBJ_EVENT_GFX_NOLAND`.
  - **Alterar** `scripts/import-battle-frontier.ts` e `src/logic/interiorMap.ts`: registrar os 3 `MAP_BATTLE_FRONTIER_BATTLE_FACTORY_*` + retorno à porta externa `(11, 39)`.
  - **Como verificar:** `npm run map:import` gera os 3 JSONs + 6 PNGs; `npx vitest run src/logic/interiorMap.test.ts` passa.

---

## Fase 2 — Pool de Rental Pokémon, Scripts TDD & Terminal UI (`feat/factory-scripts-ui`)

- [x] **2.1 Testes TDD em `src/logic/battleFactoryScripts.test.ts` (falhando)**
  - Testar `drawRentalDraft(levelMode, seed)` (6 Pokémon distintos com golpes/itens/naturezas válidos) e `buildOpponentStyleHint(pool)`;
  - Testar Lobby (`SinglesAttendant`, `DoublesAttendant`, `ShowSinglesResults`, `ShowDoublesResults`, `RulesBoard`, 4 visitantes), `PreBattleRoom` `onEnter` (dica do cientista + passo `showRentalTerminal` + confirmação dos 3 Pokémon + warp para `BattleRoom`) e `BattleRoom` (entrada com 6 cientistas + retorno ao Lobby).

- [ ] **2.2 Implementar `battleFactorySets.ts`, `battleFactoryScripts.ts` e `RentalTerminalOverlay.tsx`**
  - Adicionar passo `showRentalTerminal` em `npcScripts.ts`/`interactionStore.ts` e `factorySession` (`mode`, `levelMode`, `draftPool`, `selectedIds`) em `worldStore.ts`;
  - Criar `src/ui/RentalTerminalOverlay.tsx` (`data-testid="rental-terminal"`) permitindo selecionar 3 Pokémon e confirmar (ou cancelar de volta ao Lobby).
  - **Como verificar:** `npx vitest run src/logic/battleFactoryScripts.test.ts`, `npm run lint` e `npm run build` passam.

---

## Fase 3 — Cena 3D Laboratorial (`feat/factory-3d-props`)

- [ ] **3.1 Criar `src/world/interiors/BattleFactoryProps3D.tsx` e plugar em `InteriorScene.tsx`**
  - Modelar os 2 balcões metálicos, terminais com tela ciano emissiva (`Bloom`), cápsulas laterais na `PreBattleRoom` e a arena industrial cercada pelos 6 postos de cientistas na `BattleRoom`.
  - **Como verificar:** `npm run lint`, `npm run build` e conferência visual no Chrome nas 3 salas.

---

## Fase 4 — Integridade, E2E no Chrome & Documentação (`feat/factory-tests-docs`)

- [ ] **4.1 Expandir `frontierIntegrity.test.ts` e criar `e2e/battle-factory.spec.ts`**
  - Validar os 3 JSONs + PNGs e todos os NPCs/signs do Lobby em `frontierIntegrity.test.ts`.
  - Criar `e2e/battle-factory.spec.ts` testando no Chrome: entrada/saída `(11, 38)` ↔ `(11, 39)` (`mus_b_factory`), `RulesBoard`, `ResultsBoard`, fluxo `Lobby → PreBattleRoom → seleção de 3 Rental Pokémon em [data-testid="rental-terminal"] → BattleRoom → Lobby`.
  - **Como verificar:** `npm test` e `npm run e2e` passam 100%.

- [ ] **4.2 Atualizar `AGENTS.md` / `CLAUDE.md`, validação final e merge em `release/011-battle-factory-interior`**

---

## Registro de alterações

_Nenhuma alteração registrada até o momento._
