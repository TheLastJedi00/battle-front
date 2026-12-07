# Spec 028 — Correção da Leitura de Paredes e Estrutura 3D dos Interiores: tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** uma `feat/<fase>` por fase, a partir de `main`, consolidadas em `release/028-interior-structure-3d`.
- **Commits:** um por task, `<tipo>(interiors): <descrição>`, com o `[x]` da task marcado no mesmo commit.
- **TDD:** em toda task de lógica pura (`src/logic/`, `scripts/pokeemerald/`, builders de geometria), a suíte de testes é escrita **antes** da implementação.
- **Verificação de cada fase:** `npm run lint`, `npm test` e `npm run build` passam. A partir da Fase 2, rodar também `npm run map:import` para regerar `public/maps/interiors/`.
- **Lógica intacta:** nenhuma task altera `blocked`, `elevation`, `behaviors`, scripts, NPCs ou warps.

---

## Fase 1 — Classificador estrutural puro (`feat/interior-structure-classifier`)

- [x] **1.1 Tipos da estrutura de interiores**
  - **Alterar** `src/logic/types.ts`:
    - Adicionar `export type InteriorCellKind = 'floor' | 'wall' | 'counter' | 'furniture' | 'void'`.
    - Adicionar `export type FurnitureKind = 'table' | 'shelf' | 'machine' | 'pc' | 'plant' | 'statue' | 'pillar' | 'generic'`.
    - Adicionar `export const FURNITURE_DEFAULT_HEIGHT: Record<FurnitureKind, number>` com `table 0.6`, `shelf 1.6`, `machine 1.2`, `pc 1.0`, `plant 0.9`, `statue 1.4`, `pillar 2.4` e `generic 0.75`.
    - Adicionar `export type InteriorFurniture = { id: string; kind: FurnitureKind; height: number; cells: TilePos[]; minX: number; minY: number; maxX: number; maxY: number }`.
    - Adicionar `export type InteriorCounterSegment = { cells: TilePos[]; height: number }`.
    - Adicionar `export type InteriorStructure = { cellKinds: InteriorCellKind[]; wallHeights: number[]; counters: InteriorCounterSegment[]; furniture: InteriorFurniture[]; floorFillSlot: number }`.
    - Adicionar `export type InteriorStructureOverrides = { noBackWall?: boolean; wallRows?: number[]; wallCells?: TilePos[]; floorCells?: TilePos[]; receptionDesks?: TilePos[]; furniture?: { at: TilePos; kind: FurnitureKind; height?: number }[] }`.
    - Adicionar o campo opcional `structure?: InteriorStructure` em `MapData` e em `InteriorMapJson`, mantendo `version: 1`.

- [x] **1.2 Testes do classificador (TDD, antes da implementação)**
  - **Criar** `src/logic/interiorStructure.test.ts` com mapas sintéticos pequenos (helper `makeGrid(rows: string[])`, em que `#` é bloqueado, `.` é piso, `C` é `MB_COUNTER`, `0` é slot vazio e `W` é warp):
    - Linhas superiores 100% bloqueadas viram `wall` e `wallHeights[x]` é igual ao número de linhas.
    - Linha 0 livre mas inalcançável (layout do `battle-palace-lobby`) vira `wall`.
    - Sala sem nenhuma colisão + `wallRows: [0, 1, 2]` (layout do `battle-dome-battle-room`) vira `wall` só nessas linhas.
    - Parede interna: uma coluna bloqueada encostada na parede de fundo, com piso alcançável ao sul, vira `wall`.
    - Todo `MB_COUNTER` vira `counter`. `receptionDesks` vira `counter`. Células contínuas formam um único `InteriorCounterSegment`.
    - Blocos bloqueados soltos viram `furniture` agrupados por 4-vizinhança, com `kind`/`height` vindos de `overrides.furniture` ou os padrões (`generic`, `0.75`).
    - Slot `0` e `voidSlots` viram `void` e não contam em `wallHeights`.
    - `floorCells` força `floor`. A prioridade é `void` → `counter` → `wall` → `furniture` → `floor`.
    - `floorFillSlot` é o slot mais frequente entre as células `floor` alcançáveis.
    - A função é pura: não muta `blocked`, `behaviors` nem `ground`.

