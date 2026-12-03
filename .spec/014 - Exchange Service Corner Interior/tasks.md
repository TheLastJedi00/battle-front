# Spec 014 — Interior do Exchange Service Corner: tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** uma branch `feat/<fase>` por fase. Consolidar em `release/014-exchange-service-corner`.
- **Commits:** `<tipo>(exchange): <descrição>`, marcando `[x]` no mesmo commit.
- **TDD:** `exchangeCornerScripts.ts` testado antes da implementação.

---

## Fase 1 — Extração do Mapa & Música `MUS_B_TOWER_RS` (`feat/exchange-extractor`)

- [x] **1.1 Adicionar `BattleFrontier_ExchangeServiceCorner` e `mus_b_tower_rs` ao extrator**
  - **Alterar** `scripts/pokeemerald/extractInteriorMap.ts`, `scripts/pokeemerald/extractAudio.ts`, `src/audio/types.ts`, `scripts/import-battle-frontier.ts` e `src/logic/interiorMap.ts`.
  - Garantir extração de `sailor` (caso ainda não extraído) e mapeamento do retorno externo para `(66, 29)`.
  - **Como verificar:** `npm run map:import` gera `exchange-service-corner.json` + PNGs e `mus_b_tower_rs` no `audio-manifest.json`.

---

## Fase 2 — Scripts TDD, Saldo BP & `ShopCatalogOverlay.tsx` (`feat/exchange-scripts-ui`)

- [x] **2.1 Testes TDD em `src/logic/exchangeCornerScripts.test.ts` (falhando)**
  - Testar todos os 4 balcões (`DecorClerk1`, `DecorClerk2`, `VitaminClerk`, `HoldItemClerk`) validando os catálogos exatos de preços em BP, descrições reais extraídas do `scripts.inc`, e resolução dos 5 visitantes (`RichBoy`, `PokefanF`, `Sailor`, `Man`, `Girl`).

- [ ] **2.2 Implementar `exchangeCornerScripts.ts`, `ShopCatalogOverlay.tsx` e `battlePoints` no `worldStore.ts`**
  - Adicionar passo `showShopCatalog` em `npcScripts.ts`/`interactionStore.ts` e criar `src/ui/ShopCatalogOverlay.tsx` (`data-testid="shop-catalog"`) com suporte a moedas `'BP'` e `'₽'` (já pronto para Poké Mart e Move Tutors).
  - **Como verificar:** `npx vitest run src/logic/exchangeCornerScripts.test.ts`, `npm run lint` e `npm run build` passam.

---

## Fase 3 — Cena 3D, Integridade, E2E & Documentação (`feat/exchange-3d-e2e`)

- [ ] **3.1 Criar `src/world/interiors/ExchangeProps3D.tsx`, expandir `frontierIntegrity.test.ts` e criar `e2e/exchange-corner.spec.ts`**
  - Modelar os 4 balcões, vitrines iluminadas e estantes 3D em `ExchangeProps3D.tsx`.
  - Testar no Chrome entrada/saída `(66, 28)` ↔ `(66, 29)` (`mus_b_tower_rs`), interação via `MB_COUNTER` com os 4 balcões abrindo `[data-testid="shop-catalog"]`, resgate de item descontando BP e diálogos dos visitantes.
  - Atualizar `AGENTS.md` / `CLAUDE.md` e consolidar em `release/014-exchange-service-corner`.
  - **Como verificar:** `npm run lint`, `npm test`, `npm run build` e `npm run e2e` passam 100%.

---

## Registro de alterações

_Nenhuma alteração registrada até o momento._
