# Spec 025 — Interior do Lounge 5 (Nature Girl): tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** `feat/<fase>`, consolidando em `release/025-lounge5-nature-girl`.
- **Commits:** `<tipo>(lounge5): <descrição>`, marcando `[x]` no mesmo commit.
- **TDD:** `lounge5Scripts.test.ts` antes da implementação.

---

## Fase 1 — Extração, Tabela das 25 Naturezas (TDD) & E2E (`feat/lounge5`)

- [x] **1.1 Adicionar `BattleFrontier_Lounge5`, `little_girl` e `little_boy` ao extrator e registrar warp `(78, 51)` ↔ `(78, 52)`**
  - **Alterar** `scripts/pokeemerald/extractInteriorMap.ts`, `scripts/import-battle-frontier.ts` e `src/logic/interiorMap.ts`.

- [ ] **1.2 Testes TDD e implementação de `src/logic/lounge5Scripts.ts`**
  - Testar o mapeamento das 25 Naturezas para as falas oficiais da `NatureGirl` (HP cheio / HP baixo), menu interativo e diálogos de `Gentleman`, `BlackBelt` e `LittleBoy`.

- [ ] **1.3 Expandir `frontierIntegrity.test.ts`, criar `e2e/lounge5.spec.ts` e atualizar docs**
  - Testar no Chrome entrada/saída `(78,51)` ↔ `(78,52)` e consulta na `NatureGirl` + visitantes; consolidar em `release/025-lounge5-nature-girl`.
  - **Como verificar:** `npm run lint`, `npm test`, `npm run build` e `npm run e2e` passam 100%.

---

## Registro de alterações

_Nenhuma alteração registrada até o momento._
