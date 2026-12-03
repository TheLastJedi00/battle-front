# Spec 005 — NPCs Vivos e Interações da Battle Frontier (Fiel ao Pokémon Emerald)

## Contexto e relação com as Specs 001–004

- Na **Spec 001** construímos a base 3D/2.5D (câmera fixa 3/4 `FOV 30°`, pós-processamento, `Bloom`, DoF, névoa, partículas e motor `@pkmn/sim`).
- Na **Spec 002** importamos o mapa completo da Battle Frontier (`128×72` tiles de `pokeemerald-expansion`) com animações, elevação, ledges, Brendan/May, relevo 3D do solo e **50 NPCs/objetos estáticos** (24 na seção West + 26 na seção East) travados em `map.blocked[]` sem movimento nem diálogo.
- Na **Spec 003** reconstruímos todas as **24 construções** da ilha em 3D volumétrico fiel aos sprites do Pokémon Emerald.
- Na **Spec 004** tridimensionalizamos todo o cenário externo (árvores, palmeiras, arbustos, pedras, canteiros, bandeiras ao vento, arcos passáveis, placas informativas e bancos).

Nesta **Spec 005**, trazemos vida à ilha da Battle Frontier reproduzindo com fidelidade o comportamento original de `BattleFrontier_OutsideWest` e `BattleFrontier_OutsideEast` do `pokeemerald-expansion`:

- **Movimentação autônoma de NPCs no mapa** respeitando exatamente o `movement_type`, `movement_range_x` e `movement_range_y` originais de cada um dos 50 `object_events` (caminhada livre em área, patrulhas lineares, patrulha em circuito retangular, olhar ao redor e rotações no lugar);
- **Colisão dinâmica no grid** entre jogador, NPCs em movimento, terreno bloqueado, elevação e ledges;
- **Interação completa no overworld** com NPCs e com as **13 placas informativas (`bg_events`)** usando caixa de diálogo estilo Pokémon Emerald com os **textos originais em inglês** extraídos automaticamente do `pokeemerald-expansion`;
- **Coreografias e scripts especiais originais** (conversa sincronizada dos Maniacs, tremor da Girl, Pedra-Papel-Tesoura da Woman 2, Fisherman enjoado virando de costas, Camper e Man 4, Zigzagoon com cry, menu de destino da Ferry Attendant e o evento interativo do **Sudowoodo** com Wailmer Pail alterando o diálogo da Old Woman);
- **Indicador visual flutuante** sobre NPCs/placas interagíveis quando o jogador está voltado para eles + **efeitos sonoros sutis estilo GBA** via Web Audio API com controle de mudo.

## Decisões arquitetônicas

