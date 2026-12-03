# Spec 010 — Interior da Battle Pike

## Contexto e relação com as Specs 001–009

- Esta **Spec 010** entrega o interior completo da **Battle Pike** — o icônico templo em forma de Seviper governado pela Pike Queen Lucy, com **6 salas originais** e **23 `coord_events`** (reutilizando o suporte a `coord_events` introduzido na Spec 009), focado na experiência clássica das **3 Cortinas (Esquerda / Centro / Direita)** com dicas enigmáticas da atendente e os diferentes tipos de eventos aleatórios/determinísticos em cada sala, sem iniciar combates.

## Catálogo das 6 salas da Battle Pike (`pokeemerald-expansion`)

Porta externa na ilha (`frontier.json`): **`(42, 27)` → `MAP_BATTLE_FRONTIER_BATTLE_PIKE_LOBBY #0`** (saída devolve o jogador a `(42, 28)` olhando `down`).

| # | Mapa original (`mapId`) | Dimensão | Tilesets | Música | NPCs | Signs | Coords | Função & Fluxo fiel (sem batalha) |
|---|---|---:|---|---|---:|---:|---:|---|
| 1 | `BattleFrontier_BattlePikeLobby` | `11×13` | `gTileset_Building` + `gTileset_BattlePike` | `MUS_B_PIKE` | 4 | 2 | 0 | Saguão roxo/esmeralda: `Attendant` (`(5,5)` `LINK_RECEPTIONIST`), `Hiker`, `Twin`, `Beauty`, `ShowResults` (`(8,3)`) e `RulesBoard` (`(1,3)`). |
| 2 | `BattleFrontier_BattlePikeCorridor` | `14×8` | `gTileset_Building` + `gTileset_BattlePike` | `MUS_B_PIKE` | 1 | 0 | 0 | Corredor inicial: atendente escolta o jogador até a primeira `ThreePathRoom`. |
| 3 | `BattleFrontier_BattlePikeThreePathRoom` | `13×11` | `gTileset_Building` + `gTileset_BattlePike` | `MUS_B_PIKE` | 2 | 0 | 9 | **Sala das 3 Cortinas**: atendente de entrada (`(4,10)`), **`HintGiver` (`(8,5)`)** que dá a dica fiel sobre uma das 3 cortinas (ex.: *"Is it a Trainer? I sense the presence of people…"*, *"I seem to have heard something… It may have been whispering."*, *"For some odd reason, I felt a wave of nostalgia…"*), e 9 `coord_events` (portas Esquerda/Centro/Direita + bloqueio `NoTurningBack`). |
| 4 | `BattleFrontier_BattlePikeRoomNormal` | `9×8` | `gTileset_Building` + `gTileset_BattlePike` | `MUS_B_PIKE` | 2 | 0 | 7 | Sala de evento da cortina escolhida: executa os tipos oficiais da Battle Pike (Cura completa da atendente, Status Mon — Kirlia/Dusclops com animação + SFX, NPC amigável com dica, ou encontro de treinador/Pike Queen Lucy sem combate) + `coord_event` de saída para a próxima `ThreePathRoom` ou `RoomFinal`. |
| 5 | `BattleFrontier_BattlePikeRoomWildMons` | `9×20` | `gTileset_Building` + `gTileset_BattlePike` | `MUS_B_PIKE` | 0 | 0 | 7 | Corredor longo de grama alta da Pike (sem encontros de batalha): `coord_events` de entrada, `NoTurningBack` e saída ao norte. |
| 6 | `BattleFrontier_BattlePikeRoomFinal` | `5×8` | `gTileset_Building` + `gTileset_BattlePike` | `MUS_B_PIKE` | 1 | 0 | 0 | Câmara final da rodada (14 salas / modo tour de 3 salas): atendente parabeniza o jogador pela travessia e o reconduz ao `BattlePikeLobby`. |

## Decisões arquitetônicas

| # | Decisão | Motivo |
|---|---|---|
| 1 | **Motor puro de sorteio/dicas da Battle Pike (`src/logic/battlePikeRooms.ts`):** reproduz a tabela oficial de eventos da Pike (`HEAL_FULL`, `HEAL_PARTIAL`, `STATUS_MON`, `HARD_TRAINER`, `NPC_TIP`, `WILD_MONS`, `PIKE_QUEEN_LUCY`) e gera a dica exata do `HintGiver` correspondente a uma das 3 cortinas (`left`, `center`, `right`). | Mantém a emoção genuína de dedução da Battle Pike 100% testável em Vitest. |
| 2 | **Reuso total do executor de `coord_events`:** todos os 23 `coord_events` das salas `ThreePathRoom`, `RoomNormal` e `RoomWildMons` funcionam nativamente ao pisar nos tiles originais do `map.json`, incluindo o aviso `NoTurningBack` quando o jogador tenta recuar para o sul. | Fidelidade absoluta ao comportamento do GBA sem gambiarras. |
| 3 | **Ambientação 3D temática Seviper (`BattlePikeProps3D.tsx`):** cortinas 3D em tecido roxo/carmim balançando suavemente com shader de vento sutil, colunas com anéis dourados/roxo-escuro e iluminação dramática nas 3 entradas da `ThreePathRoom`. | Destaca visualmente as 3 opções de caminho em HD-2D. |

## Escopo

### Incluído na Spec 010
- [ ] Extração das 6 salas da Battle Pike + sprites novos (`link_receptionist`, `lucy`, `kirlia`, `dusclops`) em `extractInteriorMap.ts`.
- [ ] Registro dos 6 `MAP_BATTLE_FRONTIER_BATTLE_PIKE_*` + porta externa `(42, 27)` ↔ `(42, 28)`.
- [ ] Motor puro `battlePikeRooms.ts` + scripts completos das 6 salas e dos 23 `coord_events` em `battlePikeScripts.ts`.
- [ ] Mobiliário e cortinas 3D em `BattlePikeProps3D.tsx`.
- [ ] Testes TDD, integridade e E2E no Chrome (`e2e/battle-pike.spec.ts`).

### Fora da Spec 010
- Combates selvagens na `RoomWildMons` ou batalhas contra treinadores / Pike Queen Lucy.

## Impacto na arquitetura

```text
scripts/pokeemerald/
  extractInteriorMap.ts          # adiciona BATTLE_PIKE_INTERIOR_SPECS (6 salas)
src/logic/
  battlePikeRooms.ts             # tabela de eventos das 3 cortinas + dicas oficiais do HintGiver
  battlePikeScripts.ts           # scripts das 6 salas e dos 23 coord_events
  battlePikeScripts.test.ts      # testes TDD
src/world/interiors/
  BattlePikeProps3D.tsx          # cortinas 3D, colunas Seviper e iluminação das 3 entradas
e2e/
  battle-pike.spec.ts            # suíte E2E no Chrome das 6 salas
```
