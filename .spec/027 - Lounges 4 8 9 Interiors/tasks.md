# Spec 027 — Interiores dos Lounges 4, 8 e 9: tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** `feat/<fase>`, consolidando em `release/027-lounges-4-8-9`.
- **Commits:** `<tipo>(lounges): <descrição>`, marcando `[x]` no mesmo commit.

---

## Fase 1 — Extração dos 3 Lounges Finais & Cobertura 100% dos Warps (`feat/lounges-4-8-9`)

- [x] **1.1 Adicionar `Lounge4`, `Lounge8` e `Lounge9` ao extrator e registrar os 3 warps externos**
  - **Alterar** `scripts/pokeemerald/extractInteriorMap.ts`, `scripts/import-battle-frontier.ts` e `src/logic/interiorMap.ts`:
    - `Lounge4` (`(53,44)` ↔ `(53,45)`), `Lounge8` (`(70,51)` ↔ `(70,52)`), `Lounge9` (`(77,45)` ↔ `(77,46)`).
  - **Alterar** `src/logic/npcScripts.ts`: garantir resposta amigável na `GIRL_2` do `Lounge9` (que tem `script: 0x0` no `pokeemerald-expansion`) e resolução direta dos 6 NPCs de `Lounge4`/`Lounge8`.

- [ ] **1.2 Expandir `frontierIntegrity.test.ts` com asserção de 100% dos 25 warps da ilha + criar `e2e/lounges-4-8-9.spec.ts`**
  - **Alterar** `src/logic/frontierIntegrity.test.ts`: validar que **todos os 25 warps externos de `frontier.json`** possuem destino registrado em `INTERIOR_MAP_URLS` e arquivo JSON/PNG válido em disco!
  - **Criar** `e2e/lounges-4-8-9.spec.ts`: testar entrada/saída e interação nos 3 Lounges no Chrome.
  - **Atualizar** `AGENTS.md` / `CLAUDE.md` celebrando 100% dos interiores da Battle Frontier entregues e consolidar em `release/027-lounges-4-8-9`.
  - **Como verificar:** `npm run lint`, `npm test`, `npm run build` e `npm run e2e` passam 100%.

---

## Registro de alterações

_Nenhuma alteração registrada até o momento._