| # | Decisão | Motivo |
|---|---|---|
| 1 | **Extração 100% automatizada no `npm run map:import` (Q1):** o importador lê `movement_type`, `movement_range_x`, `movement_range_y`, `script` e `flag` de cada `object_event`, extrai os `bg_events` (placas) e parseia os arquivos `.inc` do `pokeemerald-expansion` (`BattleFrontier_OutsideWest/scripts.inc`, `BattleFrontier_OutsideEast/scripts.inc`, `BattleFrontier_BattleDomeLobby/scripts.inc` — onde reside `EventScript_Man3` — e textos comuns de Poké Mart / Pokémon Center), gravando tudo no `frontier.json`. | Mantém fidelidade absoluta ao Pokémon Emerald em inglês original, evita digitação manual propensa a erros e segue o mesmo padrão orientado a dados das Specs 002–004. |
| 2 | **Motor puro de movimentação de NPCs (`src/logic/npcMovement.ts`):** lógica determinística e testável via TDD sem dependência de Three.js/React, implementando todos os **17 `movement_type`** presentes na Battle Frontier (os 18 NPCs que andam/patrulham, os 12 que giram/olham ao redor e os 20 estáticos), com intervalos e velocidades inspirados no `event_object_movement.c` do GBA. | Permite cobertura unitária rigorosa (limites `rx`/`ry`, patrulhas, pausas, reversão em obstáculos) e desacopla completamente a simulação da camada de renderização. |
| 3 | **Ocupação dinâmica no grid (fim do bloqueio estático de NPCs em `map.blocked[]`):** `parseFrontierMap` deixa de escrever NPCs permanentemente em `map.blocked[]`; em vez disso, o sistema mantém um registro dinâmico dos tiles ocupados (tile atual + tile reservado de destino durante o passo) consultado tanto por `tryMove` do jogador quanto pelo motor dos NPCs. Objetos estáticos como `LOCALID_FRONTIER_SS_TIDAL` e NPCs visíveis continuam bloqueando passagem dinamicamente (e deixam de bloquear se removidos, como o Sudowoodo). | Indispensável para NPCs caminharem sem deixar "paredes fantasmas" na posição inicial e para impedir que jogador e NPCs ocupem o mesmo tile ou atravessem uns aos outros. |
| 4 | **Renderização fluida em `useFrame` sem re-render React por frame:** o estado de simulação contínua de cada NPC (posição atual, destino, progresso `t ∈ [0,1]`, direção, fase de passo, animação especial como `shudder`/`shake`) é atualizado em refs/store imperativo dentro de `src/world/Npcs.tsx`, atualizando diretamente posição 3D (com altura interpolada de `terrainHeights`), UV da spritesheet `3×4` e visibilidade. | Preserva ~60+ fps mesmo com 50 NPCs ativos simultaneamente no mapa. |
| 5 | **Executor declarativo de interações (`src/logic/npcScripts.ts` + `src/state/interactionStore.ts`):** máquina de estados orientada a ações (`facePlayer`, `face`, `faceOriginal`, `faceAway`, `message`, `choice`, `randomBranch`, `animate`, `sfx`, `delay`, `setFlag`, `hideNpc`) que executa tanto diálogos simples quanto os 9 scripts especiais originais, travando o movimento do jogador e do(s) NPC(s) envolvido(s) enquanto a interação está ativa. | Evita espalhar condicionais em componentes React e permite testar cada script especial por completo em testes unitários. |
| 6 | **Interações especiais de Sudowoodo e Ferry Attendant em escopo de overworld completo (Q2):** no **Sudowoodo** (`East 54,62`), interagir reproduz o chacoalhar original (`face_right → down → left → down` 2×) e oferece um prompt fiel para usar a **Wailmer Pail** (`Yes` / `No`): escolhendo `Yes`, executa animação/som de regar e chacoalhar, exibe a mensagem de ataque (`"The weird tree doesn't like the WAILMER PAIL! The weird tree attacked!"`), remove o Sudowoodo do mapa (ativando `FLAG_DEFEATED_SUDOWOODO` e liberando o tile) e altera permanentemente na sessão o diálogo da **Old Woman** ao lado (`OddTreeHereSeemsToWiggle` → `OnceAnOddTreePastHere`). Na **Ferry Attendant** (`West 19,68`), exibe o fluxo original do S.S. Ticket com menu de múltipla escolha (`SLATEPORT CITY`, `LILYCOVE CITY`, `CANCEL`) e confirmação, encerrando sem sair da ilha (portos de Hoenn estão fora do escopo). | Entrega a experiência interativa completa da Battle Frontier sem exigir uma tela de batalha selvagem nem novos mapas externos nesta spec. |
| 7 | **Leitura das 13 placas informativas (`bg_events`) (Q3):** o mesmo botão de interação (`Space` / `Enter` / `E` / `Z`) lê qualquer uma das 13 placas do mapa quando o jogador está adjacente e olhando para o tile da placa (`Battle Dome`, `Battle Factory`, `Battle Pike`, `Battle Tower`, `Battle Palace`, `Battle Arena`, `Battle Pyramid`, `Ranking Hall`, `Exchange Corner`, 2 tiles `Pokémon Center` e 2 tiles `Poké Mart`). | Integra perfeitamente as placas 3D criadas na Spec 004 com o comportamento original do jogo. |
| 8 | **Caixa de diálogo HD-2D estilo Pokémon Emerald (`src/ui/DialogueBox.tsx`):** overlay HTML/CSS nítido sobre o Canvas com moldura inspirada na Gen 3, paginação fiel dos comandos `\n`, `\l` e `\p` do decomp, efeito typewriter acelerável/avançável com a tecla de ação, substituição automática de `{PLAYER}` (`BRENDAN` ou `MAY` conforme `VITE_PLAYER_SPRITE`), seta pulsante de continuação e menu de escolha navegável por setas/WASD + confirmação/cancelamento (`Esc`/`Backspace`/`X`). | Garante legibilidade impecável em qualquer resolução sem interferir no pós-processamento (DoF/Bloom) do WebGL. |
| 9 | **Indicador visual flutuante de interação (Q3):** quando o jogador está parado e olhando diretamente para um NPC interagível ou placa `bg_event` (e fora de diálogo), um marcador flutuante discreto (balão/ícone `!` ou `...` em pixel-art sobre o alvo) aparece com leve animação vertical, sinalizando que é possível interagir. | Melhora a ergonomia moderna em 3D sem quebrar a estética retro-HD-2D. |
| 10 | **Áudio sutil estilo GBA via Web Audio API (Q3):** sintetizador leve e sem assets externos (`src/audio/gbaSfx.ts`) gerando o clássico bip curto ao abrir/avançar diálogo e navegar menus, som rítmico de chacoalhar do Sudowoodo e cry sintetizado do Zigzagoon, com inicialização segura após gesto do usuário e toggle de mudo (`soundEnabled` no Leva + botão discreto de áudio). | Dá feedback tátil autêntico de GBA mantendo o bundle leve e zero dependências de mídia externa. |

