# Spec 018 — Interior da Artisan Cave (1F + B1F): tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** uma branch `feat/<fase>` por fase. Consolidar em `release/018-artisan-cave`.
- **Commits:** `<tipo>(cave): <descrição>`, marcando `[x]` no mesmo commit.
- **TDD:** `interiorMap.test.ts` (warps West↔B1F↔1F↔East) e `artisanCaveScripts.test.ts` antes da implementação.

---

## Fase 1 — Extração da Caverna (`1F` + `B1F`), `hidden_item` & Música (`feat/cave-extractor`)

- [x] **1.1 Adicionar `ArtisanCave_1F`, `ArtisanCave_B1F`, `hidden_item` e `mus_petalburg_woods` ao pipeline**
  - **Alterar** `scripts/pokeemerald/extractInteriorMap.ts`: suportar `bg_events` com `type === 'hidden_item'` gerando `signs` com `scriptId: 'Common_EventScript_HiddenItem_<item>'` e extrair `ArtisanCave_1F` (`21×22`) e `ArtisanCave_B1F` (`46×54`).
  - **Alterar** `scripts/pokeemerald/extractAudio.ts`, `src/audio/types.ts`, `scripts/import-battle-frontier.ts` e `src/logic/interiorMap.ts`: adicionar `mus_petalburg_woods` e warps `OutsideWest(39,55) ↔ B1F(8,48)`, `B1F(38,5) ↔ 1F(6,5)`, `1F(10,17) ↔ OutsideEast(84,7)`.
  - **Como verificar:** `npm run map:import` gera `artisan-cave-1f.json` + `artisan-cave-b1f.json`; `npx vitest run src/logic/interiorMap.test.ts` passa.

---

## Fase 2 — Scripts TDD de Coleta & Cena 3D de Gruta (`feat/cave-scripts-3d`)

- [x] **2.1 Testes TDD e implementação de `src/logic/artisanCaveScripts.ts`**
  - Testar coleta das 2 Poké Balls (`hideNpc` + `setFlag` + mensagem de item encontrado) e dos 4 `hidden_item` (coletáveis uma única vez por flag na sessão).
  - Implementar e integrar em `src/logic/npcScripts.ts`.

- [x] **2.2 Criar `src/world/interiors/ArtisanCaveProps3D.tsx` e plugar em `InteriorScene.tsx`**
  - Iluminação atmosférica de caverna, paredes perimetrais rochosas, estalagmites instanciadas e feixes de luz nas entradas/escadas.
  - **Como verificar:** `npm run lint` e `npm run build` limpos.

---

## Fase 3 — Integridade, E2E de Travessia Completa & Documentação (`feat/cave-tests-docs`)

- [ ] **3.1 Expandir `frontierIntegrity.test.ts` e criar `e2e/artisan-cave.spec.ts`**
  - Validar ambos os JSONs + `mus_petalburg_woods` + 4 `hidden_item` em `frontierIntegrity.test.ts`.
  - Testar no Chrome: entrar por West `(39,55)` → `ArtisanCave_B1F` (`mus_petalburg_woods`) → coletar item/hidden item → subir escada `(38,5)` para `ArtisanCave_1F` → sair pela boca Leste em `(84,8)` (`mus_b_frontier`).
  - Atualizar `AGENTS.md` / `CLAUDE.md` e consolidar em `release/018-artisan-cave`.
  - **Como verificar:** `npm run lint`, `npm test`, `npm run build` e `npm run e2e` passam 100%.

---

## Registro de alterações

_Nenhuma alteração registrada até o momento._
