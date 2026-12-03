# Spec 008 — Interior da Battle Dome: tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** uma branch `feat/<fase>` por fase, partindo de `release/007-battle-tower-interior` (ou `main` após merge). Consolidar em `release/008-battle-dome-interior`.
- **Commits:** um commit por task no formato `<tipo>(dome): <descrição>`, marcando `[x]` no mesmo commit.
- **TDD:** escrever e commitar os testes unitários antes da implementação nos módulos puros (`battleDomeScripts.ts` e validações de extrator/warp).
- **Fidelidade:** todas as 4 salas, textos em inglês, NPCs e áudio vêm de `vendor/pokeemerald-expansion`. Sem lógica de combate.

---

## Fase 1 — Extração das 4 Salas da Battle Dome & Áudio (`feat/dome-extractor`)

- [x] **1.1 Adicionar `BATTLE_DOME_INTERIOR_SPECS`, `mus_b_dome_lobby` e `se_applause` ao extrator e reimportar**
  - **Alterar** `scripts/pokeemerald/extractInteriorMap.ts`:
    - declarar `BATTLE_DOME_INTERIOR_SPECS` com `BattleFrontier_BattleDomeLobby` (`23×17`), `BattleFrontier_BattleDomeCorridor` (`48×7`), `BattleFrontier_BattleDomePreBattleRoom` (`9×8`) e `BattleFrontier_BattleDomeBattleRoom` (`20×10`), resolvendo `OBJ_EVENT_GFX_VAR_0` (oponente / Tucker) e `OBJ_EVENT_GFX_VAR_1` (protagonista);
    - garantir extração dos novos sprites (`OBJ_EVENT_GFX_REPORTER_M`, `OBJ_EVENT_GFX_GIRL_2`, `OBJ_EVENT_GFX_TUCKER` se disponível).
  - **Alterar** `scripts/pokeemerald/extractAudio.ts`, `src/audio/types.ts` e `src/logic/npcScripts.ts`:
    - adicionar trilha `mus_b_dome_lobby` (`mus_b_dome_lobby.mid`) e SFX `'applause'` (`se_applause.mid`).
  - **Alterar** `scripts/import-battle-frontier.ts` e `src/logic/interiorMap.ts`:
    - chamar `extractAllBattleDomeInteriors` no `npm run map:import` e registrar os 4 `MAP_BATTLE_FRONTIER_BATTLE_DOME_*` em `INTERIOR_MAP_URLS` + spawn de saída `(19, 18)` olhando `down`.
  - **Como verificar:** `npm run map:import` gera os 4 JSONs + 8 PNGs em `public/maps/interiors/`; `npx vitest run src/logic/interiorMap.test.ts` passa.

---

## Fase 2 — Mobiliário 3D HD-2D & Arquibancada (`feat/dome-3d-props`)

- [x] **2.1 Criar `src/world/interiors/BattleDomeProps3D.tsx` e plugar em `InteriorScene.tsx`**
  - **Criar** `src/world/interiors/BattleDomeProps3D.tsx`:
    - `BattleDomeLobby`: balcões duplos de mármore/azul-esportivo (`MB_COUNTER`), moldura 3D do painel do Tournament Tree e `RulesBoard`, colunas laterais e letreiro luminoso superior;
    - `BattleDomeCorridor` (`48×7`): pilastras rítmicas e luminárias de teto ao longo do túnel esportivo;
    - `BattleDomePreBattleRoom`: balcão da atendente e console lateral;
    - `BattleDomeBattleRoom`: arquibancada 3D escalonada ao norte para os 11 espectadores, ringue central iluminado e holofotes sutis com emissivo seletivo.
  - **Alterar** `src/world/interiors/InteriorScene.tsx`: renderizar `<BattleDomeProps3D map={map} />` para mapas `MAP_BATTLE_FRONTIER_BATTLE_DOME_*`.
  - **Como verificar:** `npm run lint` e `npm run build` limpos; inspeção visual no Chrome das 4 salas.

