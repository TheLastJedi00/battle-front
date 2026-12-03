# Spec 007 — Interior da Battle Tower & Fundação Reutilizável de Interiores 3D / Warps

## Contexto e relação com as Specs 001–006

- Nas **Specs 001–006** construímos a ilha externa completa da Battle Frontier (`128×72` tiles do `pokeemerald-expansion`) com relevo 3D, todas as 24 construções volumétricas, 773 props 3D, 50 NPCs vivos, 13 placas, 9 scripts especiais e motor de áudio original GBA M4A (8 trilhas da Frontier, 7 SFX e cries PCM reais).
- A partir desta **Spec 007**, iniciamos a série de specs dedicadas aos **interiores originais de cada construção** da Battle Frontier — ordenadas **da mais complexa para a mais simples**, sem focar em lógica de batalhas, extraindo e reproduzindo fielmente toda a lógica de exploração, diálogos, menus, quadros, cutscenes e ambientação 3D do `pokeemerald-expansion`.

### Roadmap geral de interiores (do mais complexo ao mais simples)

1. **Spec 007 — Battle Tower** *(7 salas, 33 NPCs, 4.571 linhas de script — inaugura a fundação reutilizável de warps e interiores 3D)*
2. **Spec 008 — Battle Dome** *(4 salas, estádio com arquibancada, corredor `48×7`, Tournament Tree)*
3. **Spec 009 — Battle Pyramid** *(3 salas, labirinto com escuridão/raio de visão e cume `BattlePyramidTop`)*
4. **Spec 010 — Battle Pike** *(6 salas, 23 `coord_events`, sala das 3 Cortinas com dicas)*
5. **Spec 011 — Battle Factory** *(3 salas, terminal de Rental/Swap e dicas do pesquisador)*
6. **Spec 012 — Battle Palace** *(3 salas, templo oriental, corredor com 7 NPCs e guia de Naturezas)*
7. **Spec 013 — Battle Arena** *(3 salas, dojo japonês e regras Mind / Skill / Body)*
8. **Spec 014 — Exchange Service Corner** *(1 sala, 3 balcões de prêmios BP)*
9. **Spec 015 — Reception Gate** *(1 sala, recepção do Frontier Pass)*
10. **Spec 016 — Ranking Hall** *(1 sala `53×15`, 12 quadros de recordes)*
11. **Spec 017 — Scott's House** *(1 sala, diálogos e marcos de símbolos)*
12. **Spec 018 — Artisan Cave (1F + B1F)** *(2 salas grandes ligando West e East)*
13. **Spec 019 — Pokémon Center (1F + 2F)** *(2 salas, Enfermeira Joy + `MUS_HEAL` + Cable Club)*
14. **Spec 020 — Poké Mart** *(1 sala, catálogo oficial de itens da Frontier)*
15. **Specs 021–027 — Lounges 1–9** *(1 spec rápida para cada Lounge com mecânica própria: `7`, `3`, `2`, `1`, `5`, `6`; e 1 spec agrupando os 3 simples `4, 8, 9`)*

---

## Escopo desta Spec 007

Esta spec entrega duas entregas acopladas com alta reutilização:

1. **Fundação reutilizável de Warps, Transições e Interiores HD-2D (usada por todas as specs 007–027):**
   - Extrator genérico de mapas internos do `pokeemerald-expansion` (`scripts/pokeemerald/extractInteriorMap.ts`) no `npm run map:import`;
   - Sistema de troca de mapa e transição com fade suave + SFX originais (`se_door`, `se_exit`, `se_sliding_door`, `se_elevator`, `se_ding_dong`) + crossfade de música;
   - Interação através de balcão (`MB_COUNTER`, exatamente como no GBA `GetInteractedObjectEvent`);
   - Renderização 3D HD-2D dedicada para interiores (cenário em fundo escuro elegante, iluminação interna aconchegante, paredes norte/laterais com volume 3D sutil, balcões/colunas 3D e câmera calibrada para salas fechadas);
   - Suporte a sequências guiadas / cutscenes de interior no executor de scripts (`moveNpc`, `movePlayer`, `warp`, `openDoor`, `elevatorMotion`, `setNpcVisible`).