- [x] **1.3 Implementar `classifyInteriorStructure`**
  - **Criar** `src/logic/interiorStructure.ts`:
    - `export function computeReachable(width, height, blocked, seeds: TilePos[]): boolean[]`: BFS em 4-vizinhança a partir de warps, spawn e posições de NPC (os tiles dos NPCs entram como semente, mas não como passáveis para atravessar).
    - `export function classifyInteriorStructure(input: { width; height; ground: number[]; blocked: boolean[]; behaviors: number[]; mbCounter: number; seeds: TilePos[]; voidSlots: number[]; overrides?: InteriorStructureOverrides }): InteriorStructure`, aplicando em ordem:
      1. `void` (slot `0` ou contido em `voidSlots`).
      2. `counter` (`MB_COUNTER` ou `receptionDesks`).
      3. `wall`: varredura por coluna de cima para baixo até a primeira célula alcançável, depois as paredes internas, e por fim `wallRows`/`wallCells`. Se `noBackWall` estiver ativo, a varredura de fundo é pulada.
      4. `furniture`: componentes conexos das células bloqueadas restantes.
      5. `floor`, aplicando `floorCells` no fim.
    - `wallHeights[x]` = número de células `wall` contínuas a partir do topo útil da coluna, ignorando `void`.
    - `counters` = segmentos 4-conexos de `counter` com `height: 0.9`.
  - **Como verificar:** `npx vitest run src/logic/interiorStructure.test.ts`.

- [x] **1.4 `parseInteriorMap` copia a estrutura**
  - **Alterar** `src/logic/interiorMap.test.ts` (antes): um JSON com `structure` gera `MapData.structure` como cópia profunda. Sem `structure`, o resultado é `undefined`. Comprimento de `cellKinds` diferente de `width*height` lança erro.
  - **Alterar** `src/logic/interiorMap.ts`: em `parseInteriorMap`, validar o comprimento e copiar `structure` (arrays e objetos clonados), como é feito hoje com `warps` e `npcs`.

---

## Fase 2 — Manifesto e extrator (`feat/interior-structure-extract`)

- [x] **2.1 Detecção de slots void no atlas (TDD)**
  - **Alterar** `scripts/pokeemerald/buildAtlas.ts`: exportar `detectVoidSlots(groundAtlasRgba: Uint8Array, atlas: { cols; rows; tilePx; paddingPx }): number[]`, que retorna os slots cujos pixels são todos transparentes ou todos pretos (`r,g,b ≤ 8`). Incluir também em `SingleMapAtlasResult` um campo `voidSlots`, preenchido por `buildSingleMapAtlas`.
  - **Criar/Alterar** o teste correspondente em `scripts/pokeemerald/buildAtlas.test.ts` (antes da implementação), com um atlas sintético de 3 slots (preto, transparente e colorido).

- [x] **2.2 Manifesto com os 47 interiores (TDD)**
  - **Criar** `scripts/pokeemerald/interiorStructureManifest.test.ts` (antes):
    - As chaves do manifesto são exatamente os 47 slugs de `INTERIOR_MAP_URLS` (derivados do nome do arquivo `.json`).
    - Toda coordenada de `wallCells`/`floorCells`/`receptionDesks`/`furniture.at` está dentro de `width×height` do layout correspondente. Ler `vendor/pokeemerald-expansion/data/layouts/layouts.json` com `skipIf` quando o vendor estiver ausente.
  - **Criar** `scripts/pokeemerald/interiorStructureManifest.ts`: `export const INTERIOR_STRUCTURE_MANIFEST: Record<string, InteriorStructureOverrides>`, com uma entrada para cada slug, mesmo que vazia (`{}`). Conteúdo mínimo obrigatório:
    - `battle-dome-battle-room`, `battle-tower-elevator`, `battle-pyramid-floor` e as demais salas sem colisão: `wallRows` com as linhas da arte de parede, conferidas no atlas.
    - `artisan-cave-b1f` (caverna aberta): `noBackWall: true`.
    - Lobbies de Pike, Arena, Palace, Pyramid e Dome, e demais salas com recepcionista atrás de mesa sem `MB_COUNTER`: `receptionDesks` com as células das mesas.
    - `furniture` com `kind`/`height` para estantes, PCs, máquinas, plantas, estátuas e pilares de cada mapa. Componentes sem entrada ficam `generic`.
  - **Como preencher:** gerar um relatório temporário em `scratchpad` com a grade de classificação automática de cada mapa (`#`/`.`/`C`/`F`/`W`) e conferir com o PNG do atlas. Esse relatório não é commitado.