## Objetivo

Tornar a Battle Frontier um overworld vivo e interativo fiel ao Pokémon Emerald:

- Todos os **18 NPCs móveis** caminhando e patrulhando seus trechos exatos no mapa (`WANDER_*`, `WALK_*`, `WALK_SEQUENCE_*`) e os **12 NPCs que observam/giram** (`LOOK_AROUND`, `FACE_*_AND_*`, `ROTATE_*`) animando de forma orgânica;
- **Colisão dinâmica 100% consistente** entre jogador e NPCs (sem atravessar NPCs em movimento e sem tiles fantasma bloqueados);
- **Interação completa** com todos os **49 NPCs interagíveis** (50 menos o S.S. Tidal decorativo) e **13 placas informativas**, incluindo todas as **9 coreografias/scripts especiais** originais;
- **Interface de diálogo e menu estilo Emerald**, indicador visual discreto sobre o alvo interagível e efeitos sonoros GBA opcionais;
- Manter **~60+ fps** no `r3f-perf`, **zero erros de console** e cobertura de testes unitários + E2E no Chrome.

## Catálogo fiel da Battle Frontier (`pokeemerald-expansion`)

### 1. Distribuição de comportamentos de movimento (50 `object_events`)

| Categoria | `movement_type` original | Qtd | Comportamento fiel |
|---|---|---:|---|
| **Caminhada livre** | `MOVEMENT_TYPE_WANDER_AROUND` | 10 | Caminha aleatoriamente nas 4 direções dentro de `[originX ± rx, originY ± ry]`, pausando entre passos. |
| **Caminhada em eixo** | `MOVEMENT_TYPE_WANDER_UP_AND_DOWN` | 3 | Caminha aleatoriamente no eixo vertical dentro de `±ry`, com pausas. |
| **Caminhada em eixo** | `MOVEMENT_TYPE_WANDER_LEFT_AND_RIGHT` | 1 | Expert M (`West 26,20`, `rx=8`) perambulando na frente do Battle Dome. |
| **Patrulha linear** | `MOVEMENT_TYPE_WALK_LEFT_AND_RIGHT` | 1 | Ninja Boy (`East 20,17`, `rx=3`) patrulhando continuamente esquerda ↔ direita. |
| **Patrulha linear** | `MOVEMENT_TYPE_WALK_RIGHT_AND_LEFT` | 1 | Running Triathlete M (`East 34,41`, `rx=3`) patrulhando em frente à Battle Arena (velocidade de corrida). |
| **Patrulha linear** | `MOVEMENT_TYPE_WALK_DOWN_AND_UP` | 1 | Cycling Triathlete F (`East 59,35`, `ry=6`, sprite `32×32`) pedalando continuamente norte ↔ sul na avenida leste (velocidade de bicicleta). |
| **Patrulha em circuito** | `MOVEMENT_TYPE_WALK_SEQUENCE_DOWN_RIGHT_UP_LEFT` | 1 | Psychic M (`East 62,18`, `rx=2, ry=6`) percorrendo o retângulo `down → right → up → left` ao lado da Battle Pyramid. |
| **Olhar ao redor** | `MOVEMENT_TYPE_LOOK_AROUND` | 6 | Fica no tile e olha aleatoriamente nas 4 direções (inclui Zigzagoon). |
| **Alternar 2 direções** | `MOVEMENT_TYPE_FACE_UP_AND_LEFT` / `FACE_DOWN_AND_LEFT` / `FACE_DOWN_AND_RIGHT` | 4 | Alterna periodicamente entre as 2 direções definidas. |
| **Rotação contínua** | `MOVEMENT_TYPE_ROTATE_CLOCKWISE` / `ROTATE_COUNTERCLOCKWISE` | 2 | Gira 90° a cada ~0.8s (`48` frames GBA) em sentido horário (Pokefan F) ou anti-horário (Old Man). |
| **Estático** | `MOVEMENT_TYPE_FACE_UP` / `DOWN` / `LEFT` / `RIGHT` | 20 | Mantém a direção fixa (inclui S.S. Tidal `0x0`, Sudowoodo e duplas conversando). |

