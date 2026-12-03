# Spec 019 — Interior do Pokémon Center (1F + 2F): tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** uma branch `feat/<fase>` por fase. Consolidar em `release/019-pokemon-center`.
- **Commits:** `<tipo>(pokecenter): <descrição>`, marcando `[x]` no mesmo commit.
- **TDD:** `pokemonCenterScripts.ts` testado antes da implementação.

---

## Fase 1 — Extração (`1F` + `2F`), Sprites & `MUS_POKE_CENTER` / `MUS_HEAL` (`feat/pokecenter-extractor`)

- [x] **1.1 Adicionar `PokemonCenter_1F`, `PokemonCenter_2F`, sprites e áudios ao extrator**
  - **Alterar** `scripts/pokeemerald/extractInteriorMap.ts`: extrair `BattleFrontier_PokemonCenter_1F` (`14×9`) e `BattleFrontier_PokemonCenter_2F` (`14×10`) + sprites `nurse`, `school_kid_m`, `skitty`, `mystery_gift_man`.
  - **Alterar** `scripts/pokeemerald/extractAudio.ts`, `src/audio/types.ts` e `src/logic/npcScripts.ts`: adicionar `mus_poke_center`, jingle SFX `'heal'` (`mus_heal.mid`) e cry `'skitty-cry'`.
  - **Alterar** `scripts/import-battle-frontier.ts` e `src/logic/interiorMap.ts`: registrar ambos os mapas e warps `(59,51)` ↔ `(59,52)` e escada `1F(1,6) ↔ 2F(1,6)`.
  - **Como verificar:** `npm run map:import` gera os 2 JSONs + PNGs + áudios; `npx vitest run src/logic/interiorMap.test.ts` passa.

---

## Fase 2 — Scripts TDD (Enfermeira Joy, Skitty & Cable Club 2F) (`feat/pokecenter-scripts`)

- [x] **2.1 Testes TDD em `src/logic/pokemonCenterScripts.test.ts` (falhando)**
  - Testar `Nurse` (`YES` → animação + `sfx('heal')` + agradecimento; `NO` → despedida), `Skitty` (`sfx('skitty-cry')` + texto), `SchoolKid`, `Man`, `Picnicker` e os 4 NPCs do 2F (`UnionRoomAttendant`, `WirelessClubAttendant`, `DirectCornerAttendant`, `MysteryGiftMan`).

- [ ] **2.2 Implementar `src/logic/pokemonCenterScripts.ts` e conectar em `npcScripts.ts`**
  - **Como verificar:** `npx vitest run src/logic/pokemonCenterScripts.test.ts`, `npm run lint` e `npm run build` passam.

---

## Fase 3 — Cena 3D, Integridade, E2E & Documentação (`feat/pokecenter-3d-e2e`)

- [ ] **3.1 Criar `PokemonCenterProps3D.tsx`, expandir `frontierIntegrity.test.ts` e criar `e2e/pokemon-center.spec.ts`**
  - Modelar balcão vermelho/branco (`MB_COUNTER`), máquina de cura com Poké Balls emissivas, PC, estante de mapas e escada rolante 3D para o 2F.
  - Testar no Chrome: entrar por `(59,51)` (`mus_poke_center`), curar na Enfermeira Joy via `MB_COUNTER` (verificando `'heal'` em `sfxHistory`), interagir com Skitty (`'skitty-cry'`), subir ao 2F pela escada `(1,6)`, falar com uma atendente do Cable Club, voltar ao 1F e sair para `(59,52)` (`mus_b_frontier`).
  - Atualizar `AGENTS.md` / `CLAUDE.md` e consolidar em `release/019-pokemon-center`.
  - **Como verificar:** `npm run lint`, `npm test`, `npm run build` e `npm run e2e` passam 100%.

---

## Registro de alterações

_Nenhuma alteração registrada até o momento._
