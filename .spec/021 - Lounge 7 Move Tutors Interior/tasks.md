# Spec 021 — Interior do Lounge 7 (Move Tutors BP): tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** `feat/<fase>`, consolidando em `release/021-lounge7-move-tutors`.
- **Commits:** `<tipo>(lounge7): <descrição>`, marcando `[x]` no mesmo commit.
- **TDD:** `lounge7Scripts.test.ts` antes da implementação.

---

## Fase 1 — Extração, Scripts TDD & Mobiliário Reutilizável de Lounges (`feat/lounge7`)

- [x] **1.1 Adicionar `BattleFrontier_Lounge7` ao extrator e registrar warp `(5, 20)` ↔ `(5, 21)`**
  - **Alterar** `scripts/pokeemerald/extractInteriorMap.ts`, `scripts/import-battle-frontier.ts` e `src/logic/interiorMap.ts`.

- [ ] **1.2 Testes TDD e implementação de `src/logic/lounge7Scripts.ts`**
  - Testar os 10 golpes + custos BP do `LeftMoveTutor`, os 10 golpes + custos BP do `RightMoveTutor`, flags de primeira visita (`Intro` vs `WelcomeBack`) e os visitantes (`Sailor`, `Gentleman`).

- [ ] **1.3 Criar `LoungeProps3D.tsx`, expandir `frontierIntegrity.test.ts` e criar `e2e/lounge7.spec.ts`**
  - Criar `src/world/interiors/LoungeProps3D.tsx` (mobiliário 3D acolhedor genérico para os Lounges: mesas, estantes, vasos e quadros); testar no Chrome entrada/saída `(5,20)` ↔ `(5,21)`, ambos os catálogos de Move Tutors e visitantes.
  - Atualizar `AGENTS.md` / `CLAUDE.md` e consolidar em `release/021-lounge7-move-tutors`.
  - **Como verificar:** `npm run lint`, `npm test`, `npm run build` e `npm run e2e` passam 100%.

---

## Registro de alterações

_Nenhuma alteração registrada até o momento._