2. **Interior completo da Battle Tower (todas as 7 salas do Pokémon Emerald):**
   - **`BattleFrontier_BattleTowerLobby` (`25×10`):** entrada/saída pelo portal externo em East, 4 balcões de recepção (Singles, Doubles, Multis, Link Multis), 4 quadros de recordes (`ShowSinglesResults`, `ShowDoublesResults`, `ShowMultisResults`, `ShowLinkMultisResults`), 1 quadro interativo de regras (`RulesBoard`), e todos os 5 visitantes/personagens do salão (`FeelingsMan`, `Woman`, `Boy`, `Reporter`, `Apprentice`);
   - **`BattleFrontier_BattleTowerElevator` (`5×7`):** cutscene fiel de entrada no elevador, vibração/deslocamento com `se_elevator` + `se_ding_dong`, indicador de andar e roteamento para o corredor ou salão de parceiros conforme o modo escolhido;
   - **`BattleFrontier_BattleTowerCorridor` (`17×5`):** escolta da atendente ao longo do corredor de tapete vermelho até a porta da sala de batalha;
   - **`BattleFrontier_BattleTowerBattleRoom` (`10×9`):** sala Single/Double com 2 atendentes, oponente entrando pelo norte com fala de introdução original (sem iniciar tela de batalha — exibe opções fiéis para admirar a sala / retornar ao Lobby pelo tapete sul ou pelas atendentes);
   - **`BattleFrontier_BattleTowerMultiPartnerRoom` (`21×15`):** o icônico **Multi Battle Salon** explorável livremente, com **6 a 8 treinadores parceiros** (sprites, classes, frases originais e pares de Pokémon extraídos de `BattleFrontier_BattleTowerMultiPartnerRoom/scripts.inc`), escolha de parceiro (`Yes`/`No`), ou opção na atendente para encerrar e voltar ao Lobby;
   - **`BattleFrontier_BattleTowerMultiCorridor` (`17×5`):** cutscene simétrica icônica com as **duas portas de elevador** abrindo simultaneamente (`(1,1)` e `(14,1)`), jogador + parceiro escolhido caminhando ao encontro da porta central `(7,1)` escoltados por 2 atendentes;
   - **`BattleFrontier_BattleTowerMultiBattleRoom` (`10×9`):** sala 2v2 com jogador + parceiro escolhido lado a lado, 2 oponentes ao norte e 2 atendentes, com diálogos originais e retorno limpo ao Lobby.

## Decisões arquitetônicas