### 2. Interações especiais originais (além dos diálogos padrão)

| # | Alvo(s) | Local | Comportamento fiel ao script original |
|---|---|---|---|
| 1 | **Maniac 1 & Maniac 2** | West `(13,44)` e `(14,44)` | Interagir com qualquer um inicia diálogo em dupla: Maniac 1 vira para a direita e fala; Maniac 2 vira para a esquerda e responde; pausa breve e ambos voltam a olhar para cima (Battle Factory). |
| 2 | **Girl (Pike)** | West `(38,27)` | Encara o jogador, fala sobre o medo da Seviper na Battle Pike e executa animação de tremor (`walk_in_place_faster` 2×) antes de liberar o diálogo. |
| 3 | **Woman 2 (Pedra-Papel-Tesoura)** | West `(45,18)` | Propõe *rock, paper, scissors* com sorteio `50/50`: vitória (`WonIllTakePikeChallenge`) ou derrota (`LostIllPutOffPikeChallenge`). |
| 4 | **Fisherman 2 (Enjoado)** | West `(42,48)` | Encara o jogador, reclama que enjoou no barco (`Urrrrp…`) e vira de costas (`FaceAwayPlayer`) antes de encerrar. |
| 5 | **Camper (Factory)** | West `(9,47)` | Encara o jogador, faz pausa curta, vira para cima olhando para a Battle Factory e comenta sobre os Pokémon alugados. |
| 6 | **Man 4 (Fãs do Dome Ace)** | West `(8,5)` | Encara o jogador, explica a história dos fãs discutindo e volta à direção original (`FaceOriginalDirection`) ao fechar o texto. |
| 7 | **Zigzagoon & Cook** | East `(40,56)` e `(41,56)` | Cook fala olhando para o Zigzagoon sem virar para o jogador; Zigzagoon encara o jogador, toca o cry sintetizado e exibe `"ZIGZAGOON looks vacant…"`. |
| 8 | **Ferry Attendant** | West `(19,68)` | Pede o S.S. Ticket, confirma e abre menu de escolha (`SLATEPORT CITY` / `LILYCOVE CITY` / `CANCEL`) com confirmação `Yes`/`No` e resposta fiel sem teleportar para fora da ilha. |
| 9 | **Sudowoodo & Old Woman** | East `(54,62)` e `(58,55)` | Falar com o Sudowoodo dispara o chacoalhar clássico (`right → down → left → down` 2×) + opção de usar a **Wailmer Pail** (`Yes`/`No`). Usar a Wailmer Pail executa a reação de regar/chacoalhar + `"The weird tree attacked!"`, remove o Sudowoodo do mapa (liberando a passagem) e atualiza a fala da Old Woman ao lado. |