- [x] **2.3 Extrator grava `structure` nos 47 JSONs**
  - **Alterar** `scripts/pokeemerald/extractInteriorMap.ts`: depois de `buildSingleMapAtlas`, montar as `seeds` (warps + `spec.defaultSpawn` + NPCs), chamar `classifyInteriorStructure` com `atlas.voidSlots` e `INTERIOR_STRUCTURE_MANIFEST[spec.slug]`, e gravar o resultado em `interiorJson.structure`. Registrar no `InteriorExtractSummary` as contagens `walls`, `counters` e `furniture`.
  - **Alterar** `scripts/import-battle-frontier.ts`: logar a tabela de contagens por mapa.
  - **Como verificar:** `npm run map:import` e os 47 arquivos de `public/maps/interiors/*.json` contêm `structure`.

- [x] **2.4 Integridade estrutural dos 47 interiores**
  - **Alterar** `src/logic/frontierIntegrity.test.ts`: novo `it('classifica a estrutura 3D dos 47 interiores sem alterar a lógica')` que, para cada JSON:
    - verifica que `structure` existe e que `cellKinds.length === width*height`;
    - exige `max(wallHeights) > 0`, exceto em mapas com `noBackWall`;
    - exige que nenhuma célula alcançável a partir dos warps seja `wall`/`counter`/`furniture`/`void`, exceto as forçadas por `wallRows`/`wallCells`;
    - exige que todo `MB_COUNTER` seja `counter`;
    - compara `blocked`, `elevation` e `behaviors` com `parseMapBin` do `map.bin` original (com `skipIf` sem vendor).

---

## Fase 3 — Paredes de fundo 3D e piso corrigido (`feat/interior-walls-3d`)

- [x] **3.1 Builders de geometria (TDD)**
  - **Criar** `src/world/interiors/interiorStructureGeometry.test.ts` (antes):
    - `buildInteriorFloorLayer(ground, structure)`: troca `wall`/`counter`/`furniture` por `floorFillSlot` e `void` por `0`.
    - `buildWallFacadeGeometry(layer, map, structure, offset)`: uma coluna com `wallHeights = 3` gera 3 quads verticais em `z = 3` (borda com o piso), de `y = 0..3`; a linha 2 fica na base e a linha 0 no topo; a normal aponta para `+z`; os UVs são os mesmos que `buildAtlasLayerGeometry` daria para o slot; colunas com altura 0 não geram vértices; paredes internas geram o quad na sua própria borda sul.
    - `buildWallCapGeometry(structure, width)`: tampa horizontal no topo de cada fachada.
  - **Criar** `src/world/interiors/interiorStructureGeometry.ts` com as três funções. Reutilizar o cálculo de UV extraindo de `src/world/atlasGeometry.ts` um helper exportado `slotUv(slot, atlas)` (**alterar** `atlasGeometry.ts` sem mudar o comportamento atual).

- [x] **3.2 Piso interior sem arte duplicada**
  - **Alterar** `src/world/Ground.tsx`: quando `map.kind === 'interior' && map.structure`, gerar `flatFallback` a partir de `buildInteriorFloorLayer(map.ground, map.structure)` em vez de `map.ground`. Sem `structure`, o comportamento atual não muda.
  - **Alterar** `src/world/OverheadLayer.tsx`: em interiores com `structure`, omitir os quads `overhead` das células `wall`/`counter`/`furniture`, que passam a ser desenhados nas faces 3D.

- [x] **3.3 `InteriorWalls3D`**
  - **Criar** `src/world/interiors/InteriorWalls3D.tsx`: usa `useAnimatedAtlasTexture` (mesmo atlas e modo `'original'` do `Ground`) para os atlas `ground` e `overhead`. Monta 2 meshes de fachada (ground e overhead a `+0.01` em `z`, `transparent`, `alphaTest 0.5`) e 1 mesh da tampa (`#1b2433`). Usa `useMemo` sobre `map.structure`, faz `dispose` no unmount, e as fachadas usam `receiveShadow`.