| # | Decisão | Motivo |
|---|---|---|
| 1 | **Extrator genérico reutilizável de interiores (`scripts/pokeemerald/extractInteriorMap.ts`):** recebe um `mapFolder` (ex.: `BattleFrontier_BattleTowerLobby`), lê `map.json`, `layouts.json`, `primary`/`secondary` tilesets (ex.: `building` + `battle_frontier`), `map.bin`, `warps`, `object_events`, `bg_events`, `coord_events` e `scripts.inc`, gera `public/maps/interiors/<map-id>.json` + atlas PNG padded próprio (`ground-atlas.png` + `overhead-atlas.png`) e extrai automaticamente quaisquer novos sprites de NPC (como `OBJ_EVENT_GFX_TEALA`, `OBJ_EVENT_GFX_REPORTER_F` e treinadores parceiros do Salon) no mesmo pipeline `public/sprites/pokeemerald/`. | Garante que todas as próximas specs (008–027) precisem apenas registrar seus `mapFolder`s e seus scripts específicos, sem reescrever pipeline de tileset/atlas. |
| 2 | **Gerenciador multi-mapa com cache e fade (`src/state/worldStore.ts` + `src/ui/TransitionOverlay.tsx`):** estende/substitui o carregamento de mapa único por um `worldStore` que conhece o `mapId` ativo (`MAP_BATTLE_FRONTIER_OUTSIDE` ou qualquer `MAP_BATTLE_FRONTIER_*`), faz cache dos `MapData` já carregados, executa transição atômica (`lock input → SFX porta/saída → fade-out 220ms → troca de mapa + spawn no warp/coord + troca de música → fade-in 220ms → libera input ou dispara script onEnter`). | Torna a navegação entre exterior e interiores (e entre as 7 salas da Battle Tower) instantânea, fluida e sem piscadas de WebGL. |
| 3 | **Regra oficial GBA `MB_COUNTER` em `findInteractionTarget` (`src/logic/npcScripts.ts`):** quando o tile à frente do jogador tem `behaviors[idx] === MB_COUNTER` (e não possui NPC/placa nele), a detecção avança 1 tile extra (`pos + 2 * dir`) para encontrar o NPC/atendente atrás do balcão — e exibe o indicador flutuante `InteractionPrompt` corretamente sobre a atendente! | Essencial na Battle Tower (4 balcões) e reutilizado automaticamente por todas as outras 14 instalações/lojas das Specs 008–027. |
| 4 | **Extensão do motor de scripts para cutscenes de interior (`src/logic/npcScripts.ts` + `src/state/interactionStore.ts`):** adicionar novos `ScriptStep` declarativos (`moveNpc`, `movePlayer`, `setNpcVisible`, `setPlayerVisible`, `cameraShake`, `warp`, `showBanner`) e suporte a scripts `onEnter` (equivalente a `MAP_SCRIPT_ON_FRAME_TABLE` do GBA) para executar fielmente o Elevador, os Corredores (Single e Multi) e a entrada/saída do Multi Partner Room. | Reproduz as sequências cinematográficas originais da Battle Tower mantendo 100% da lógica testável em TypeScript puro. |
| 5 | **Arquitetura visual 3D HD-2D de interiores (`src/world/interiors/`):** interiores usam `kind: 'interior'` no `MapData` com: fundo escuro elegante (`#0d1420`) em vez de céu aberto, iluminação interna limpa (luz ambiente cálida + spot/direcional suave projetando sombras dos personagens e mobília), desativação automática da névoa externa e das partículas de poeira costeira, **paredes 3D perimetrais** geradas a partir dos tiles de parede/borda norte e **geometrias volumétricas 3D dedicadas** para elementos-chave da Battle Tower (os 4 balcões de mármore com faixa azul/dourada, molduras dos elevadores/portas, colunas do lobby, tapetes e moldura da arena nas Battle Rooms). | Mantém a mesma identidade visual HD-2D das Specs 003–004 dentro dos prédios, sem parecer apenas um plano 2D flutuando no espaço. |
| 6 | **Resolução fiel de `OBJ_EVENT_GFX_VAR_*` (Apprentice, Parceiros do Salon e Oponentes):** no GBA esses slots são preenchidos em runtime por variáveis (`VAR_OBJ_GFX_ID_0..7`, `VAR_OBJ_GFX_ID_E/F`); nesta spec definimos um catálogo fiel de treinadores da Battle Tower extraído do `pokeemerald-expansion` (com sprites reais como `YOUNGSTER`, `LASS`, `PSYCHIC_M`, `COOLTRAINER_M`, `COOLTRAINER_F`, `HEX_MANIAC`, `BLACK_BELT`, `BEAUTY`, `GENTLEMAN`, `HIKER` + seus diálogos originais de `BattleFrontier_BattleTowerMultiPartnerRoom/scripts.inc`), permitindo inclusive escolher qualquer um dos 8 parceiros no Salon e vê-lo caminhando ao seu lado no `MultiCorridor` e na `MultiBattleRoom`! | Entrega a experiência autêntica do Multi Battle Salon e do Apprentice sem depender de save game externo. |
| 7 | **Foco 100% em exploração/lógica de interior (sem batalhas):** ao chegar na `BattleTowerBattleRoom` ou `MultiBattleRoom`, a cena executa a entrada do(s) oponente(s) e exibe o diálogo introdutório original + um resumo fiel da modalidade escolhida (`Singles`/`Doubles`/`Multis`/`Link Multis`, `Lv. 50`/`Open Level`, parceiro escolhido) com opção de continuar explorando a sala ou retornar imediatamente ao Lobby (sem disparar combate). | Segue rigorosamente o direcionamento do usuário: 100% fiel à arquitetura, textos, fluxos e interiores originais, deixando o combate para uma spec futura dedicada. |
| 8 | **SFX originais de interiores adicionados ao `extractAudio.ts`:** incluir `se_door.mid`, `se_exit.mid`, `se_sliding_door.mid`, `se_elevator.mid` e `se_ding_dong.mid` no `audio-manifest.json` (gitignored, gerados no `npm run map:import`) para que abrir portas, sair para a ilha e andar no elevador tenham o áudio original do Pokémon Emerald. | Aproveita o motor M4A da Spec 006 e já deixa os SFX de porta/saída prontos para todas as Specs 008–027. |

## Objetivo

Permitir entrar na **Battle Tower** diretamente pela porta no mapa da Battle Frontier e vivenciar **todas as 7 salas originais** em HD-2D com fidelidade ao Pokémon Emerald:

- Entrar pela porta externa da Battle Tower (`East`) com som de porta e transição suave para o **Lobby (`25×10`)** ao som de `MUS_B_TOWER`, e sair pelo tapete sul voltando exatamente à porta externa com `MUS_B_FRONTIER`;
- Conversar através dos **4 balcões (`MB_COUNTER`)** com as atendentes (Singles, Doubles, Multis, Link Multis), ler os **4 quadros de recordes**, navegar pelo **Quadro de Regras** multi-tópico e falar com os **5 visitantes/Apprentice** do Lobby;
- Percorrer todos os fluxos internos autênticos:
  - **Singles / Doubles:** Lobby → **Elevator** (cutscene com SFX e indicador de andar) → **Corridor** (escolta) → **BattleRoom** (entrada do oponente, fala e retorno ao Lobby);
  - **Multis:** Lobby → **Elevator** → **MultiPartnerRoom** (exploração livre do salão com 8 treinadores parceiros e diálogos reais) → escolha de parceiro → **Elevator** → **MultiCorridor** (cutscene simétrica de duas portas) → **MultiBattleRoom** (jogador + parceiro escolhido + 2 oponentes + 2 atendentes) → retorno ao Lobby;