---

## Fase 3 — Scripts TDD, Cutscenes & Tournament Tree UI (`feat/dome-scripts-ui`)

- [x] **3.1 Testes TDD em `src/logic/battleDomeScripts.test.ts` (falhando)**
  - **Criar** `src/logic/battleDomeScripts.test.ts` cobrindo:
    - Singles/Doubles attendants no Lobby (`CHALLENGE` → `LV. 50`/`OPEN LEVEL` → `domeSession` + warp para `BattleDomeCorridor`; `INFO`; `CANCEL`);
    - `ShowSinglesResults`, `ShowDoublesResults`, `ShowPrevTourneyTree` (emite passo `showTourneyTree`), `RulesBoard` multi-tópico e os 4 visitantes (`Man`, `Lass`, `FatMan`, `Maniac`);
    - `buildBattleDomeOnEnterSteps` para `Corridor` (`moveNpc` + `movePlayer` + warp `PreBattleRoom`), `PreBattleRoom` (menu `VIEW TOURNEY TREE` / `ENTER ARENA` / `RETURN TO LOBBY`) e `BattleRoom` (entrada sob `sfx('applause')`, anúncio do locutor + escolha `RETURN TO LOBBY` / `LOOK AROUND`);
    - gerador determinístico da chave de 16 treinadores (`generateDomeBracket`).

- [ ] **3.2 Implementar `battleDomeScripts.ts`, `TourneyTreeOverlay.tsx` e integração com `worldStore`/`interactionStore`**
  - **Alterar** `src/logic/npcScripts.ts`, `src/state/interactionStore.ts`, `src/state/worldStore.ts` e `src/App.tsx`:
    - adicionar passo `showTourneyTree` e estado `domeSession` + registro do `onEnter` da Battle Dome.
  - **Criar** `src/logic/battleDomeScripts.ts` e `src/ui/TourneyTreeOverlay.tsx` (`data-testid="tourney-tree"`), montado em `src/App.tsx`.
  - **Alterar** `src/world/Npcs.tsx`: suporte a override do sprite do jogador (`LOCALID_DOME_PLAYER`) e oponente (`LOCALID_DOME_OPPONENT`).
  - **Como verificar:** `npx vitest run src/logic/battleDomeScripts.test.ts`, `npm run lint` e `npm run build` passam 100%.

---

## Fase 4 — Integridade, E2E no Chrome & Documentação (`feat/dome-tests-docs`)

- [ ] **4.1 Expandir `src/logic/frontierIntegrity.test.ts` e criar `e2e/battle-dome.spec.ts`**
  - **Alterar** `src/logic/frontierIntegrity.test.ts`: validar os 4 JSONs + PNGs da Battle Dome, `mus_b_dome_lobby`, `applause` e resolução de todos os NPCs/signs do `BattleDomeLobby`.
  - **Criar** `e2e/battle-dome.spec.ts`: testar no Chrome (`http://localhost:4200`) entrada/saída por `(19, 17)` ↔ `(19, 18)` com troca `mus_b_frontier` ↔ `mus_b_dome_lobby`, `ShowPrevTourneyTree` (`[data-testid="tourney-tree"]`), `RulesBoard`, `ResultsBoard` e fluxo completo `Lobby → Corridor → PreBattleRoom → BattleRoom (mus_b_dome + applause) → Lobby`, zero 404s e zero erros de console.
  - **Como verificar:** `npm test` e `npm run e2e` passam 100%.

- [ ] **4.2 Atualizar `AGENTS.md` / `CLAUDE.md`, validação final e merge em `release/008-battle-dome-interior`**
  - Documentar as 4 salas da Battle Dome e `TourneyTreeOverlay.tsx`; validar `lint`, `test`, `build` e `e2e`.

---

## Registro de alterações

_Nenhuma alteração registrada até o momento._