> **Nota de fidelidade:** NPCs cujo script original usa `lock` + `MSGBOX_DEFAULT` **sem `faceplayer`** (casal da Battle Salon em East `54,31–32`, fãs discutindo em West `12,9–10`, pai da Twin em East `17,40` e Cook em East `41,56`) mantêm a direção original durante o diálogo, exatamente como no GBA.

### 3. Placas informativas (`bg_events` — 13 tiles)

- **West (5):** Battle Dome (`15,18`), Battle Pike (`45,30`), Battle Factory (`16,43`) e Poké Mart (`52,51` e `53,51`).
- **East (8):** Battle Tower (`13,17`), Battle Palace (`43,56`), Battle Arena (`36,34`), Battle Pyramid (`62,15`), Exchange Corner (`7,29`), Ranking Hall (`32,13`) e Pokémon Center (`4,51` e `5,51`).

## Escopo

### Incluído na Spec 005

- [ ] Extensão do `npm run map:import` (`scripts/import-battle-frontier.ts` + extrator de scripts/diálogos/placas) para importar `movementType`, `movementRangeX`, `movementRangeY`, `scriptId`, `flag`, diálogos originais em inglês e as 13 placas `bg_events` para `frontier.json`.
- [ ] Motor puro de movimentação de NPCs (`src/logic/npcMovement.ts`) com os 17 `movement_type` da Battle Frontier e ocupação dinâmica no grid compartilhada com o `Player`.
- [ ] Renderização animada de NPCs em 3D (`src/world/Npcs.tsx`) com interpolação fluida, relevo `terrainHeights`, velocidades diferenciadas (caminhada, corrida do Triathlete M, bicicleta do Triathlete F) e animações de script (`shudder`, `sudowoodo-shake`, `water`).
- [ ] Sistema de interação (`Space` / `Enter` / `E` / `Z`), detecção de alvo à frente (NPC ou placa), indicador visual flutuante discreto e executor de scripts (`src/logic/npcScripts.ts` + `src/state/interactionStore.ts`) cobrindo todos os 49 NPCs interagíveis, 9 scripts especiais e 13 placas.
- [ ] Caixa de diálogo e menu de escolhas HD-2D estilo Pokémon Emerald (`src/ui/DialogueBox.tsx`) com suporte a `\n`/`\l`/`\p`, typewriter, `{PLAYER}` e controle por teclado (setas/WASD + ação + cancelar).
- [ ] Efeitos sonoros GBA sutis via Web Audio (`src/audio/gbaSfx.ts`) com toggle de mudo (`soundEnabled` no Leva + botão discreto no HUD).
- [ ] Controles de debug no Leva (`npcMovement`, `soundEnabled`) + suíte de testes unitários TDD e E2E no Chrome.

### Fora da Spec 005

- Batalha selvagem jogável contra o Sudowoodo (integração com `src/battle/` ficará para a spec dedicada de Batalhas).
- Viagem de barco para Slateport City / Lilycove City ou interiores das instalações (warps continuam fora do escopo).
- Tradução PT-BR dos textos (mantemos os textos oficiais em inglês extraídos do `pokeemerald-expansion`).
- Sistema completo de inventário/Bag (a Wailmer Pail funciona como prompt contextual direto no Sudowoodo).

## Impacto na arquitetura