- Deixar a **fundação de warps, `MB_COUNTER`, extrator de interiores e renderer de interiores 3D** 100% pronta e desacoplada para as Specs 008–027;
- Manter **~60+ fps**, **zero erros de console**, cobertura TDD e testes E2E completos no Chrome.

## Catálogo das 7 salas da Battle Tower (`pokeemerald-expansion`)

| # | Mapa original | Dimensão | NPCs | BGs | Função & Fluxo fiel (sem batalha) |
|---|---|---|---:|---:|---|
| 1 | `BattleFrontier_BattleTowerLobby` | `25×10` | 9 | 5 | Hub da Torre: 4 balcões (`Singles`, `Doubles`, `Multis`, `Link Multis`), 4 painéis de recordes, 1 `RulesBoard` multi-escolha, `FeelingsMan`, `Woman`, `Boy`, `Reporter` e `Apprentice`. |
| 2 | `BattleFrontier_BattleTowerElevator` | `5×7` | 1 | 0 | Cutscene automática: atendente e jogador entram, elevador sobe com vibração + `se_elevator` + `se_ding_dong`, ambos saem e redirecionam conforme o modo (`Corridor`, `MultiPartnerRoom` ou `MultiCorridor`). |
| 3 | `BattleFrontier_BattleTowerCorridor` | `17×5` | 1 | 0 | Corredor vermelho: atendente escolta o jogador até a porta aberta (`12,1` ou `15,1`) e entra na `BattleRoom`. |
| 4 | `BattleFrontier_BattleTowerBattleRoom` | `10×9` | 3 | 0 | Sala de batalha Single/Double com 2 atendentes e oponente ao norte; exibe diálogo introdutório e permite explorar/retornar ao Lobby. |
| 5 | `BattleFrontier_BattleTowerMultiPartnerRoom` | `21×15` | 9 | 0 | Salão Multi explorável com atendente + **8 treinadores parceiros** (cada um com sprite, classe, personalidade e dupla de Pokémon reais); escolher um parceiro dispara a saída para o elevador. |
| 6 | `BattleFrontier_BattleTowerMultiCorridor` | `17×5` | 4 | 0 | Cutscene simétrica com 2 portas de elevador (`1,1` e `14,1`): jogador e parceiro escolhido emergem simultaneamente escoltados por 2 atendentes e entram pela porta central (`7,1`). |
| 7 | `BattleFrontier_BattleTowerMultiBattleRoom` | `10×9` | 6 | 0 | Sala de batalha Multi 2v2 com jogador + parceiro escolhido, 2 oponentes e 2 atendentes; exibe intros originais e retorna ao Lobby. |

## Escopo

### Incluído na Spec 007

- [ ] Extrator genérico de mapas internos (`scripts/pokeemerald/extractInteriorMap.ts`) importando todas as **7 salas da Battle Tower**, seus atlas PNG, sprites novos (`teala`, `reporter_f`, parceiros treinadores) e diálogos originais em inglês no `npm run map:import`.
- [ ] SFX originais de interiores (`se_door`, `se_exit`, `se_sliding_door`, `se_elevator`, `se_ding_dong`) no `extractAudio.ts` e `GbaSfxId`.
- [ ] Sistema reutilizável de warps, cache multi-mapa, fade de transição (`worldStore.ts`, `TransitionOverlay.tsx`) e troca automática de música (`MUS_B_FRONTIER` ↔ `MUS_B_TOWER`).
- [ ] Regra GBA `MB_COUNTER` para interagir com recepcionistas atrás de balcões e extensão do motor de scripts para cutscenes guiadas (`moveNpc`, `movePlayer`, `warp`, `cameraShake`, `setNpcVisible`, `setPlayerVisible`, `onEnter`).
- [ ] Renderizador 3D HD-2D de interiores (`src/world/interiors/`) com iluminação interna, paredes perimetrais 3D e mobiliário 3D da Battle Tower (balcões, colunas, molduras de elevador/portas e arena).
- [ ] Todos os scripts, menus, quadros de regras/recordes, 8 treinadores parceiros do Multi Salon e cutscenes das **7 salas da Battle Tower**.
- [ ] Painel de recordes estilo Emerald (`src/ui/ResultsBoard.tsx`) para os 4 quadros de resultados do Lobby + testes TDD, integridade e E2E completos no Chrome.