- [x] **3.4 `InteriorScene` com fachadas e parede procedural recuada**
  - **Alterar** `src/world/interiors/InteriorScene.tsx`:
    - Com `map.structure`: montar `<InteriorWalls3D map={map} />`. Mover a parede norte procedural para `z = -wallThickness / 2 - 0.02`, com altura `max(wallHeights) + 0.4`, e alinhar a moldura ao novo topo. As paredes oeste e leste continuam como hoje.
    - Sem `structure`: manter o comportamento atual.
  - **Como verificar:** `npm run dev`. No Lounge 4, Palace Lobby e Dome Battle Room, a arte de parede aparece em pé e o piso não tem mais desenho de parede.

---

## Fase 4 — Balcões 3D unificados (`feat/interior-counters-3d`)

- [x] **4.1 Builder de blocos de balcão (TDD)**
  - **Alterar** `src/world/interiors/interiorStructureGeometry.test.ts` (antes): `buildBlockGeometry(cellsBySegment, map, height)`:
    - um segmento de 3 células gera a face superior em `y = height` com os UVs dos slots originais, a face frontal (sul) com os UVs da linha mais ao sul esticados na altura, e laterais/fundo com um grupo de material separado (`groups[1]`);
    - células com vizinho do mesmo segmento não geram face lateral interna.
  - **Alterar** `src/world/interiors/interiorStructureGeometry.ts`: implementar `buildBlockGeometry`, reutilizado pelos balcões e pelos móveis.

- [x] **4.2 `InteriorCounters3D` com paleta por facility**
  - **Criar** `src/world/interiors/InteriorCounters3D.tsx`: recebe `map` e `palette: { trim: string; side: string }`. O material 0 usa o atlas `ground` e o material 1 usa a cor `side`. Adiciona um friso de acabamento (`trim`) de 0.04 de altura no topo de cada segmento.
  - **Alterar** `src/world/interiors/InteriorScene.tsx`: adicionar `COUNTER_PALETTES` por facility (Tower mármore/dourado, Dome, Factory, Exchange, Reception Gate, Mart azul, Pokémon Center vermelho/branco e padrão) e montar `<InteriorCounters3D />` quando `structure.counters.length > 0`.

- [x] **4.3 Remover balcões duplicados das Specs 007–027**
  - **Alterar** `src/world/interiors/BattleTowerProps3D.tsx`: remover `CounterBlock` e o `useMemo` de `counterTiles`.
  - **Alterar** `src/world/interiors/BattleDomeProps3D.tsx`: remover `DomeCounterBlock` e `counterTiles`.
  - **Alterar** `src/world/interiors/ExchangeProps3D.tsx` e `src/world/interiors/ReceptionGateProps3D.tsx`: remover os blocos de `counterTiles`, mantendo as demais peças.
  - **Alterar** `src/world/interiors/PokeMartProps3D.tsx`: remover o balcão em L de coordenadas fixas.
  - **Alterar** `src/world/interiors/PokemonCenterProps3D.tsx`: remover o balcão de cura 1F e os balcões do Cable Club 2F em coordenadas fixas, mantendo a máquina de cura e os divisores de vidro se não forem `furniture`.
  - **Como verificar:** no Chrome, Tower Lobby, Factory Lobby (agora com balcões), Exchange, Reception Gate, Mart e Pokémon Center 1F/2F. A interação pelo balcão (`MB_COUNTER`) continua alcançando a recepcionista.

---

## Fase 5 — Móveis 3D (`feat/interior-furniture-3d`)

- [x] **5.1 `InteriorFurniture3D`**
  - **Criar** `src/world/interiors/InteriorFurniture3D.tsx`: agrupa `structure.furniture` por `height` e gera um `buildBlockGeometry` mesclado por grupo, com o material 0 no atlas `ground` e o material 1 na cor média do atlas. A arte `overhead` das células do móvel é aplicada numa segunda face frontal a `+0.01`. Usa `castShadow` e `receiveShadow`.
  - **Alterar** `src/world/interiors/InteriorScene.tsx`: montar `<InteriorFurniture3D map={map} />` quando `structure.furniture.length > 0`.