```text
scripts/pokeemerald/
  extractScripts.ts            # parseia scripts.inc (West, East, DomeLobby + comuns) e bg_events para o frontier.json
  extractScripts.test.ts       # testes TDD do parser de textos (\n, \l, \p, {PLAYER}) e extração de placas/NPCs
  extractSprites.ts            # ajustes se necessário para sprites especiais (Sudowoodo, CyclingTriathleteF, Zigzagoon)
scripts/
  import-battle-frontier.ts    # inclui movementType, rangeX/Y, scriptId, flag, signs e dialogues no frontier.json
src/logic/
  types.ts                     # NpcMovementType, NpcPlacement estendido, SignPlacement, DialogueScriptData
  pokeemerald/stitch.ts        # preserva movementRangeX/Y, scriptId, flag e costura bg_events (signs) West+East
  frontierMap.ts               # remove bloqueio estático de NPCs em map.blocked[]; carrega signs e dialogues
  grid.ts                      # tryMove aceita predicate opcional isDynamicBlocked para checar ocupação de NPCs
  npcMovement.ts               # motor puro dos 17 movement_types, reservas de tile, patrulhas e colisões dinâmicas
  npcMovement.test.ts          # testes TDD de wander, walk, walk_sequence, rotate, look_around, range e colisão
  npcScripts.ts                # resolução declarativa dos scripts padrão + 9 scripts especiais + placas
  npcScripts.test.ts           # testes TDD de todos os scripts especiais (Maniacs, Woman2, Sudowoodo, Ferry, etc.)
src/state/
  npcStore.ts                  # estado runtime mutável/reativo dos NPCs (posições, reservas, flags de sessão, visibilidade)
  interactionStore.ts          # estado da interação ativa (diálogo, página, typewriter, escolhas, lock de player/NPC)
src/audio/
  gbaSfx.ts                    # sintetizador Web Audio leve (bip de texto, seleção, Sudowoodo shake, Zigzagoon cry)
src/world/
  Npcs.tsx                     # loop em useFrame atualizando simulação, interpolação 3D, relevo e UV dos 50 NPCs
  InteractionPrompt.tsx        # indicador visual flutuante discreto sobre NPC/placa interagível à frente do jogador
src/player/
  controls.ts                  # adiciona ações interact (Space/Enter/E/Z) e cancel (Escape/Backspace/X)
  Player.tsx                   # bloqueia movimento durante diálogo, consulta ocupação de NPCs e dispara interações
src/ui/
  DialogueBox.tsx              # caixa de diálogo e menu de escolha estilo Pokémon Emerald + botão de mudo
src/debug/
  visualControls.ts            # adiciona toggles npcMovement e soundEnabled no Leva
```

## Requisitos de fidelidade, UX e performance

| Aspecto | Abordagem técnica |
|---|---|
| Fidelidade de movimento | Os 18 NPCs móveis respeitam exatamente os retângulos `[originX ± rx, originY ± ry]` e padrões do `pokeemerald-expansion`; `CyclingTriathleteF` move mais rápido (~140 ms/tile), `RunningTriathleteM` em passo ágil (~190 ms/tile) e demais NPCs em caminhada clássica (~260–320 ms/tile). |
| Zero deadlock / sobreposição | Antes de iniciar um passo, o NPC reserva `(destX, destY)` e só confirma se livre de terreno bloqueado, elevação incompatível, ledges, jogador (pos atual + destino) e outros NPCs (pos atual + destino reservado). Durante interação, o NPC alvo congela imediatamente após concluir eventual passo em andamento. |
| Paginação fiel de texto | Comandos `.string` do decomp são convertidos preservando quebras de linha (`\n`), rolagem contínua (`\l`) e quebras de página (`\p`), garantindo 2 linhas limpas por página na caixa de diálogo estilo GBA. |
| Responsividade e FPS | Toda a atualização de posição/UV dos 50 NPCs roda em `useFrame` sem `setState` por frame; apenas transições discretas de diálogo/UI atualizam o React. Meta mantida: ~60+ fps e zero erros de console. |
| Ergonomia de controles | Setas/WASD movem o jogador (e navegam menus durante escolhas); `Space` / `Enter` / `E` / `Z` interagem, aceleram o typewriter e avançam páginas; `Escape` / `Backspace` / `X` cancelam menus de escolha. |

## Questões em aberto

Nenhuma — todas as decisões (Q1–Q3) foram alinhadas com o usuário. Próximo passo: executar o comando **`Task`** para gerar o `tasks.md` detalhado por fases.
