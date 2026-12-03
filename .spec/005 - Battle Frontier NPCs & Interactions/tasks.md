# Spec 005 — NPCs Vivos e Interações da Battle Frontier: tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** cada fase tem sua branch `feat/<fase>`. Cada fase sai da anterior; a Fase 1 sai de `main`. Ao final de todas as fases, fazer merge das branches em `release/005-npcs-interactions`.
- **Commits:** um commit por task, no formato `<tipo>(<escopo>): <descrição>`, com tipo `feat`, `test`, `chore` ou `docs`. Exemplo: `feat(npcs): motor puro de movimentação dos 17 movement_types`.
- **Checkbox:** marcar `[x]` logo depois de concluir a task, no mesmo commit.
- **TDD:** todos os módulos de lógica pura e importação (`scripts/pokeemerald/extractScripts.ts`, `src/logic/npcMovement.ts`, `src/logic/grid.ts` com ocupação dinâmica e `src/logic/npcScripts.ts`) têm testes unitários escritos e commitados **antes** da implementação, em tasks separadas.
- **Alterações:** qualquer desvio desta lista vai para o [Registro de alterações](#registro-de-alterações), para a fase afetada e para o PR.
- **Coordenadas e escala:**
  - `West` ocupa `x ∈ [0, westWidth - 1]` e `East` ocupa `x ∈ [westWidth, width - 1]`; todas as coordenadas no `frontier.json` (NPCs e placas `signs`) já estão costuradas no espaço global `128×72`;
  - o centro do tile `(tx, ty)` está em `(tx + 0.5, effectiveHeight, ty + 0.5)`;
  - a interação ocorre no tile imediatamente à frente do jogador (`playerPos + DIRECTION_VECTORS[facing]`).

## Decisões tomadas nas tasks

| # | Decisão | Motivo |
|---|---|---|
| T1 | **Parser dedicado de `.inc` do GBA em `scripts/pokeemerald/extractScripts.ts`:** lê `BattleFrontier_OutsideWest/scripts.inc`, `BattleFrontier_OutsideEast/scripts.inc`, `BattleFrontier_BattleDomeLobby/scripts.inc` (onde está `BattleFrontier_OutsideWest_EventScript_Man3`) e extrai textos comuns (`Common_EventScript_ShowPokemonCenterSign`, `Common_EventScript_ShowPokemartSign`, `gText_Sudowoodo_Attacked`), convertendo `.string "..."` com `\n`, `\l`, `\p` e `$` em páginas estruturadas `string[][]` no `frontier.json`. | 100% automatizado no `npm run map:import`, mantendo textos oficiais em inglês sem duplicação manual. |
| T2 | **Fim do bloqueio estático de NPCs em `map.blocked[]`:** `parseFrontierMap` deixa de marcar tiles de NPCs em `map.blocked[]` (preservando apenas colisão estática do terreno/props/prédios) e delega o bloqueio de NPCs para `npcStore.isTileOccupied(x, y, ignoreNpcId?)`, passado como callback opcional para `tryMove`. | Evita "paredes invisíveis" deixadas por NPCs móveis e permite liberar instantaneamente o tile do Sudowoodo ao derrotá-lo/removê-lo. |
| T3 | **Reserva de tile durante passo (`from` + `to`):** enquanto um NPC está se deslocando de `(fx, fy)` para `(tx, ty)`, ambos os tiles ficam reservados no `npcStore` (e durante passo do jogador, `player.from` e `player.grid.pos` bloqueiam NPCs). | Garante zero sobreposição ou atravessamento entre jogador e NPCs mesmo em corredores estreitos. |
| T4 | **Velocidades fieis por arquétipo de NPC:** `cycling_triathlete_f` usa `145 ms/tile`, `running_triathlete_m` usa `190 ms/tile` e demais NPCs móveis usam `280 ms/tile`; delays de pausa entre ações usam tabelas equivalentes a `sMovementDelaysShort` / `sMovementDelaysMedium` do GBA (em ms, com RNG injetável para testes determinísticos). | Reproduz o ritmo visual do Emerald (ciclista rápida na avenida leste, corredor na frente da Battle Arena, visitantes passeando nas praças). |
| T5 | **Simulação 100% fora do ciclo de render do React:** `npcStore` expõe estado mutável em `runtime` (`Map<string, NpcRuntimeState>`) atualizado dentro do `useFrame` de `src/world/Npcs.tsx`, atualizando diretamente `group.position`, `texture.offset` e `visible`. Apenas mudanças discretas (ex.: remoção do Sudowoodo ou abertura de diálogo) notificam React. | Mantém ~60+ fps constantes com 50 NPCs ativos. |
| T6 | **Controles de interação:** `Space`, `Enter`, `KeyE` e `KeyZ` disparam `interact` (abrir diálogo, acelerar typewriter, avançar página, confirmar opção de menu); `Escape`, `Backspace` e `KeyX` disparam `cancel` (cancelar menu de escolha); setas e `WASD` navegam opções quando um menu está aberto. | Cobre hábitos tanto de emulador GBA (`Z`/`X`/`Enter`) quanto de jogos PC modernos (`E`/`Space`/`Esc`). |
| T7 | **Áudio Web Audio sintetizado sem mídia externa (`src/audio/gbaSfx.ts`):** usa `AudioContext` sob demanda (após gesto do usuário) com osciladores `square`/`triangle` curtos e volume moderado (`0.08–0.14`) para bip de texto, navegação de menu, chacoalhar do Sudowoodo, regador e cry do Zigzagoon, controlado por `soundEnabled` (default `true`). | Zero arquivos binários extras, zero erros de autoplay e fácil de silenciar via HUD ou Leva. |
| T8 | **Hooks de debug estendidos em `window.__game`:** adicionar `npcs()` (snapshot das posições/estados runtime dos NPCs) e `interaction()` (estado atual de diálogo/flags) em `src/debug/exposeGameState.ts` para testes E2E determinísticos no Chrome. | Permite validar movimentação real, colisão dinâmica e todos os scripts especiais no Playwright sem flakiness. |

---

## Fase 1 — Importação de Movimentos, Scripts, Diálogos e Placas (`feat/npc-data-import`)

- [x] **1.1 Testes unitários do extrator de scripts, textos GBA e placas (`extractScripts.test.ts`, falhando)**
  - **Criar** `scripts/pokeemerald/extractScripts.test.ts`. Testar que:
    - `parseGbaStringLiteral(lines)` converte strings `.string` do `pokeemerald-expansion`:
      - separa páginas em `\p`;
      - agrupa linhas de uma página respeitando `\n` e `\l` (quebra com rolagem em bloco de 2 linhas);
      - remove terminador `$` e preserva `{PLAYER}` para substituição em runtime;
      - decodifica `POKéMON`, reticências `…` e aspas tipográficas corretamente;
    - `parseScriptsInc(source)` extrai mapa `textLabel -> string[][]` (páginas de linhas) e mapa `scriptLabel -> { kind: 'npc' | 'sign' | 'default', textLabels: string[], facePlayer: boolean }`;
    - `extractBattleFrontierScripts(repoDir)` (usando fixtures ou leitura controlada) resolve todos os 49 scripts de NPC (incluindo `BattleFrontier_OutsideWest_EventScript_Man3` de `BattleFrontier_BattleDomeLobby/scripts.inc`), as 13 placas `bg_events` (incluindo `Common_EventScript_ShowPokemonCenterSign` e `Common_EventScript_ShowPokemartSign`) e `gText_Sudowoodo_Attacked`.

- [x] **1.2 Implementar `scripts/pokeemerald/extractScripts.ts`, estender tipos e costura**
  - **Criar** `scripts/pokeemerald/extractScripts.ts`:
    - implementar `parseGbaStringLiteral`, `parseScriptsInc` e `extractBattleFrontierScripts(repoDir)` lendo `BattleFrontier_OutsideWest/scripts.inc`, `BattleFrontier_OutsideEast/scripts.inc`, `BattleFrontier_BattleDomeLobby/scripts.inc`, `data/text/general.inc` / `data/scripts/common_events.inc` (ou fallback literal exato do decomp para textos comuns de Center/Mart/Sudowoodo caso residam em `strings.c`);
    - exportar `ExtractedDialogues = Record<string, string[][]>` (label de texto → array de páginas, cada página com array de linhas) e `ExtractedScriptMeta = Record<string, { facePlayer: boolean; textLabels: string[] }>`.
  - **Alterar** `src/logic/types.ts`:
    - adicionar `NpcMovementType` cobrindo os 17 valores reais do `pokeemerald-expansion` (com fallback string seguro);
    - estender `NpcPlacement` com `movementType?: NpcMovementType`, `movementRangeX?: number`, `movementRangeY?: number`, `scriptId?: string`, `flag?: string`;
    - adicionar `SignPlacement = { id: string; x: number; y: number; scriptId: string }`;
    - adicionar `DialogueDatabase = { texts: Record<string, string[][]>; scripts: Record<string, { facePlayer: boolean; textLabels: string[] }> }`;
    - adicionar `signs?: SignPlacement[]` e `dialogues?: DialogueDatabase` em `MapData`.
  - **Alterar** `src/logic/pokeemerald/stitch.ts`:
    - estender `RawNpcEvent` com `movementRangeX: number`, `movementRangeY: number`, `scriptId: string`, `flag?: string`;
    - adicionar `RawSignEvent = { id: string; x: number; y: number; scriptId: string }`;
    - adicionar `signs?: RawSignEvent[]` em `RawPokeMapInput` e `signs: RawSignEvent[]` em `StitchedPokeMap`, aplicando `westOrigin` / `eastOrigin` na costura.
  - **Alterar** `src/logic/pokeemerald/stitch.test.ts`:
    - atualizar fixtures de `RawPokeMapInput` se necessário e adicionar teste garantindo preservação de `movementRangeX/Y`, `scriptId` e deslocamento correto de `signs` na costura West+East.
  - **Como verificar:** `npx vitest run scripts/pokeemerald/extractScripts.test.ts src/logic/pokeemerald/stitch.test.ts` passam.

- [x] **1.3 Integrar no `import-battle-frontier.ts`, remover bloqueio estático de NPCs em `frontierMap.ts` e reimportar mapa**
  - **Alterar** `scripts/import-battle-frontier.ts`:
    - expandir `PokeMapJson` para ler `movement_range_x`, `movement_range_y`, `script`, `flag` de `object_events` e `bg_events` (`type === 'sign'`);
    - passar `signs` e os novos campos de `npcs` para `stitchHorizontalMaps`;
    - chamar `extractBattleFrontierScripts(repoDir)` e gravar `npcs` (com `movementType`, `movementRangeX`, `movementRangeY`, `scriptId`, `flag`), `signs` e `dialogues` no `frontier.json`, logando a contagem de sinais e diálogos no terminal.
  - **Alterar** `src/logic/frontierMap.ts`:
    - adicionar `signs?: SignPlacement[]` e `dialogues?: DialogueDatabase` em `FrontierMapJson`;
    - **remover** o loop que gravava NPCs diretamente em `blocked[npc.y * json.width + npc.x] = true` (a ocupação de NPCs passa a ser dinâmica no runtime);
    - clonar e retornar `signs` e `dialogues` no `MapData`.
  - **Alterar** `src/logic/frontierMap.test.ts`:
    - atualizar o teste de `parseFrontierMap` para validar que `map.blocked[]` **não** é mutado com posições de NPCs (preservando apenas colisão estática do terreno) e que `signs` e `dialogues` são parseados corretamente.
  - **Executar** `npm run map:import` para regenerar `public/maps/battle-frontier/frontier.json`.
  - **Como verificar:** `npx vitest run src/logic/frontierMap.test.ts` passa, `npm run map:import` conclui sem erros e o `frontier.json` gerado contém 50 NPCs com `movementType`/`movementRangeX`/`movementRangeY`/`scriptId`, 13 `signs` e `dialogues`.

---

## Fase 2 — Motor Puro de Movimentação de NPCs & Colisão Dinâmica (`feat/npc-movement-engine`)

- [x] **2.1 Testes unitários TDD de `npcMovement.ts` e colisão dinâmica em `grid.ts` (falhando)**
  - **Criar** `src/logic/npcMovement.test.ts`. Usando mapas sintéticos e `rng` determinístico injetado, testar:
    - inicialização de `NpcRuntimeState` a partir de `NpcPlacement` (posição de origem `originX/Y`, `facing`, velocidade diferenciada para `cycling_triathlete_f` e `running_triathlete_m`, `hidden: false`);
    - **`MOVEMENT_TYPE_WANDER_AROUND`**, **`WANDER_UP_AND_DOWN`** e **`WANDER_LEFT_AND_RIGHT`**: escolhe direções permitidas, nunca ultrapassa `[originX - rx, originX + rx]` × `[originY - ry, originY + ry]`, pausa entre passos e respeita obstáculos/terreno bloqueado/elevação/ledges;
    - **`MOVEMENT_TYPE_WALK_LEFT_AND_RIGHT`**, **`WALK_RIGHT_AND_LEFT`** e **`WALK_DOWN_AND_UP`**: patrulha contínua ida-e-volta invertendo direção ao atingir o limite `rx`/`ry` ou encontrar obstáculo/jogador;
    - **`MOVEMENT_TYPE_WALK_SEQUENCE_DOWN_RIGHT_UP_LEFT`**: percorre os 4 lados do retângulo `rx × ry` na ordem exata `down → right → up → left` e reinicia o ciclo;
    - **`MOVEMENT_TYPE_LOOK_AROUND`**: nunca muda `(x, y)` e alterna `facing` entre as 4 direções após pausas;
    - **`MOVEMENT_TYPE_FACE_UP_AND_LEFT`**, **`FACE_DOWN_AND_LEFT`**, **`FACE_DOWN_AND_RIGHT`**: alterna apenas entre as 2 direções correspondentes sem sair do tile;
    - **`MOVEMENT_TYPE_ROTATE_CLOCKWISE`** e **`ROTATE_COUNTERCLOCKWISE`**: rotaciona 90° em ordem exata (`down → left → up → right` / inverso) a cada intervalo fixo (`~800ms`);
    - **`MOVEMENT_TYPE_FACE_*` (estáticos)**: permanecem parados na direção configurada;
    - **Reserva de tile e bloqueio por jogador/outros NPCs**: enquanto `moving === true`, o NPC ocupa `from` e `to`; dois NPCs nunca entram no mesmo tile; NPC congelado (`locked === true`) não inicia novos passos; NPC oculto (`hidden === true`) não bloqueia tiles.
  - **Alterar** `src/logic/grid.test.ts`:
    - adicionar testes para `tryMove(map, state, dir, { isDynamicBlocked })` garantindo que:
      - o jogador gira (`facing = dir`) sem mover quando `isDynamicBlocked(next)` retorna `true`;
      - em salto de ledge (`jump`), o salto é impedido se o tile de aterrissagem (`landing`) estiver dinamicamente ocupado por um NPC.

- [x] **2.2 Implementar `src/logic/npcMovement.ts` e colisão dinâmica em `src/logic/grid.ts`**
  - **Alterar** `src/logic/grid.ts`:
    - adicionar parâmetro opcional `options?: { isDynamicBlocked?: (pos: TilePos) => boolean }` em `tryMove`;
    - checar `options?.isDynamicBlocked?.(landing)` antes de permitir pulo de ledge e `options?.isDynamicBlocked?.(next)` junto a `isBlocked(map, next)`.
  - **Criar** `src/logic/npcMovement.ts`:
    - exportar tipos `NpcAnimationOverride`, `NpcRuntimeState`, `NpcSimulationContext`;
    - implementar `createNpcRuntimeState(npc: NpcPlacement, rng?: () => number): NpcRuntimeState` com `stepDurationMs` calibrado (`145` bike, `190` runner, `280` padrão) e delay inicial dessincronizado para evitar todos os NPCs se moverem no mesmo milissegundo;
    - implementar `canNpcEnterTile(map, npc, nextPos, isOccupied)` respeitando `isInside`, `isBlocked`, ledges (NPCs não pulam ledges), elevação (`canTransitionElevation`), limites `[originX ± rx, originY ± ry]` e ocupação dinâmica (jogador + outros NPCs);
    - implementar `stepNpcSimulation(state, dtMs, map, ctx)` para todos os **17 `movement_type`**, avançando interpolação `moveProgress` e máquina de estados de espera/passo/rotação;
    - implementar helper `isTileOccupiedByNpcs(npcs, pos, ignoreId?)` considerando tanto `(x, y)` quanto `(fromX, fromY)` quando `moving === true` e ignorando `hidden === true`.
  - **Como verificar:** `npx vitest run src/logic/npcMovement.test.ts src/logic/grid.test.ts` passam 100%.

- [x] **2.3 Criar `src/state/npcStore.ts` e conectar colisão dinâmica em `playerStore.ts` e `Player.tsx`**
  - **Criar** `src/state/npcStore.ts`:
    - store Zustand contendo:
      - `runtime: Map<string, NpcRuntimeState>` (mutado in-place no `useFrame` para 60+ fps);
      - `flags: Record<string, boolean>` (ex.: `FLAG_DEFEATED_SUDOWOODO`);
      - `version: number` (incrementado apenas quando muda visibilidade/init);
      - métodos: `init(npcs: NpcPlacement[])`, `isTileOccupied(pos: TilePos, ignoreId?: string): boolean`, `getNpcAt(pos: TilePos): NpcRuntimeState | null`, `getNpcById(id: string): NpcRuntimeState | null`, `setNpcLocked(id: string, locked: boolean)`, `setNpcFacing(id: string, facing: Direction)`, `setNpcAnimation(id: string, anim: NpcAnimationOverride | null)`, `hideNpc(id: string)`, `setFlag(flag: string, value: boolean)`, `hasFlag(flag: string): boolean`, `getSnapshot()`.
  - **Alterar** `src/state/playerStore.ts`:
    - em `step(map, dir)`, passar `{ isDynamicBlocked: (pos) => useNpcStore.getState().isTileOccupied(pos) }` para `tryMove`;
    - adicionar helper `isTileOccupiedByPlayer(pos: TilePos)` (checando `grid.pos` e `from` quando `moving === true`) para o motor de NPCs nunca caminhar em cima do jogador.
  - **Alterar** `src/player/Player.tsx`:
    - garantir que `useNpcStore.getState().init(map.npcs ?? [])` seja chamado ao carregar/trocar de mapa (ou em `Npcs.tsx` sincronizado com `map`).
  - **Como verificar:** `npm test` e `npm run build` passam sem regressões.

---

## Fase 3 — Renderização Animada de NPCs 3D & Velocidades/Sprites Especiais (`feat/npc-3d-animation`)

- [x] **3.1 Verificar extração de sprites especiais (`Sudowoodo`, `CyclingTriathleteF`, `Zigzagoon`) e adicionar controles no Leva**
  - **Inspecionar e alterar (se necessário)** `scripts/pokeemerald/extractSprites.ts`:
    - verificar os PNGs gerados para `sudowoodo.png`, `cycling_triathlete_f.png`, `running_triathlete_m.png` e `zigzagoon_2.png`:
      - garantir que `sudowoodo` tenha frames válidos para o chacoalhar (`face_right`, `face_down`, `face_left` — no decomp `sPicTable_SudowoodoTree` tem 2 frames ou 3 frames, então mapear corretamente para que o shake seja visivelmente nítido na 3×4 ou com oscilação lateral 3D suave no sprite);
      - garantir que `cycling_triathlete_f` (`32×32`) tenha `widthTiles = 2`, `heightTiles = 2` e animação de pedalada nas 4 direções;
      - garantir que `zigzagoon_2` (`16×16`) tenha `widthTiles = 1`, `heightTiles = 1` e 4 direções válidas.
  - **Alterar** `src/scene/constants.ts` e `src/debug/visualControls.ts`:
    - adicionar `npcMovement: true` e `soundEnabled: true` (em uma pasta `NPCs & Áudio` ou dentro de `Relevo 3D` no Leva) e sincronizar `soundEnabled` com o módulo de áudio.
  - **Como verificar:** se `extractSprites.ts` foi ajustado, rodar `npm run map:import`; `npm run lint` e `npm run build` passam.

- [x] **3.2 Refatorar `src/world/Npcs.tsx` para simulação em `useFrame`, interpolação 3D e animações de script**
  - **Alterar** `src/world/Npcs.tsx`:
    - inicializar `useNpcStore.getState().init(map.npcs ?? [])` no `useEffect([map])`;
    - manter uma `Map<string, { group: THREE.Group; texture: THREE.Texture }>` (ou ref por `AnimatedNpc`) atualizada por **um único `useFrame`** orquestrador em `Npcs`:
      - quando `npcMovement` estiver ligado, avança `stepNpcSimulation` para cada NPC visível passando a posição atual/destino do jogador (`usePlayerStore.getState()`) como obstáculo dinâmico;
      - interpola `(x, z)` e `yHeight` (`getEffectiveTileHeight` entre `from` e `to` acompanhando `terrainRelief`/`buildingRelief`) suavemente durante o passo;
      - atualiza o UV da textura `3×4` com `frameFor(npc.facing, npc.moving || isWalkInPlace, clockTime * speedFactor)`;
      - suporta animações especiais disparadas por scripts:
        - `walk-in-place-fast` (tremor da **Girl** da Battle Pike e viradas rápidas dos **Maniacs** / **Camper**);
        - `sudowoodo-shake` (rotação de frames `right → down → left → down` + leve balanço lateral `sin` no sprite 3D);
        - `water-splash` (pequeno efeito visual de gotículas azuis/brancas ao usar Wailmer Pail no Sudowoodo);
      - oculta imediatamente o `group.visible = false` quando `npc.hidden === true` (ex.: após derrotar/espantar o Sudowoodo).
  - **Como verificar:** `npm run lint`, `npm test` e `npm run build` passam.

- [x] **3.3 Expor `window.__game.npcs()` e validar visualmente movimentação dos NPCs no Chrome**
  - **Alterar** `src/debug/exposeGameState.ts`:
    - adicionar `npcs: () => useNpcStore.getState().getSnapshot()` em `window.__game` (e atualizar declaração de tipo global `Window.__game` onde estiver definida).
  - **Validar no Chrome (`http://localhost:4200`):**
    - observar NPCs móveis em ação usando `window.__game.teleport`:
      - **Expert M** (`West 26,20`, `WANDER_LEFT_AND_RIGHT rx=8`);
      - **Ninja Boy** (`East 84,17`, `WALK_LEFT_AND_RIGHT`);
      - **Running Triathlete M** (`East 98,41`, `WALK_RIGHT_AND_LEFT`);
      - **Cycling Triathlete F** (`East 123,35`, `WALK_DOWN_AND_UP`, 32×32);
      - **Psychic M** (`East 126,18`, `WALK_SEQUENCE_DOWN_RIGHT_UP_LEFT`);
      - **Old Man** (`West 11,10`) e **Pokefan F** (`West 4,26`) girando no lugar;
    - confirmar que o jogador bloqueia e é bloqueado pelos NPCs dinamicamente sem atravessamentos e com ~60+ fps.

---

## Fase 4 — Motor de Scripts, Interações Especiais & Áudio GBA (`feat/npc-interactions-engine`)

- [x] **4.1 Testes unitários TDD de `npcScripts.ts` cobrindo diálogos padrão, placas e os 9 scripts especiais (falhando)**
  - **Criar** `src/logic/npcScripts.test.ts`. Testar que:
    - `findInteractionTarget(map, playerPos, playerFacing, npcs)` identifica:
      - um NPC visível no tile à frente que possua `scriptId` válido (ignorando `0x0` como `LOCALID_FRONTIER_SS_TIDAL` e ignorando NPCs ocultos);
      - uma placa `SignPlacement` em `map.signs` no tile à frente quando não há NPC;
      - `null` quando o tile à frente está vazio ou não interagível;
    - `formatDialoguePages(pages, playerName)` substitui `{PLAYER}` por `'BRENDAN'` ou `'MAY'`;
    - `buildInteractionSteps(target, dialogues, flags, rng)` gera sequências exatas de `ScriptStep` para:
      1. **NPC padrão `MSGBOX_NPC`** (`facePlayer` → `message` → libera);
      2. **NPC `MSGBOX_DEFAULT` sem `faceplayer`** (Cook, fãs em West `12,9–10`, casal Battle Salon em East `54,31–32`, pai da Twin em East `17,40`) — **não** emite `facePlayer`;
      3. **Placa `MSGBOX_SIGN`** — exibe texto da placa sem virar ninguém;
      4. **Maniac 1 & Maniac 2** (interagir com qualquer um trava ambos, Maniac 1 vira direita e fala, Maniac 2 vira esquerda e responde, delay, ambos viram para cima);
      5. **Girl (Pike)** (`facePlayer` → `message` + animação `shudder` `walk-in-place-fast` na direção em que está olhando);
      6. **Woman 2 (Pedra-Papel-Tesoura)** — com `rng = () => 0.9` segue ramo vitória (`WonIllTakePikeChallenge`) e com `rng = () => 0.1` segue ramo derrota (`LostIllPutOffPikeChallenge`);
      7. **Fisherman 2** (`facePlayer` → `message` → `faceAwayPlayer`);
      8. **Camper** (`facePlayer` → `delay` → vira `up` se não estiver olhando para cima → `message`);
      9. **Man 4** (`facePlayer` → `message` → `faceOriginal`);
      10. **Zigzagoon** (`facePlayer` → `sfx('zigzagoon-cry')` → `message`);
      11. **Ferry Attendant** (`facePlayer` → `message(MayISeeYourTicket)` → `message(WhereWouldYouLikeToGo)` → `choice(['SLATEPORT CITY', 'LILYCOVE CITY', 'CANCEL'])` → confirmação `Yes`/`No` voltando ao menu se `No`, ou resposta final sem sair da ilha);
      12. **Sudowoodo & Old Woman**:
          - Sudowoodo executa `facePlayer` → `sfx('sudowoodo-shake')` + `animate('sudowoodo-shake')` → prompt `choice(['Yes', 'No'])` para usar a Wailmer Pail;
          - escolher `Yes` executa `animate('water-splash')` → `sfx('sudowoodo-shake')` + `animate('sudowoodo-shake')` → `message(gText_Sudowoodo_Attacked)` → `setFlag('FLAG_DEFEATED_SUDOWOODO')` → `hideNpc(LOCALID_FRONTIER_SUDOWOODO)`;
          - Old Woman lê `OddTreeHereSeemsToWiggle` quando `FLAG_DEFEATED_SUDOWOODO` é falso e `OnceAnOddTreePastHere` quando verdadeiro.

- [x] **4.2 Implementar `src/logic/npcScripts.ts`**
  - **Criar** `src/logic/npcScripts.ts`:
    - definir união discriminada `ScriptStep`:
      - `{ type: 'lockNpcs'; npcIds: string[] }`
      - `{ type: 'facePlayer'; npcId: string }`
      - `{ type: 'face'; npcId: string; dir: Direction }`
      - `{ type: 'faceAwayPlayer'; npcId: string }`
      - `{ type: 'faceOriginal'; npcId: string }`
      - `{ type: 'message'; pages: string[][]; speaker?: string }`
      - `{ type: 'choice'; promptPages?: string[][]; options: { label: string; steps: ScriptStep[] }[]; cancelIndex: number }`
      - `{ type: 'animate'; npcId: string; anim: NpcAnimationOverride; durationMs: number }`
      - `{ type: 'sfx'; sound: GbaSfxId }`
      - `{ type: 'delay'; durationMs: number }`
      - `{ type: 'setFlag'; flag: string; value: boolean }`
      - `{ type: 'hideNpc'; npcId: string }`
    - implementar `findInteractionTarget`, `formatDialoguePages`, `oppositeDirection` e `buildInteractionSteps` cobrindo 100% dos 49 NPCs interagíveis, os 9 scripts especiais e as 13 placas.
  - **Como verificar:** `npx vitest run src/logic/npcScripts.test.ts` passa 100%.

- [x] **4.3 Implementar `src/audio/gbaSfx.ts` e `src/state/interactionStore.ts`**
  - **Criar** `src/audio/gbaSfx.ts`:
    - exportar `GbaSfxId = 'blip' | 'select' | 'cancel' | 'sudowoodo-shake' | 'water' | 'zigzagoon-cry'`;
    - inicializar `AudioContext` lazy e seguro (try/catch para ambientes headless/sem áudio), respeitando flag global `soundEnabled`;
    - sintetizar timbres curtos e limpos estilo GBA:
      - `blip`: pulso quadrado curto (~55ms, 880Hz → 1120Hz) ao abrir/avançar caixa de diálogo;
      - `select`: bip leve (~35ms, 660Hz) ao mover cursor em menus;
      - `cancel`: tom descendente curto (~55ms, 520Hz → 340Hz);
      - `sudowoodo-shake`: 4 pulsos percussivos rápidos em ritmo de arbusto chacoalhando;
      - `water`: ruído filtrado curto simulando regador;
      - `zigzagoon-cry`: varredura rápida estilo Game Boy Advance (`square` + pitch bend).
  - **Criar** `src/state/interactionStore.ts`:
    - store Zustand gerenciando a interação ativa:
      - `active: boolean`, `mode: 'idle' | 'message' | 'choice' | 'busy'`;
      - `pages: string[][]`, `pageIndex: number`, `revealedChars: number`, `pageComplete: boolean`;
      - `choices: string[]`, `selectedChoice: number`;
      - `lockedNpcIds: string[]`, `soundEnabled: boolean`;
      - ações: `startInteraction(map, playerPos, playerFacing, playerName)`, `confirm()`, `cancel()`, `moveChoice(delta: -1 | 1)`, `tickTypewriter(dtMs: number)`, `toggleSound()`, `setSoundEnabled(enabled: boolean)`, `reset()`.
    - garantir execução limpa da pilha de `ScriptStep` (incluindo ramos aninhados de `choice` no loop da Ferry Attendant quando o jogador escolhe `No` na confirmação!), liberando `lockedNpcIds` e restaurando controles do jogador sempre ao concluir.
  - **Como verificar:** `npm run lint`, `npm test` e `npm run build` passam.

---

## Fase 5 — UI de Diálogo Emerald, Indicador Flutuante & Controles (`feat/npc-dialogue-ui`)

- [x] **5.1 Estender `src/player/controls.ts` e integrar interação + travamento de movimento em `src/player/Player.tsx`**
  - **Alterar** `src/player/controls.ts`:
    - expandir o union de ações (`ControlAction = Direction | 'interact' | 'cancel'`) mantendo `up`/`down`/`left`/`right` e adicionando:
      - `{ name: 'interact', keys: ['Space', 'Enter', 'KeyE', 'KeyZ'] }`
      - `{ name: 'cancel', keys: ['Escape', 'Backspace', 'KeyX'] }`
  - **Alterar** `src/player/Player.tsx`:
    - atualizar `useKeyboardControls<ControlAction>()`;
    - assinar eventos de borda de subida (`pressed === true`) para:
      - `interact`: se `interactionStore.active` chama `confirm()`, caso contrário (e se jogador não estiver no meio de um passo/pulo) chama `startInteraction(map, grid.pos, grid.facing, playerName)`;
      - `cancel`: se `interactionStore.active` chama `cancel()`;
      - `up` / `down`: quando `interactionStore.mode === 'choice'`, navega o menu chamando `moveChoice(-1 | 1)`;
    - no `useFrame`: quando `useInteractionStore.getState().active` for `true`, **não** iniciar novos passos do jogador (apenas concluir eventual passo já iniciado, se houver) e manter frame idle voltado para o alvo;
    - manter `useInteractionStore.getState().reset()` no `useEffect([map])`.
  - **Como verificar:** `npm run lint`, `npm test` e `npm run build` passam.

- [x] **5.2 Criar indicador visual flutuante `src/world/InteractionPrompt.tsx` e conectar em `GameCanvas.tsx`**
  - **Criar** `src/world/InteractionPrompt.tsx`:
    - componente leve no espaço 3D que observa (via `useFrame`, sem re-renders por frame) a posição/direção do jogador e o `npcStore`, chamando `findInteractionTarget`;
    - quando existe um NPC interagível ou placa à frente do jogador **e** `interactionStore.active === false` **e** `!player.moving`, posiciona um pequeno balão/ícone pixel-art em `<sprite>` (textura `<canvas>` `24×24` `NearestFilter` com borda azul-escura e ícone `!` / balão de fala dourado/branco) flutuando suavemente com leve bobbing `sin(t * 4) * 0.08` logo acima da cabeça do NPC (`y + heightTiles + 0.35`) ou acima da placa (`y + 1.55`);
    - caso contrário mantém `sprite.visible = false`.
  - **Alterar** `src/scene/GameCanvas.tsx`:
    - renderizar `<InteractionPrompt map={map} />` dentro do `<Canvas>` após `<Player map={map} />`.
  - **Como verificar:** `npm run lint` e `npm run build` passam.

- [x] **5.3 Criar caixa de diálogo estilo Pokémon Emerald (`src/ui/DialogueBox.tsx`) e integrar em `App.tsx`**
  - **Criar** `src/ui/DialogueBox.tsx`:
    - overlay HTML posicionado na parte inferior central da viewport (`pointer-events: auto` apenas quando ativo; clique/toque também avança diálogo ou seleciona opção);
    - estética fiel à Gen 3 / HD-2D:
      - moldura dupla arredondada em azul-petróleo / prata / branco creme com sombra suave e tipografia monospace pixel-clean legível;
      - 2 linhas de texto por página com efeito typewriter (`~45 chars/s`, acelerado instantaneamente ao pressionar `interact` enquanto a página não terminou);
      - seta vermelha/coral animada no canto inferior direito quando `pageComplete === true`;
      - janela flutuante de menu de escolhas à direita acima da caixa quando `mode === 'choice'`, com cursor triangular ▶ sincronizado com `selectedChoice` (e hover/clique com mouse);
      - legenda discreta de atalho no canto (`[E / Space / Enter]`) e botão discreto de som (🔊 / 🔇) no canto superior direito sincronizado com `interactionStore.soundEnabled` e `gbaSfx`;
      - `data-testid="dialogue-box"`, `data-testid="dialogue-text"`, `data-testid="dialogue-choices"` e `data-testid="dialogue-choice-<i>"` para seleção limpa no Playwright.
  - **Alterar** `src/App.tsx`:
    - renderizar `<DialogueBox />` sobre `<GameCanvas map={map} />`.
  - **Alterar** `src/debug/exposeGameState.ts`:
    - adicionar `interaction: () => useInteractionStore.getState()` e `flags: () => ({ ...useNpcStore.getState().flags })` em `window.__game`.
  - **Como verificar:** abrir `http://localhost:4200` no Chrome, andar até placas e NPCs, confirmar aparecimento do indicador flutuante, abertura/avanço da caixa de diálogo, som GBA + botão mudo, menu da Ferry Attendant, conversa dupla dos Maniacs e evento completo do Sudowoodo + Old Woman.

---

## Fase 6 — Integridade, E2E no Chrome & Documentação (`feat/npc-tests-docs`)

- [x] **6.1 Expandir `src/logic/frontierIntegrity.test.ts` para validar NPCs, movimentos, placas e diálogos no `frontier.json`**
  - **Alterar** `src/logic/frontierIntegrity.test.ts`:
    - validar que `frontier.json` contém:
      - todos os **50 NPCs** com `movementType`, `movementRangeX`, `movementRangeY` e `scriptId` válidos;
      - pelo menos **18 NPCs móveis** (`WANDER_*`, `WALK_*`, `WALK_SEQUENCE_*`) e **12 NPCs que giram/olham** (`LOOK_AROUND`, `FACE_*_AND_*`, `ROTATE_*`);
      - todas as **13 placas (`signs`)** dentro dos limites `128×72`;
      - dicionário `dialogues.texts` e `dialogues.scripts` resolvendo 100% dos 49 NPCs interagíveis (incluindo `BattleFrontier_OutsideWest_EventScript_Man3`, `FerryAttendant`, `Sudowoodo`, `OldWoman`) e 100% das 13 placas sem labels faltando.
  - **Como verificar:** `npx vitest run src/logic/frontierIntegrity.test.ts` passa.

- [x] **6.2 Adicionar suíte E2E de NPCs vivos e interações em `e2e/battle-frontier.spec.ts`**
  - **Alterar** `e2e/battle-frontier.spec.ts`:
    - testar no Chrome (servido em `http://localhost:4200`):
      1. **NPCs se movem de verdade:** registrar posições via `window.__game.npcs()` de NPCs móveis (ex.: Ninja Boy / Cycling Triathlete F / Psychic M), aguardar ~1.5s e verificar que mudaram de tile/posição mantendo-se dentro do seu `movementRange`;
      2. **Colisão dinâmica funciona:** teleportar adjacente a um NPC e confirmar que o jogador não entra no tile ocupado pelo NPC (e que tiles antigos de NPCs móveis que já saíram ficam livres);
      3. **Leitura de placa informativa (`bg_events`):** teleportar em frente à placa do Battle Dome (`West 15,19` olhando `up`), pressionar `KeyE`, validar `[data-testid="dialogue-box"]` com `"BATTLE DOME"` e fechar pressionando `KeyE`;
      4. **Interação dupla dos Maniacs:** teleportar em frente ao Maniac 1 (`West 13,45` olhando `up`), interagir e validar que ambos os textos (`Hey, bro…` e `I'll lend you POKéMON`) aparecem em sequência;
      5. **Ferry Attendant (menu de escolhas):** teleportar em frente à Ferry Attendant (`West 19,67` olhando `down`), avançar até o menu `[data-testid="dialogue-choices"]`, verificar opções `SLATEPORT CITY`, `LILYCOVE CITY`, `CANCEL`, selecionar `CANCEL` e validar encerramento limpo;
      6. **Sudowoodo + Wailmer Pail + Old Woman:** teleportar em frente à Old Woman (`East 122,56`), confirmar texto original `"odd tree"`; teleportar em frente ao Sudowoodo (`East 118,63` olhando `up`), interagir, escolher `Yes` (usar Wailmer Pail), avançar `"attacked!"`, confirmar que `Sudowoodo` ficou `hidden: true`, `FLAG_DEFEATED_SUDOWOODO === true`, o tile `(118,62)` foi liberado para caminhar e o diálogo da Old Woman mudou para `"once was an odd tree"`;
      7. **Zero erros de console** durante toda a execução.
  - **Como verificar:** `npm run e2e` passa 100%.

- [ ] **6.3 Atualizar documentação (`AGENTS.md` / `CLAUDE.md`) e validação final completa**
  - **Alterar** `AGENTS.md` (e `CLAUDE.md`, se presente):
    - documentar o novo pipeline de extração de scripts/diálogos/placas (`scripts/pokeemerald/extractScripts.ts`), motor puro de NPCs (`src/logic/npcMovement.ts`, `src/logic/npcScripts.ts`), stores (`npcStore.ts`, `interactionStore.ts`), áudio GBA (`src/audio/gbaSfx.ts`), indicador flutuante (`InteractionPrompt.tsx`) e caixa de diálogo (`src/ui/DialogueBox.tsx`).
  - **Rodar validação final:** `npm run lint`, `npm test`, `npm run build` e `npm run e2e`, além de inspeção final no Chrome em `http://localhost:4200`.

---

## Registro de alterações

- **Fase 3 (Task 3.3):** Ajustado `e2e/battle-frontier.spec.ts` para selecionar um NPC estático (`MOVEMENT_TYPE_FACE_*`) via `window.__game.npcs()` no teste de colisão (já que `npcs[0]` agora caminha livremente conforme `MOVEMENT_TYPE_WANDER_AROUND`) e usar `waitForFunction` ao caminhar sob o arco da Battle Arena.
- **Fase 6 (Task 6.2):** Reposicionado o botão discreto de áudio (`data-testid="sound-toggle"`) em `src/ui/DialogueBox.tsx` de `bottom: 16, right: 16` para `bottom: 16, left: 16` (`zIndex: 60`) para não ficar sob o painel expandido do Leva no canto direito em DEV.