- [x] **5.2 Altura segura para a câmera 3/4**
  - **Alterar** `src/world/interiors/interiorStructureGeometry.test.ts` (antes): móveis e paredes internas cuja célula imediatamente ao sul é alcançável têm a altura limitada a `1.2` por `clampOccludingHeight(structure, reachable)`.
  - **Alterar** `src/world/interiors/interiorStructureGeometry.ts`: implementar `clampOccludingHeight` e aplicá-la em `InteriorWalls3D` (só paredes internas) e em `InteriorFurniture3D`.

- [x] **5.3 Auditoria dos 15 `*Props3D.tsx`**
  - **Alterar** os arquivos `BattleTowerProps3D`, `BattleDomeProps3D`, `BattlePyramidProps3D`, `BattlePikeProps3D`, `BattleFactoryProps3D`, `BattlePalaceProps3D`, `BattleArenaProps3D`, `ExchangeProps3D`, `ReceptionGateProps3D`, `RankingHallProps3D`, `ScottsHouseProps3D`, `ArtisanCaveProps3D`, `PokemonCenterProps3D`, `PokeMartProps3D` e `LoungeProps3D` em `src/world/interiors/`:
    - Remover toda peça posicionada sobre células `wall` ou `furniture` que duplique a arte original. Exemplos: as estantes e o quadro norte de `LoungeProps3D` em `z = 1.2`/`0.35`, e as `DojoBeam` em `(1,1)` de `BattleArenaProps3D`.
    - Manter iluminação, banners presos na fachada (reposicionados para `z = max(wallHeights)` + 0.02), partículas e peças sem equivalente no mapa.
    - Registrar no "Registro de alterações" deste arquivo cada peça removida ou mantida, por arquivo.

---

## Fase 6 — Validação no Chrome, documentação e release (`feat/interior-structure-e2e`)

