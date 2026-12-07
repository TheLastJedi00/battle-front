# Spec 022 — Interior do Lounge 3 (Gambler / Apostas BP): tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** `feat/<fase>`, consolidando em `release/022-lounge3-gambler`.
- **Commits:** `<tipo>(lounge3): <descrição>`, marcando `[x]` no mesmo commit.
- **TDD:** `lounge3Scripts.test.ts` antes da implementação.

---

## Fase 1 — Extração, Scripts TDD & E2E (`feat/lounge3`)

- [x] **1.1 Adicionar `BattleFrontier_Lounge3` ao extrator e registrar warp `(121, 31)` ↔ `(121, 32)`**
  - **Alterar** `scripts/pokeemerald/extractInteriorMap.ts`, `scripts/import-battle-frontier.ts` e `src/logic/interiorMap.ts`.

- [x] **1.2 Testes TDD e implementação de `src/logic/lounge3Scripts.ts`**
  - Testar menu de aposta do `Gambler` (`5 BP`, `10 BP`, `15 BP`, `CANCEL`, verificação de saldo BP e aposta já ativa) e os 4 frequentadores (`FatMan`, `Woman`, `PokefanF`, `Man`).

- [x] **1.3 Expandir `frontierIntegrity.test.ts`, criar `e2e/lounge3.spec.ts` e atualizar docs**
  - Testar no Chrome entrada/saída `(121,31)` ↔ `(121,32)`, aposta com o `Gambler` e diálogos dos 4 visitantes; consolidar em `release/022-lounge3-gambler`.
  - **Como verificar:** `npm run lint`, `npm test`, `npm run build` e `npm run e2e` passam 100%.

---

## Registro de alterações

_Nenhuma alteração registrada até o momento._
