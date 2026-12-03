# Spec 009 — Interior da Battle Pyramid

## Contexto e relação com as Specs 001–008

- Dando sequência ao roadmap de interiores (do mais complexo ao mais simples), esta **Spec 009** é 100% dedicada à **Battle Pyramid** — a instalação mais atmosférica do Pokémon Emerald: um saguão em pedra ancestral, um **andar labiríntico mergulhado em escuridão com campo de visão circular (lanterna)**, coleta de itens no chão (`Pyramid Bag` simulada de exploração) e o icônico cume a céu aberto **`BattlePyramidTop` (`34×23`)** onde o **Pyramid King Brandon** aguarda o desafiante.
- Como definido pelo usuário, o foco é **100% na lógica original de exploração, atmosfera 3D, dicas, menus, cutscenes e diálogos** — sem lógica de combate Pokémon.

## Catálogo das 3 salas da Battle Pyramid (`pokeemerald-expansion`)

Porta externa na ilha (`frontier.json`): **`(114, 14)` → `MAP_BATTLE_FRONTIER_BATTLE_PYRAMID_LOBBY #0`** (saída devolve o jogador a `(114, 15)` olhando `down`).

| # | Mapa original (`mapId`) | Dimensão | Tilesets | Música | NPCs | Signs | Coords | Função & Fluxo fiel (sem batalha) |
|---|---|---:|---|---|---:|---:|---:|---|
| 1 | `BattleFrontier_BattlePyramidLobby` | `15×18` | `gTileset_Building` + `gTileset_BattlePyramid` | `MUS_B_PYRAMID` | 4 | 2 | 0 | Saguão monumental: atendente Hiker (`(7,12)`), **`HintGiver` Hex Maniac (`(14,13)`)** dando a dica real da rodada atual (status/itens do andar), `Woman`, `FatMan`, `ShowResults` (`(5,12)`) e `RulesBoard` (`(1,12)`). |
| 2 | `BattleFrontier_BattlePyramidFloor` | `8×8` *(ou layout expandido montado dos chunks reais da pirâmide)* | `gTileset_Building` + `gTileset_BattlePyramid` | `MUS_B_PYRAMID` | 16 *(slots de treinadores/itens)* | 0 | 0 | Andar escuro da Pirâmide: iluminação reduzida com **aura de lanterna dinâmica centrada no jogador** que cresce ao interagir com treinadores-guia/tochas; itens coletáveis no chão, dicas de direção da escada azul (`Warp Tile`) até o próximo andar ou ao topo! |
| 3 | `BattleFrontier_BattlePyramidTop` | `34×23` | `gTileset_Building` + `gTileset_BattlePyramid` | `MUS_B_PYRAMID_TOP` | 2 | 0 | 1 | Cume panorâmico da Pirâmide: atendente Hiker (`(17,11)`), **`coord_event` `BattleBrandon`** e o **Pyramid King Brandon** (`(17,7)`, sprite real `OBJ_EVENT_GFX_BRANDON`) com o discurso épico original, câmera panorâmica e retorno ao Lobby. |

## Decisões arquitetônicas

| # | Decisão | Motivo |
|---|---|---|
| 1 | **Nova música original `MUS_B_PYRAMID_TOP`:** adicionar `mus_b_pyramid_top` em `extractAudio.ts` (`mus_b_pyramid` já foi extraída na Spec 006). | Preserva o momento épico de chegada ao cume da Pirâmide com a trilha oficial. |
| 2 | **Efeito de Escuridão + Raio de Lanterna 3D (`PyramidDarknessEffect.tsx`):** dentro de `BattlePyramidFloor`, um shader/vignette radial suave acompanhando `playerVisual` (ou luz `SpotLight`/`PointLight` com `ambientLight` bem baixa + fog denso escuro) cria o efeito fiel de visão limitada do Emerald, expandindo o raio conforme o jogador encontra tochas/guias no andar. | Recria a assinatura mecânica da Battle Pyramid em HD-2D sem sacrificar legibilidade nem FPS. |
| 3 | **Gerador puro de andares exploráveis da Pirâmide (`src/logic/battlePyramidFloor.ts`):** no GBA, `BattlePyramidFloor` usa um mapa base `8×8` e `metatiles` de labirinto gerados proceduralmente em `battle_pyramid.c`; aqui geramos andares exploráveis determinísticos (`16×16` ou `24×24` usando os metatiles reais de `gTileset_BattlePyramid` — paredes de arenito, piso de pedra, pedras, itens e portal azul de saída) com 3 a 7 andares configuráveis até o `BattlePyramidTop`. | Torna o andar verdadeiramente explorável em 3D (com itens, guias dando dicas cardeais e portal azul) mantendo 100% dos assets reais do tileset. |
| 4 | **Atmosfera de cume a céu aberto em `BattlePyramidTop`:** diferentemente de salas fechadas, `BattlePyramidTop` usa céu crepuscular/dourado de altitude + nuvens/poeira dourada e sem teto fechado, destacando a escadaria até Brandon. | Fiel ao visual único do cume da Pirâmide no Pokémon Emerald. |

## Escopo

### Incluído na Spec 009
- [ ] Extração de `BattlePyramidLobby`, `BattlePyramidFloor` e `BattlePyramidTop` + sprites `brandon`, `item_ball` e música `mus_b_pyramid_top`.
- [ ] Integração da porta externa `(114, 14)` ↔ `(7, 17)` no `BattlePyramidLobby` e retorno para `(114, 15)`.
- [ ] Gerador determinístico puro de andares da Pirâmide (`battlePyramidFloor.ts`) com lanterna/raio de visão, guias de direção cardeal, itens coletáveis e escada azul até o topo.
- [ ] Cena 3D `BattlePyramidProps3D.tsx` (estátuas de pedra, pilares com hieróglifos, tochas com glow/bloom, efeito de escuridão radial e ambiente de altitude no `BattlePyramidTop`).
- [ ] Scripts completos do Lobby (atendente, `HintGiver`, `Woman`, `FatMan`, `RulesBoard`, `ShowResults`), `Floor` (guias, coleta de itens, opção de desistir/escalar) e `BattlePyramidTop` (atendente + cutscene do `coord_event` com Brandon).
- [ ] Testes TDD, integridade e E2E no Chrome (`e2e/battle-pyramid.spec.ts`).

### Fora da Spec 009
- Combates selvagens ou batalha real contra treinadores / Brandon.
- Inventário permanente da Pyramid Bag fora da sessão de exploração.

## Impacto na arquitetura

```text
scripts/pokeemerald/
  extractInteriorMap.ts          # adiciona BATTLE_PYRAMID_INTERIOR_SPECS (3 salas)
  extractAudio.ts                # adiciona mus_b_pyramid_top e sfx 'item-get' (se_itemfinder / mus_obtain_item)
src/logic/
  battlePyramidFloor.ts          # gerador determinístico de andar, dicas cardeais e raio da lanterna
  battlePyramidScripts.ts        # scripts do Lobby, Floor e Top (Brandon + coord_event)
  battlePyramidScripts.test.ts   # testes TDD
src/world/interiors/
  BattlePyramidProps3D.tsx       # pilares de arenito, tochas, iluminação radial escura e cume
e2e/
  battle-pyramid.spec.ts         # suíte E2E no Chrome das 3 salas
```
