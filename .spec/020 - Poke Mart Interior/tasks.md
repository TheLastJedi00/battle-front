# Spec 020 — Interior do Poké Mart: tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** `feat/<fase>`, consolidando em `release/020-poke-mart`.
- **Commits:** `<tipo>(mart): <descrição>`, marcando `[x]` no mesmo commit.
- **TDD:** `pokeMartScripts.test.ts` antes da implementação.

---

## Fase 1 — Extração, Música `MUS_POKE_MART` & Scripts TDD (`feat/mart-interior`)

- [x] **1.1 Adicionar `BattleFrontier_Mart`, `OBJ_EVENT_GFX_MART_EMPLOYEE` e `mus_poke_mart` ao pipeline**
  - **Alterar** `scripts/pokeemerald/extractInteriorMap.ts`, `scripts/pokeemerald/extractAudio.ts`, `src/audio/types.ts`, `scripts/import-battle-frontier.ts` e `src/logic/interiorMap.ts` (retorno `(51, 52)`).
  - **Como verificar:** `npm run map:import` gera `poke-mart.json` (`11×8`) e `mus_poke_mart`.

- [x] **1.2 Testes TDD e implementação de `src/logic/pokeMartScripts.ts`**
  - Testar os 13 itens exatos + preços no `Clerk` (`showShopCatalog` em moeda `'₽'`) e os 3 visitantes (`OldWoman` face down, `OldMan`, `Boy`).
  - **Como verificar:** `npx vitest run src/logic/pokeMartScripts.test.ts` passa 100%.

---

## Fase 2 — Prateleiras 3D, Integridade, E2E & Documentação (`feat/mart-3d-e2e`)

- [x] **2.1 Criar `PokeMartProps3D.tsx`, expandir `frontierIntegrity.test.ts` e criar `e2e/poke-mart.spec.ts`**
  - Modelar prateleiras 3D e balcão azul (`MB_COUNTER`); testar no Chrome entrada/saída `(51,51)` ↔ `(51,52)` (`mus_poke_mart`), abertura do `[data-testid="shop-catalog"]` via `MB_COUNTER` e diálogos dos clientes.
  - Atualizar `AGENTS.md` / `CLAUDE.md` e consolidar em `release/020-poke-mart`.
  - **Como verificar:** `npm run lint`, `npm test`, `npm run build` e `npm run e2e` passam 100%.

---

## Registro de alterações

_Nenhuma alteração registrada até o momento._
