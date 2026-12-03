# Spec 007 — Interior da Battle Tower & Fundação de Interiores 3D / Warps: tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** cada fase tem sua branch `feat/<fase>`. A Fase 1 sai da branch atual consolidada (`release/006-original-music-sfx` ou `main` após merge), e cada fase sai da anterior. Ao final de todas as fases, fazer merge das branches em `release/007-battle-tower-interior`.
- **Commits:** um commit por task, no formato `<tipo>(<escopo>): <descrição>`, com tipo `feat`, `test`, `chore` ou `docs`. Exemplo: `feat(tower): cutscene do elevador e corredores Single/Multi`.
- **Checkbox:** marcar `[x]` logo depois de concluir a task, no mesmo commit.
- **TDD:** os módulos puros (`scripts/pokeemerald/extractInteriorMap.ts`, `src/logic/interiorMap.ts`, extensão `MB_COUNTER` em `src/logic/npcScripts.ts` e `src/logic/battleTowerScripts.ts`) têm testes unitários escritos e commitados **antes** da implementação, em tasks separadas.
- **Alterações:** qualquer desvio desta lista vai para o [Registro de alterações](#registro-de-alterações), para a fase afetada e para o PR.
- **Fidelidade e Reutilização:**
  - Todas as 7 salas da Battle Tower são importadas diretamente de `vendor/pokeemerald-expansion/data/maps/BattleFrontier_BattleTower*/` com o tileset real `gTileset_Building` + `gTileset_BattleFrontier`;
  - A fundação (`extractInteriorMap.ts`, `interiorMap.ts`, `worldStore.ts`, `TransitionOverlay.tsx`, `InteriorScene.tsx`, `MB_COUNTER`) é 100% genérica para ser reutilizada diretamente nas Specs 008–027;
  - Sem lógica de combate/batalhas: foco total em exploração, menus, quadros, diálogos originais em inglês, cutscenes e ambientação 3D HD-2D.

## Decisões tomadas nas tasks

| # | Decisão | Motivo |
|---|---|---|
| T1 | **Reuso direto de `buildAtlas.ts` para interiores:** adicionar `buildSingleMapAtlas(primaryTs, secondaryTs, cells, width, height, outDir)` em `scripts/pokeemerald/buildAtlas.ts` gerando `ground-atlas.png` + `overhead-atlas.png` padded (`NearestFilter`) para qualquer mapa interno (sem precisar duplicar lógica de 4bpp/JASC-PAL/metatiles). | Mantém consistência visual absoluta entre o exterior e todos os interiores das Specs 007–027. |
| T2 | **Identificador estável de mapas (`mapId`):** todos os mapas usam a constante oficial do `pokeemerald-expansion` (`MAP_BATTLE_FRONTIER_OUTSIDE`, `MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY`, `MAP_BATTLE_FRONTIER_BATTLE_TOWER_ELEVATOR`, `MAP_BATTLE_FRONTIER_BATTLE_TOWER_CORRIDOR`, `MAP_BATTLE_FRONTIER_BATTLE_TOWER_BATTLE_ROOM`, `MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_PARTNER_ROOM`, `MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_CORRIDOR`, `MAP_BATTLE_FRONTIER_BATTLE_TOWER_MULTI_BATTLE_ROOM`), mapeados em um registro `INTERIOR_MAP_URLS`. | Alinha `warp.destMap` 1-para-1 com o `map.json` original do GBA sem tabelas paralelas frágeis. |
| T3 | **Regra de saída da Battle Tower (`destWarpId`):** entrar pela porta `(72, 14)` no exterior leva ao `BattleTowerLobby` em `(12, 9)` olhando `up`; pisar no tapete de saída `(12, 9)` ou `(13, 9)` do Lobby (quando o jogador caminhar para `down` ou pisar sobre o tapete vindo de `y = 8`) dispara `se_exit` e devolve o jogador à porta externa em `(72, 15)` olhando `down` com `MUS_B_FRONTIER` — evitando loop infinito de warp ao spawnar! | Reproduz exatamente o comportamento de tapetes de saída do GBA sem re-disparar warp no spawn. |
| T4 | **Constante `MB_COUNTER` (`0x80`) extraída de `metatile_behaviors.h`:** gravada em `behaviorConstants.MB_COUNTER` tanto no `frontier.json` quanto em cada `InteriorMapJson`; `findInteractionTarget` avança 1 tile extra quando o tile imediatamente à frente tem `MB_COUNTER`. | Faz os 4 balcões da Battle Tower (e todos os balcões futuros das Specs 008–027) funcionarem automaticamente. |
| T5 | **Catálogo fiel dos 8 treinadores parceiros do `MultiPartnerRoom`:** os `OBJ_EVENT_GFX_VAR_0..7` são resolvidos para 8 treinadores autênticos do Emerald (sprites reais extraídos de `pokeemerald-expansion`, nomes, classes, 2 Pokémon assinatura e os diálogos reais extraídos de `BattleFrontier_BattleTowerMultiPartnerRoom/scripts.inc`), e o parceiro escolhido é salvo em `worldStore.towerSession.chosenPartner` para aparecer dinamicamente no `MultiCorridor` e na `MultiBattleRoom`. | Torna o Multi Battle Salon 100% vivo, fiel e interativo. |
| T6 | **Cutscenes determinísticas e canceláveis apenas ao fim:** `ScriptStep` ganha `moveNpc`, `movePlayer`, `warp`, `cameraShake`, `setNpcVisible`, `setPlayerVisible` e `showResults`; o `interactionStore` executa passos animados de movimento sincronizados com `npcStore`/`playerStore` e bloqueia input manual durante cutscenes de elevador/corredor. | Garante cutscenes suaves (~60 fps) e 100% testáveis tanto em unit tests quanto em E2E no Playwright. |
| T7 | **Estética HD-2D interna (`InteriorScene.tsx` + `BattleTowerProps3D.tsx`):** interiores usam `kind: 'interior'`, fundo `#0d1420`, iluminação cálida dedicada (sem névoa externa nem partículas costeiras), paredes perimetrais 3D elevadas nas bordas norte/laterais e volumetria 3D para os 4 balcões da recepção, colunas de mármore, molduras metálicas dos elevadores/portas e arena das Battle Rooms. | Dá presença 3D real aos interiores preservando nitidez pixel-art e ~60+ fps. |

---

## Fase 1 — Extrator Genérico de Interiores, 7 Mapas da Battle Tower & SFX de Portas/Elevador (`feat/interior-extractor`)

- [x] **1.1 Estender `src/logic/types.ts` e criar testes TDD de `scripts/pokeemerald/extractInteriorMap.test.ts` (falhando)**
  - **Alterar** `src/logic/behaviors.ts`:
    - exportar constante `MB_COUNTER = 0x80` e incluir `MB_COUNTER?: number` em `BehaviorConstants`.
  - **Alterar** `src/logic/types.ts`:
    - adicionar `MapKind = 'exterior' | 'interior'`;
    - adicionar `CoordEvent = { x: number; y: number; elevation: number; scriptId: string }`;
    - adicionar `id?: string`, `kind?: MapKind`, `musicTrack?: string`, `coordEvents?: CoordEvent[]` em `MapData`;
    - adicionar `InteriorMapJson` (versão `1`, contendo `id`, `name`, `kind: 'interior'`, `musicTrack`, `tileSize`, `width`, `height`, `spawn`, `ground`, `overhead`, `blocked`, `elevation`, `behaviors`, `behaviorConstants`, `warps`, `npcs`, `signs`, `coordEvents`, `dialogues`, `atlas`).
  - **Criar** `scripts/pokeemerald/extractInteriorMap.test.ts`. Testar que:
    - `BATTLE_TOWER_INTERIOR_SPECS` declara todas as **7 salas** da Battle Tower com seus respectivos `mapId`, `mapFolder`, `slug` e resolução de `OBJ_EVENT_GFX_VAR_*`;
    - `extractInteriorMap(repoDir, spec, outRootDir, publicMapsBase, spriteMetas)` (rodado em diretório temporário quando `vendor/pokeemerald-expansion` existir) gera para `BattleFrontier_BattleTowerLobby`:
      - JSON válido `25×10`, `kind: 'interior'`, `musicTrack: 'mus_b_tower'`;
      - 9 NPCs (incluindo 4 `teala`, `reporter_f`, `apprentice` resolvido para sprite real), 3 warps, 5 `signs` (`bg_events`), `behaviorConstants.MB_COUNTER` preenchido e tiles com `MB_COUNTER` detectados nos balcões;
      - arquivos `ground-atlas.png` e `overhead-atlas.png` criados em disco;
      - textos originais extraídos de `BattleFrontier_BattleTowerLobby/scripts.inc` (incluindo `RulesBoard` e balcões).

- [x] **1.2 Implementar `buildSingleMapAtlas`, `extractInteriorMap.ts`, SFX de interiores, `.gitignore` e reimportar no `map:import`**
  - **Alterar** `scripts/pokeemerald/buildAtlas.ts`:
    - exportar `buildSingleMapAtlas(primaryTs, secondaryTs, cells, width, height, outDir, publicBaseUrl)` reutilizando a renderização de metatiles 4bpp/JASC-PAL para gerar `ground-atlas.png` + `overhead-atlas.png` padded e retornar `groundGrid`, `overheadGrid`, `behaviors`, `cols`, `rows`, `tilePx`, `paddingPx`.
  - **Criar** `scripts/pokeemerald/extractInteriorMap.ts`:
    - exportar `InteriorExtractSpec`, `BATTLE_TOWER_PARTNER_ROSTER` (8 treinadores autênticos com sprite `OBJ_EVENT_GFX_*`, nome, classe, 2 Pokémon e texto label real de `BattleFrontier_BattleTowerMultiPartnerRoom/scripts.inc`), `BATTLE_TOWER_INTERIOR_SPECS` (as 7 salas da Battle Tower) e `extractInteriorMap(...)` / `extractAllBattleTowerInteriors(repoDir, outMapsDir, outSpritesDir)`;
    - extrair automaticamente os novos sprites de NPC necessários (`OBJ_EVENT_GFX_TEALA`, `OBJ_EVENT_GFX_REPORTER_F`, `OBJ_EVENT_GFX_YOUNGSTER`, `OBJ_EVENT_GFX_COOLTRAINER_M`, `OBJ_EVENT_GFX_COOLTRAINER_F`, `OBJ_EVENT_GFX_LASS`, `OBJ_EVENT_GFX_BEAUTY`, `OBJ_EVENT_GFX_HIKER`, `OBJ_EVENT_GFX_BLACK_BELT`, `OBJ_EVENT_GFX_PSYCHIC_M`, `OBJ_EVENT_GFX_HEX_MANIAC`, etc.) em `public/sprites/pokeemerald/` via `extractFrontierSprites`.
  - **Alterar** `scripts/pokeemerald/extractAudio.ts` e `src/logic/npcScripts.ts`:
    - adicionar os 5 SFX originais de interiores em `FRONTIER_SFX_ENTRIES` e `GbaSfxId`:
      - `'door': 'se_door.mid'`
      - `'exit': 'se_exit.mid'`
      - `'sliding-door': 'se_sliding_door.mid'`
      - `'elevator': 'se_elevator.mid'`
      - `'ding-dong': 'se_ding_dong.mid'`
  - **Alterar** `scripts/import-battle-frontier.ts`:
    - incluir `MB_COUNTER` em `behaviorConstants` do `frontier.json`;
    - chamar `extractAllBattleTowerInteriors(repoDir, resolve('public/maps/interiors'), outSpritesDir)` durante o `npm run map:import` e logar o resumo dos 7 interiores gerados.
  - **Alterar** `.gitignore`:
    - adicionar `public/maps/interiors/`.
  - **Executar** `npm run map:import` e validar geração dos 7 interiores + 5 novos SFX.
  - **Como verificar:** `npx vitest run scripts/pokeemerald/extractInteriorMap.test.ts scripts/pokeemerald/extractAudio.test.ts` passam e `npm run map:import` gera `public/maps/interiors/battle-tower-*.json` + PNGs sem erros.

---

## Fase 2 — Parser de Interiores, Sistema Multi-Mapa / Warps & Transição com Fade (`feat/interior-warp-system`)

- [x] **2.1 Testes TDD de `src/logic/interiorMap.test.ts` (parsing de interiores e resolução de warps, falhando)**
  - **Criar** `src/logic/interiorMap.test.ts`. Testar que:
    - `isInteriorMapJson(json)` e `parseInteriorMap(json)` validam e convertem `InteriorMapJson` em `MapData` com `kind: 'interior'`, `musicTrack`, `warps`, `npcs`, `signs`, `coordEvents`, `dialogues` e `behaviorConstants.MB_COUNTER`;
    - `findWarpAt(map, pos)` retorna o `WarpPoint` correspondente ou `null`;
    - `resolveWarpSpawn(destMapId, destMapData, destWarpId, fromMapId)` calcula corretamente:
      - entrada do exterior para `MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY` (`destWarpId = 0`) → `{ pos: { x: 12, y: 9 }, facing: 'up' }`;
      - saída do `BattleTowerLobby` de volta para `MAP_BATTLE_FRONTIER_OUTSIDE_EAST` → `{ pos: { x: 72, y: 15 }, facing: 'down' }` (1 tile abaixo da porta `(72, 14)` para não re-entrar imediatamente);
      - qualquer warp com coordenadas explícitas (`explicitX`, `explicitY`, `explicitFacing`) preserva os valores exatos.

- [x] **2.2 Implementar `src/logic/interiorMap.ts`, `src/state/worldStore.ts` e `src/ui/TransitionOverlay.tsx`**
  - **Criar** `src/logic/interiorMap.ts`:
    - exportar `INTERIOR_MAP_URLS` (mapeando os 7 `MAP_BATTLE_FRONTIER_BATTLE_TOWER_*` para `/maps/interiors/<slug>.json`), `OUTSIDE_MAP_ID = 'MAP_BATTLE_FRONTIER_OUTSIDE'`, `isOutsideMapId(destMap)` (reconhecendo `MAP_BATTLE_FRONTIER_OUTSIDE_WEST` / `MAP_BATTLE_FRONTIER_OUTSIDE_EAST`), `isInteriorMapJson`, `parseInteriorMap`, `findWarpAt` e `resolveWarpSpawn`.
  - **Criar** `src/state/worldStore.ts`:
    - store Zustand gerenciando:
      - `currentMapId: string` (`'MAP_BATTLE_FRONTIER_OUTSIDE'`), `map: MapData | null`, `status: 'idle' | 'loading' | 'ready' | 'error'`, `error?: string`;
      - `cache: Map<string, MapData>` (mantém o mapa externo e interiores visitados em cache para troca instantânea);
      - `transitionPhase: 'idle' | 'fading-out' | 'fading-in'`, `transitioning: boolean`;
      - `pendingSpawn: { pos: TilePos; facing: Direction; elevation?: number } | null`;
      - `towerSession: { mode: 'singles' | 'doubles' | 'multis' | 'link-multis'; levelMode: 'lv50' | 'open'; chosenPartnerId: string | null; partnerSpriteKey: string | null; partnerName: string | null; floor: number; visitedCount: number }`;
      - ações: `loadInitial(url?)`, `warpTo(dest: { mapId: string; warpId?: number; x?: number; y?: number; facing?: Direction; sfx?: GbaSfxId })`, `setTowerSession(patch)`, `resetTowerSession()`, `canWarpTo(destMapId)`.
    - durante `warpTo`: toca `sfx` (`'door'` / `'exit'` / `'sliding-door'`), faz fade-out (`~200ms`), carrega/pega do cache o mapa destino, atualiza `currentMapId`/`map`/`pendingSpawn`, sincroniza `useMapStore` (para compatibilidade com debug/testes existentes) e troca a música via `useAudioStore.getState().setTrack(...)` (`mus_b_tower` ao entrar na Torre, `mus_b_frontier` ao sair), faz fade-in (`~200ms`) e libera controles!
  - **Criar** `src/ui/TransitionOverlay.tsx`:
    - overlay fullscreen `fixed inset-0` (`zIndex: 80`, `pointerEvents: 'none'`) com opacidade animada suavemente em preto (`transition: opacity 200ms ease`) sincronizada com `worldStore.transitionPhase` + `data-testid="transition-overlay"`.
  - **Como verificar:** `npx vitest run src/logic/interiorMap.test.ts` passa 100%.

- [x] **2.3 Integrar `worldStore` em `App.tsx`, detecção de warps em `Player.tsx` e debug hooks em `exposeGameState.ts`**
  - **Alterar** `src/App.tsx`:
    - carregar o mapa inicial via `useWorldStore.getState().loadInitial(...)`, renderizar `<TransitionOverlay />` e passar `map` do `worldStore` para `<GameCanvas map={map} />`.
  - **Alterar** `src/player/Player.tsx`:
    - ao trocar `map`, ler `worldStore.pendingSpawn` (se definido) para inicializar o jogador exatamente no tile/direção do warp destino (e consumir `pendingSpawn`), além de atualizar `playerVisual`;
    - bloquear input manual enquanto `worldStore.transitioning === true`;
    - ao concluir um passo (`t >= 1` -> `finishStep()`), checar `findWarpAt(map, current.grid.pos)`: se existir warp cujo `destMap` é suportado por `worldStore.canWarpTo(warp.destMap)`, disparar `worldStore.warpTo({ mapId: warp.destMap, warpId: warp.destWarpId, sfx: isOutsideMapId(warp.destMap) ? 'exit' : 'door' })`;
    - também detectar tentativa de sair pelo tapete sul quando já estiver sobre o tile de saída (`(12,9)` ou `(13,9)` no Lobby) e pressionar `down`!
  - **Alterar** `src/debug/exposeGameState.ts` e `src/global.d.ts`:
    - expor `world: () => useWorldStore.getState()` e `warpTo: (mapId, opts?) => useWorldStore.getState().warpTo(...)` em `window.__game`.
  - **Como verificar:** `npm run lint`, `npm test` e `npm run build` passam; abrir `http://localhost:4200` no Chrome, caminhar até a porta da Battle Tower `(72, 14)`, entrar no Lobby ao som de `se_door` + `MUS_B_TOWER`, e sair pelo tapete sul voltando a `(72, 15)` ao som de `se_exit` + `MUS_B_FRONTIER`.

---

## Fase 3 — Cena 3D HD-2D de Interiores & Mobiliário 3D da Battle Tower (`feat/interior-3d-scene`)

- [x] **3.1 Criar `src/world/interiors/InteriorScene.tsx` e adaptar `GameCanvas.tsx`, `Ground.tsx` e `CameraRig.tsx`**
  - **Criar** `src/world/interiors/InteriorScene.tsx`:
    - renderiza a ambientação 3D dedicada para mapas com `map.kind === 'interior'`:
      - fundo escuro elegante (`<color attach="background" args={['#0d1420']} />`, sem névoa externa);
      - iluminação interna cálida e limpa (`ambientLight` + `directionalLight` projetando sombra nítida do jogador/NPCs/mobília + `pointLight` suave central);
      - **paredes perimetrais 3D elevadas** (`h ≈ 2.6`) geradas automaticamente envolvendo as bordas norte, oeste e leste do mapa (`0..map.width`, `0..map.height`) com material pixel-art + normal map Sobel combinando com a paleta mármore/azul-aço da sala (parede sul omitida para câmera 3/4 nunca ser obstruída!);
      - delega mobiliário específico do interior atual (nesta spec: `<BattleTowerProps3D map={map} />`).
  - **Alterar** `src/scene/GameCanvas.tsx`:
    - quando `map.kind === 'interior'`, renderizar `<InteriorScene map={map} />` no lugar de `<SceneFog />`, `<SceneEnvironment />`, `<Lights />` e `<Dust />` (mantendo `<Ground />`, `<OverheadLayer />`, `<Npcs />`, `<Player />`, `<InteractionPrompt />`, `<CameraRig />` e `<Effects />`).
  - **Alterar** `src/scene/CameraRig.tsx`:
    - resetar snap inicial da câmera ao trocar de mapa (evitando câmera voando através da ilha durante um warp!) e adicionar suporte a deslocamento de `cameraShake` (lido de um `cameraFx` compartilhado leve, sem re-renders React, usado na cutscene do Elevador!).
  - **Como verificar:** `npm run lint` e `npm run build` passam.

- [x] **3.2 Criar `src/world/interiors/BattleTowerProps3D.tsx` com volumetria 3D das 7 salas e validar visualmente no Chrome**
  - **Criar** `src/world/interiors/BattleTowerProps3D.tsx`:
    - modelar com a mesma linguagem HD-2D (`NearestFilter` + normal map Sobel + `castShadow`/`receiveShadow`) os elementos arquitetônicos 3D da Battle Tower conforme `map.id`:
      - **`BattleTowerLobby`:** os **4 balcões volumétricos de mármore** com tampo polido e faixa azul-royal/dourada nos tiles `MB_COUNTER`, moldura metálica 3D da porta/elevador ao fundo, 2 colunas clássicas laterais e molduras 3D dos quadros de recordes e do `RulesBoard`;
      - **`BattleTowerElevator`:** cabine metálica fechada em 3 lados com trilhos verticais sutis e luz de teto azulada;
      - **`BattleTowerCorridor` e `BattleTowerMultiCorridor`:** molduras 3D das portas de elevador e colunas decorativas ao longo do corredor de tapete vermelho;
      - **`BattleTowerMultiPartnerRoom`:** balcão da atendente, colunas do salão e mesas/bancos baixos ornamentais nos cantos bloqueados;
      - **`BattleTowerBattleRoom` e `BattleTowerMultiBattleRoom`:** pilares luminosos nos cantos da quadra de batalha com leve emissivo azul/dourado (`Bloom` seletivo) e moldura do pórtico norte.
  - **Validar no Chrome (`http://localhost:4200`):** visitar o Lobby e inspecionar via `window.__game.warpTo(...)` o Elevador, Corredor, Multi Partner Room e Battle Room conferindo sombras, enquadramento da câmera, zero z-fighting e ~60+ fps.

---

## Fase 4 — Regra `MB_COUNTER`, Cutscenes no Motor de Scripts & Scripts do Lobby (`feat/tower-lobby-scripts`)

- [x] **4.1 Testes TDD de `MB_COUNTER`, passos de cutscene e scripts do `BattleTowerLobby` (falhando)**
  - **Alterar** `src/logic/npcScripts.test.ts`:
    - adicionar teste garantindo que `findInteractionTarget` alcança uma atendente posicionada 1 tile atrás de um tile com behavior `MB_COUNTER` (`0x80`), e retorna `null` se não houver NPC atrás do balcão.
  - **Criar** `src/logic/battleTowerScripts.test.ts`. Testar que:
    - `buildBattleTowerInteractionSteps` gera sequências completas e fiéis para todos os alvos do `BattleTowerLobby`:
      - **Singles / Doubles / Multis / Link Multis Attendants:** exibem saudação oficial, menu `CHALLENGE` / `INFO` / `CANCEL`; `INFO` explica as regras originais; `CHALLENGE` oferece `LV. 50` / `OPEN LEVEL` / `CANCEL` e, ao confirmar, atualiza `towerSession` e executa cutscene guiando o jogador para o `BattleTowerElevator` (`moveNpc` + `movePlayer` + `warp`);
      - **4 Quadros de Recordes (`ShowSinglesResults`, `ShowDoublesResults`, `ShowMultisResults`, `ShowLinkMultisResults`):** emitem passo `showResults` com o modo correto;
      - **`RulesBoard`:** abre menu multi-tópico (`Battle Tower Basics`, `Pokémon & Items`, `Single / Double / Multi`, `Exit`) com textos oficiais do `pokeemerald-expansion` e opção de voltar ao menu até escolher `Exit`;
      - **`FeelingsMan`, `Woman`, `Boy`, `Reporter` e `Apprentice`:** todos resolvem textos reais e interações completas (incluindo escolha de resposta no `FeelingsMan` e `Reporter` e diálogo do `Apprentice`).

- [x] **4.2 Implementar `MB_COUNTER`, executor de cutscenes (`interactionStore` + `Player` + `Npcs`) e `ResultsBoard.tsx`**
  - **Alterar** `src/logic/npcScripts.ts`:
    - atualizar `findInteractionTarget` para estender a busca 1 tile adiante (`pos + 2 * dir`) quando o tile imediatamente à frente tiver behavior igual a `map.behaviorConstants?.MB_COUNTER ?? MB_COUNTER`;
    - adicionar os novos `ScriptStep` declarativos:
      - `{ type: 'moveNpc'; npcId: string; path: Direction[]; stepMs?: number }`
      - `{ type: 'movePlayer'; path: Direction[]; stepMs?: number }`
      - `{ type: 'setNpcVisible'; npcId: string; visible: boolean }`
      - `{ type: 'setPlayerVisible'; visible: boolean }`
      - `{ type: 'cameraShake'; intensity: number; durationMs: number }`
      - `{ type: 'warp'; mapId: string; warpId?: number; x?: number; y?: number; facing?: Direction; sfx?: GbaSfxId }`
      - `{ type: 'setTowerSession'; patch: Partial<TowerSessionPatch> }`
      - `{ type: 'showResults'; title: string; modeLabel: string; lines: string[] }`
  - **Alterar** `src/state/npcStore.ts`, `src/state/playerStore.ts`, `src/world/Npcs.tsx` e `src/player/Player.tsx`:
    - adicionar helpers imperativos para cutscene (`moveNpcStep(id, dir, stepMs)`, `setNpcVisible(id, visible)` em `npcStore`; `scriptedStep(dir, stepMs)` e `hidden` em `playerStore`, renderizado por `Player.tsx`);
    - adicionar `triggerCameraShake(intensity, durationMs)` em `src/scene/cameraFx.ts` lido no `CameraRig.tsx`.
  - **Alterar** `src/state/interactionStore.ts`:
    - executar todos os novos `ScriptStep`s (incluindo `runSteps(steps)` público para scripts `onEnter` de mapas!) e manter estado `resultsCard: { title: string; modeLabel: string; lines: string[] } | null` dispensado ao pressionar `interact`/`cancel`.
  - **Criar** `src/ui/ResultsBoard.tsx` e montar em `src/App.tsx`:
    - cartão de recordes HD-2D estilo Pokémon Emerald (`data-testid="results-board"`) exibindo a modalidade (Singles/Doubles/Multis/Link Multis), nível Lv.50 / Open Level, sequência atual/recorde de sessão e atalho `[E / Space / Esc Fechar]`.
  - **Como verificar:** `npx vitest run src/logic/npcScripts.test.ts` passa e `npm run build` compila limpo.

- [x] **4.3 Implementar scripts completos do `BattleTowerLobby` em `src/logic/battleTowerScripts.ts`**
  - **Criar** `src/logic/battleTowerScripts.ts`:
    - conectar em `buildInteractionSteps` (`src/logic/npcScripts.ts`) o roteamento para scripts da Battle Tower (`scriptId.startsWith('BattleFrontier_BattleTower')`);
    - implementar todos os scripts do `BattleTowerLobby`:
      - 4 atendentes (`SinglesAttendant`, `DoublesAttendant`, `MultisAttendant`, `LinkMultisAttendant`) com menus `CHALLENGE` / `INFO` / `CANCEL` e `LV. 50` / `OPEN LEVEL` / `CANCEL` + cutscene de escolta até o elevador (`warp` para `MAP_BATTLE_FRONTIER_BATTLE_TOWER_ELEVATOR`);
      - 4 painéis de resultados (`ShowSinglesResults`, `ShowDoublesResults`, `ShowMultisResults`, `ShowLinkMultisResults`);
      - `RulesBoard` multi-tópico com retorno ao menu (`reopenParentChoice`);
      - `FeelingsMan`, `Woman`, `Boy`, `Reporter` e `Apprentice`.
  - **Como verificar:** `npx vitest run src/logic/battleTowerScripts.test.ts` passa 100%.

---

## Fase 5 — Elevador, Corredores, Multi Partner Salon (8 Parceiros) & Battle Rooms (`feat/tower-rooms-cutscenes`)

- [x] **5.1 Testes TDD dos fluxos das 6 salas restantes da Battle Tower (falhando)**
  - **Alterar** `src/logic/battleTowerScripts.test.ts`:
    - testar `buildBattleTowerOnEnterSteps(mapId, dialogues, session)` para:
      - **`BattleTowerElevator`:** entra no elevador (`moveNpc` + `movePlayer`), toca `elevator` + `cameraShake` + `ding-dong`, sai e redireciona para `BattleTowerCorridor` (Singles/Doubles), `BattleTowerMultiPartnerRoom` (Multis sem parceiro) ou `BattleTowerMultiCorridor` (Multis com parceiro / Link Multis);
      - **`BattleTowerCorridor`:** atendente escolta jogador ao longo do corredor vermelho e faz `warp` para `BattleTowerBattleRoom`;
      - **`BattleTowerBattleRoom`:** apresenta oponente ao norte com fala introdutória fiel + menu de exploração da sala ou retorno ao Lobby (`Return to Lobby` / `Look around`);
      - **`BattleTowerMultiPartnerRoom`:** executa animação curta de entrada + fala da atendente liberando exploração livre do salão;
      - **`BattleTowerMultiCorridor`:** oculta player normal, mostra player + parceiro escolhido saindo simultaneamente das duas portas (`(1,1)` e `(14,1)`) escoltados pelas duas atendentes até a porta central `(7,1)` e faz `warp` para `BattleTowerMultiBattleRoom`;
      - **`BattleTowerMultiBattleRoom`:** apresenta jogador + parceiro escolhido + 2 oponentes com falas introdutórias e opção de retornar ao Lobby;
    - testar interação com todos os **8 parceiros (`Partner1..Partner8`)** e com a **atendente do `MultiPartnerRoom`**:
      - cada parceiro apresenta sua classe, frase original do decomp e dupla de Pokémon + escolha `Yes`/`No` para formar dupla;
      - confirmar `Yes` salva `chosenPartner` na `towerSession` e executa a cutscene de saída para o `BattleTowerElevator`;
      - falar com a atendente permite desistir (`Yes` → volta ao `BattleTowerLobby`, `No` → continua escolhendo).

- [x] **5.2 Implementar as 6 salas restantes e gatilho `onEnter` em `battleTowerScripts.ts` e `worldStore.ts`**
  - **Alterar** `src/logic/battleTowerScripts.ts`:
    - implementar `buildBattleTowerOnEnterSteps` para `Elevator`, `Corridor`, `BattleRoom`, `MultiPartnerRoom`, `MultiCorridor` e `MultiBattleRoom`;
    - implementar interações de `Partner1..Partner8` (usando os textos reais extraídos de `BattleFrontier_BattleTowerMultiPartnerRoom/scripts.inc` + `BATTLE_TOWER_PARTNER_ROSTER`), `MultiPartnerRoom_EventScript_Attendant` e atendentes de retorno nas Battle Rooms.
  - **Alterar** `src/state/worldStore.ts` e `src/world/Npcs.tsx`:
    - aplicar o sprite dinâmico do parceiro escolhido (`towerSession.partnerSpriteKey`) aos objetos `LOCALID_TOWER_MULTI_CORRIDOR_PARTNER` / `LOCALID_TOWER_MULTI_BATTLE_PARTNER` e o sprite do protagonista (`brendan` / `may`) a `LOCALID_TOWER_MULTI_CORRIDOR_PLAYER` / `LOCALID_TOWER_MULTI_BATTLE_PLAYER`;
    - disparar `buildBattleTowerOnEnterSteps` automaticamente via `useInteractionStore.getState().runSteps(...)` logo após o fade-in da transição em `worldStore.warpTo(...)` quando a sala destino possuir cutscene `onEnter`.
  - **Como verificar:** `npx vitest run src/logic/battleTowerScripts.test.ts` passa 100%, `npm run lint` e `npm run build` limpos.

---

## Fase 6 — Integridade, Suíte E2E Completa no Chrome & Documentação (`feat/tower-tests-docs`)

- [x] **6.1 Expandir `src/logic/frontierIntegrity.test.ts` para validar os 7 interiores da Battle Tower e os 5 novos SFX**
  - **Alterar** `src/logic/frontierIntegrity.test.ts`:
    - validar existência e estrutura de todos os **7 arquivos JSON** e seus respectivos `ground-atlas.png` / `overhead-atlas.png` em `public/maps/interiors/`;
    - validar que o `BattleTowerLobby` possui 9 NPCs, 5 `signs`, 3 warps e tiles com `MB_COUNTER`;
    - validar que `audio-manifest.json` contém os 5 novos SFX (`door`, `exit`, `sliding-door`, `elevator`, `ding-dong`);
    - validar que todos os scripts de NPCs/placas do `BattleTowerLobby` e `MultiPartnerRoom` produzem passos válidos.
  - **Como verificar:** `npx vitest run src/logic/frontierIntegrity.test.ts` passa 100%.

- [x] **6.2 Criar suíte E2E dedicada `e2e/battle-tower.spec.ts` testando todas as 7 salas no Chrome**
  - **Criar** `e2e/battle-tower.spec.ts`. Testar no Chrome (`http://localhost:4200`):
    1. **Entrada e saída pela porta da ilha:** teleportar em frente à Battle Tower `(72, 15)`, andar `ArrowUp` na porta `(72, 14)`, validar transição para `MAP_BATTLE_FRONTIER_BATTLE_TOWER_LOBBY` (`25×10`), troca automática de música para `mus_b_tower`, e depois validar saída pelo tapete sul voltando a `(72, 15)` na ilha com `mus_b_frontier`;
    2. **Balcões (`MB_COUNTER`), `RulesBoard` e `ResultsBoard`:** interagir atrás do balcão de Singles (`(6, 7)` olhando `up`), abrir `INFO`, ler o `RulesBoard` (`(2, 2)` olhando `up`) navegando um tópico e saindo, e abrir o `ShowSinglesResults` (`(4, 6)` olhando `up`) validando `[data-testid="results-board"]`;
    3. **Fluxo completo Singles (`Lobby → Elevator → Corridor → BattleRoom → Lobby`):** falar com a atendente de Singles → `CHALLENGE` → `LV. 50`, acompanhar transição automática por `Elevator` → `Corridor` → `BattleRoom` (validando `se_elevator`/`se_ding_dong` no histórico de áudio), ler o intro do oponente e retornar ao Lobby;
    4. **Fluxo completo Multis (`Lobby → Elevator → MultiPartnerRoom → escolher parceiro → Elevator → MultiCorridor → MultiBattleRoom → Lobby`):** falar com a atendente de Multis → `CHALLENGE` → `LV. 50`, chegar ao `MultiPartnerRoom`, caminhar até um parceiro, conversar e escolher `Yes`, atravessar automaticamente `Elevator` → `MultiCorridor` → `MultiBattleRoom` com o parceiro escolhido e retornar ao Lobby;
    5. **Zero 404s em `/maps/interiors/` / `/sprites/pokeemerald/` / `/audio/pokeemerald/` e zero erros de console.**
  - **Como verificar:** `npm run e2e` passa 100%.

- [ ] **6.3 Atualizar `AGENTS.md` / `CLAUDE.md`, validação final completa e merge na release**
  - **Alterar** `AGENTS.md` e `CLAUDE.md`:
    - documentar o pipeline genérico de interiores (`extractInteriorMap.ts`, `interiorMap.ts`, `worldStore.ts`, `TransitionOverlay.tsx`, `InteriorScene.tsx`), regra `MB_COUNTER`, cutscenes no `interactionStore.ts`, `ResultsBoard.tsx` e as 7 salas da Battle Tower (`battleTowerScripts.ts`, `BattleTowerProps3D.tsx`).
  - **Rodar validação final:** `npm run lint`, `npm test`, `npm run build` e `npm run e2e`, além de conferência visual e auditiva no Chrome em `http://localhost:4200`.

---

## Registro de alterações

- **Fase 6 (Task 6.2 — E2E no Chrome):**
  - Portas externas sólidas no `pokeemerald-expansion` (`MB_ANIMATED_DOOR` / `0x69`) possuem `blocked: true` + warp no tile da porta (`(72, 14)` na Battle Tower). Adicionado fallback em `src/player/Player.tsx` para acionar `warpTo` ao caminhar contra um tile de porta com warp suportado, sem tocar `wall-hit`.
  - No `BattleTowerLobby`, as 4 atendentes ficam nas aberturas entre os tiles `MB_COUNTER` (`(6,5)`, `(10,5)`, `(14,5)`, `(18,5)`), portanto a interação ocorre diretamente de `(6,6)`/`(14,6)` olhando `up` (enquanto `MB_COUNTER` permanece ativo para balcões fechados em interiores futuros).
  - Inicialização síncrona de `npcStore`/`playerStore` dentro de `worldStore.warpTo` (mantendo o init inicial no mount de `Player.tsx`) e rastreamento `visitedMaps` para eliminar race condition entre `useEffect([map])` e `onEnterHandler` em renderizações mais lentas.