### Fora da Spec 007

- Execução de combates/batalhas Pokémon na `BattleRoom` ou `MultiBattleRoom` (foco 100% em exploração, cutscenes, menus e fidelidade do interior).
- Persistência em backend / multiplayer real no Link Multi (o balcão Link Multi explica as regras originais e permite visitar o Multi Corridor em modo tour).
- Interiores dos outros 23 prédios (cobertos nas Specs 008–027 reutilizando a fundação criada aqui).

## Impacto na arquitetura

```text
scripts/pokeemerald/
  extractInteriorMap.ts          # extrator genérico de qualquer interior (map.json + layout + atlas + scripts + sprites)
  extractInteriorMap.test.ts     # testes TDD do extrator de interiores
  extractAudio.ts                # adiciona se_door, se_exit, se_sliding_door, se_elevator, se_ding_dong
scripts/
  import-battle-frontier.ts      # importa os 7 mapas da Battle Tower para public/maps/interiors/
src/logic/
  types.ts                       # MapKind ('exterior'|'interior'), WarpDestination, InteriorMeta, behaviorConstants.MB_COUNTER
  interiorMap.ts                 # parser puro de InteriorMapJson -> MapData
  interiorMap.test.ts            # testes TDD de interiorMap e detecção de warps
  npcScripts.ts                  # suporte a MB_COUNTER, ScriptSteps de cutscene (moveNpc/movePlayer/warp/cameraShake)
  battleTowerScripts.ts          # todos os scripts/menus/regras/parceiros/cutscenes das 7 salas da Battle Tower
  battleTowerScripts.test.ts     # testes TDD cobrindo Lobby, RulesBoard, Elevator, Corridors, MultiPartnerRoom e BattleRooms
src/state/
  worldStore.ts                  # gerencia mapa ativo (exterior/interior), cache de MapData, fade de transição e estado de sessão da Tower
  interactionStore.ts            # executa os novos ScriptSteps de cutscene (moveNpc/movePlayer/warp/cameraShake/resultsBoard)
src/world/interiors/
  InteriorScene.tsx              # iluminação interna, fundo escuro, paredes 3D perimetrais e props 3D do interior ativo
  BattleTowerProps3D.tsx         # balcões 3D, colunas de mármore, molduras de portas/elevador e arena da Battle Tower
src/ui/
  TransitionOverlay.tsx          # overlay de fade suave para transições de warp/porta
  ResultsBoard.tsx               # cartão/quadro de recordes estilo Emerald para os 4 painéis da Battle Tower
src/player/
  Player.tsx                     # detecta pisada em warp (exterior <-> interior) e executa passos de cutscene (movePlayer)
src/scene/
  GameCanvas.tsx                 # alterna iluminação/névoa/poeira externa vs InteriorScene conforme map.kind
  CameraRig.tsx                  # suporta efeito leve de cameraShake (elevador) e enquadramento limpo em interiores
```

## Requisitos de fidelidade, UX e performance

| Aspecto | Abordagem técnica |
|---|---|
| Fidelidade dos 7 mapas | Todos os tiles, colisões, warps, NPCs, `bg_events` e textos em inglês são extraídos diretamente de `vendor/pokeemerald-expansion/data/maps/BattleFrontier_BattleTower*/`. |
| Balcões (`MB_COUNTER`) | Interagir de frente para o balcão alcança a recepcionista 1 tile atrás (com balão `!` flutuante sobre ela), sem precisar contornar o balcão. |
| Transições sem engasgos | Cache em memória de `MapData` + fade-out/fade-in sincronizado com `se_door`/`se_exit` e crossfade `MUS_B_FRONTIER` ↔ `MUS_B_TOWER`. |
| Estética HD-2D interna | Paredes perimetrais elevadas, balcões volumétricos e iluminação interna acolhedora sem névoa/poeira externa, preservando pixels nítidos (`NearestFilter`) e ~60+ fps. |
| Reutilização para Specs 008–027 | Todo o sistema de `worldStore`, `extractInteriorMap`, `TransitionOverlay`, `MB_COUNTER` e `InteriorScene` nasce genérico e desacoplado da Battle Tower. |

## Questões em aberto

Nenhuma — o roadmap ordenado do mais complexo ao mais simples e as decisões de escopo foram confirmados pelo usuário. Próximo passo: enviar **`Task`** para gerar o `tasks.md` detalhado da Spec 007.