- [x] **6.1 Hook de debug e E2E**
  - **Alterar** `src/world/interiors/InteriorScene.tsx`: em `import.meta.env.DEV` ou com `VITE_E2E`, expor `window.__interiorStructure = { mapId, wallColumns, counterSegments, furnitureCount, facadeQuads }`, atualizado a cada troca de mapa.
  - **Criar** `e2e/interior-structure-3d.spec.ts`: para um mapa de cada facility (Tower Lobby, Dome Battle Room, Pyramid Lobby, Pike Lobby, Factory Lobby, Palace Lobby, Arena Lobby, Exchange, Reception Gate, Ranking Hall, Scott's House, Artisan Cave 1F, Pokémon Center 1F, Mart e Lounge 4), entrar pela porta externa e verificar:
    - `wallColumns > 0` (exceto `noBackWall`);
    - `counterSegments` > 0 nos 7 mapas com `MB_COUNTER` e nos lobbies com `receptionDesks`;
    - `furnitureCount` igual ao valor do JSON;
    - ausência de erros no console;
    - um screenshot por mapa em `test-results/`.
  - **Como verificar:** `npm run e2e`, incluindo os 23 E2E existentes sem regressão.

- [x] **6.2 Documentação e release**
  - **Alterar** `CLAUDE.md`: descrever `interiorStructure.ts`, `interiorStructureManifest.ts`, o campo `structure` e os componentes `InteriorWalls3D`/`InteriorCounters3D`/`InteriorFurniture3D` na seção de arquitetura.
  - Fazer merge das 6 branches `feat/*` em `release/028-interior-structure-3d`, rodar `npm run lint`, `npm test`, `npm run build` e `npm run e2e`, subir em `localhost:4200` e testar no Chrome os 47 interiores (entrar e sair de cada um).
  - Abrir o PR contra `main`, com as decisões tomadas listadas no topo.

---

## Registro de alterações

- **Antes da Fase 1 (Task):** no `context.md`, `floorFillMetatile` foi renomeado para `floorFillSlot` e `voidMetatiles` para `voidSlots`. Motivo: `MapData.ground` guarda índices de slot do atlas por mapa, não IDs de metatile do GBA. A detecção de void passou a considerar o slot `0` (vazio) além dos pixels pretos ou transparentes.
- **Antes da Fase 1 (Task):** adicionado o campo `noBackWall` em `InteriorStructureOverrides` para mapas abertos sem parede de fundo (`artisan-cave-b1f`), coerente com a exceção já prevista no teste de integridade do `context.md`.
- **Execução (base das branches):** `main` ainda não contém as Specs 005–027 (último merge na `main` é a Spec 004). As branches `feat/*` da Spec 028 partem de `release/027-lounges-4-8-9`, e o PR contra `main` inclui as specs anteriores ainda não mescladas.
- **Task 2.2 (classificador):** a análise visual dos 47 atlas mostrou que a varredura "bloqueado ou inalcançável" passa do limite em mapas com piso elevado bloqueado (ex.: palco de madeira do Arena Lobby, linhas 3–7). Foram adicionados a `InteriorStructureOverrides` (`types.ts`) e a `classifyInteriorStructure`, com testes:
  - `backWallHeight`: limita a parede de fundo por coluna. Com limite, paredes internas não descem a partir da parede de fundo; as células restantes viram `furniture`.
  - `flatFurniture`: as células bloqueadas restantes ficam como piso plano (`battle-pyramid-top`, céu e pirâmide em degraus).
  - `wallRows`/`wallCells` passam a ser aplicados **antes** da varredura, que continua abaixo deles (Palace Lobby).
  - `receptionDesks` só se aplica a células bloqueadas, para nunca cobrir piso andável.
- **Task 2.2 (detecção de void):** `buildSingleMapAtlas` passou a usar `computeInteriorVoidSlots`: o slot só é void se o ground estiver vazio ou preto **e** o overhead também estiver vazio. A arte da `battle-pyramid-top` fica toda no overhead.
- **Task 2.2 (teste do manifesto):** os limites das coordenadas são validados contra os JSONs gerados em `public/maps/interiors/` (mesma fonte de `INTERIOR_MAP_URLS`), e não contra `layouts.json` do vendor.
- **Task 2.4:** o teste compara `blocked` e `elevation` com o `map.bin` original. `behaviors` não é comparado com o vendor, porque exigiria decodificar os tilesets dentro do teste; ele continua coberto pelo teste existente de `MB_COUNTER` e pelo fato de a Spec 028 não alterar `buildSingleMapAtlas.behaviors`.
- **Task 3.4 (adicionado):** NPCs posicionados em células `wall` ficavam escondidos atrás da fachada vertical (ex.: plateia da `battle-dome-battle-room` nas linhas 1–2). Foram criados `projectOntoFacade` + `FACADE_SPRITE_OFFSET` em `src/logic/interiorStructure.ts` (com teste), e `src/world/Npcs.tsx` passou a desenhar esses NPCs no plano da fachada, elevados conforme a linha. O jogador nunca fica em célula `wall` (células alcançáveis são `floor`), então `Player.tsx` não mudou.
- **Task 4.2:** a renderização dos blocos ficou num componente compartilhado `src/world/interiors/InteriorBlocks3D.tsx`, usado por `InteriorCounters3D` e `InteriorFurniture3D` (geometria texturizada + overlay overhead), para evitar duplicação.
- **Task 4.3:** `ExchangeProps3D.tsx` e `ReceptionGateProps3D.tsx` só continham os balcões duplicados. Foram **removidos**, junto com as montagens em `InteriorScene.tsx`, em vez de ficarem como componentes vazios. Com isso, a auditoria da Task 5.3 cobre 13 arquivos `*Props3D.tsx`, e não 15.
- **Task 5.2:** o limite de altura considera piso imediatamente ao **norte** do móvel, e não ao sul como estava no plano. Com a câmera 3/4 olhando do sul, o bloco esconde o que está atrás dele (norte); o que está ao sul fica sempre à frente. O limite **não** é aplicado às fachadas de parede, porque atrás delas só há células `wall` (nunca andáveis) e reduzi-las cortaria a arte original.
- **Task 5.1:** a cor das laterais dos móveis usa a mesma `side` da paleta da facility (`COUNTER_PALETTES`), e não a cor média do atlas. Isso evita decodificar a imagem no runtime e mantém balcões e móveis da mesma sala coerentes.
- **Task 5.3 (auditoria dos props, por arquivo):** cada prop manual foi cruzado com `structure.cellKinds` da sua célula. Saiu tudo o que estava sobre `wall`/`furniture`, já desenhado pela arte original; ficou o que está sobre `floor` e a iluminação.
  - `BattleTowerProps3D`: **removidos** `ElevatorPortalFrame` (todas as salas, linha 0 = parede), a faixa de luz do elevador, os pilares dos corredores (linha 0) e os 2 `ArenaBeaconPillar` da linha 1 das battle rooms. **Mantidos** os pilares do Lobby e do Multi Partner Room e os beacons da linha 7.
  - `BattleDomeProps3D`: **removidos** os pilares da linha 3 e o placar do Lobby, todos os pilares do Corridor, o pilar `(1,1)` da Pre-Battle Room, a arquibancada e os pilares da linha 3 da Battle Room. **Mantidos** os pilares da linha 12 do Lobby, o pilar `(7,1)`, os holofotes da linha 8 e a luz da Battle Room.
  - `BattlePyramidProps3D`: **removidos** do Lobby os pilares da linha 3, o pilar `(13,10)` e os 2 braseiros (furniture). **Mantidos** o pilar `(1,10)`, os props do Floor e do Top (todos em `floor`) e a lanterna.
  - `BattlePikeProps3D`: **removidos** os 3 `PikeCurtainArch` (cortinas originais na parede) e os pilares genéricos das demais salas (parede). **Mantidos** os 2 pilares da Three Path Room.
  - `BattleFactoryProps3D`: **removidas** as cápsulas das linhas 1–2 (parede). **Mantidas** as 2 cápsulas da linha 9 da Battle Room.
  - `BattlePalaceProps3D`: **removidos** pilares e lanternas do Lobby e do Corridor (parede). **Mantidos** os da Battle Room (`floor`).
  - `BattleArenaProps3D`, `PokeMartProps3D` e `RankingHallProps3D`: **arquivos removidos**. Vigas e banner do Arena, gôndola/estantes/balcão do Mart e placas do Ranking Hall estavam todos sobre `wall`/`furniture`.
  - `ScottsHouseProps3D` e `LoungeProps3D`: **removidos** estante, TV, cômoda, quadro e vasos. **Mantida** só a iluminação.
  - `PokemonCenterProps3D`: **removidos** a caixa da máquina de cura e o terminal PC (furniture/parede). **Mantidas** as 6 Poké Balls emissivas e a luz de cura, agora apoiadas no topo do móvel extrudado (`MACHINE_TOP = 0.75`), e o corrimão da escada rolante.
  - `ArtisanCaveProps3D`: **mantido** sem alterações. As estalagmites são decorativas sobre a rocha extrudada e não duplicam arte.
- **Task 6.1:** o E2E entra em cada sala por `window.__game.warpTo` (hook de debug já usado nos E2E anteriores) em vez de caminhar até cada porta externa; entrar e sair pelas portas já é coberto pelos 23 E2E das Specs 007–027. O hook `window.__interiorStructure` só existe em `import.meta.env.DEV`, que é o modo do servidor do Playwright (`npm run dev`), e a flag `VITE_E2E` não foi necessária.
- **Task 6.2 (validação):** `npm run lint`, `npm test` (63 arquivos, 240 testes) e `npm run build` passam. Resultado do `npm run e2e` completo: 22 passaram e 5 falharam.
  - `battle-frontier.spec.ts:232` falha **também na base `release/027`**. É uma asserção antiga (`trackCount` 8, mas o projeto tem 15 BGMs desde a Spec 006+) e está fora do escopo.
  - `battle-factory`, `battle-tower` (2 testes) e `battle-pike` falharam na suíte completa sempre na **etapa externa** (seta para cima na porta da ilha, `transitioning` nunca `true`), que a Spec 028 não altera. Rodados de novo isolados no branch da spec: Factory e Tower passaram (4/4), e a Pike passou 2/2 com `--repeat-each=2`. É instabilidade de foco/timing do teclado na ilha sob carga, não regressão.
  - O novo `e2e/interior-structure-3d.spec.ts` passou.
- **Task 6.2 (PR):** o merge das 6 branches `feat/*` em `release/028-interior-structure-3d` foi feito localmente. O push e o PR contra `main` aguardam a confirmação do usuário: a `main` ainda não tem as Specs 005–027, então o PR levaria todas elas junto.
