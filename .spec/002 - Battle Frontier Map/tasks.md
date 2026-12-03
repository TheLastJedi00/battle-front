# Spec 002 — Mapa da Battle Frontier: tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** cada fase tem sua branch `feat/<fase>`. Cada fase sai da anterior; a Fase 1 sai da branch consolidada com a Spec 001 (`main` após merge da `release/001-mvp`, ou diretamente de `release/001-mvp` se ainda aberta).
- **Commits:** um commit por task, no formato `<tipo>(<escopo>): <descrição>`, com tipo `feat`, `test`, `chore` ou `docs`. Exemplo: `test(pokeemerald): parser de paletas JASC-PAL`.
- **Checkbox:** marcar `[x]` logo depois de concluir a task, no mesmo commit.
- **TDD:** todos os decodificadores binários (`src/logic/pokeemerald/`), regras de grid/elevação/ledges (`src/logic/`), parsers e stores têm os testes escritos e commitados **antes** da implementação, em tasks separadas.
- **Alterações:** qualquer desvio desta lista vai para o [Registro de alterações](#registro-de-alterações), para a fase afetada e para o PR.
- **Coordenadas:**
  - 1 metatile do GBA = 16×16 px = 1 unidade de mundo;
  - o tile `(x, y)` do mapa corresponde a `(x + 0.5, 0, y + 0.5)` no mundo;
  - `+y` do mapa vira `+z` do mundo ("para baixo" na tela).

## Decisões tomadas nas tasks

| # | Decisão | Motivo |
|---|---------|--------|
| T1 | Os decodificadores binários puros ficam em `src/logic/pokeemerald/` (TypeScript puro) e são reutilizados diretamente pelo CLI Node (`scripts/import-battle-frontier.ts` executado via `tsx`). | Permite testar 100% da decodificação com Vitest em TypeScript estrito sem duplicar lógica entre `scripts/` e `src/`. |
| T2 | O importador gera `public/maps/battle-frontier/frontier.json` (formato dedicado da Battle Frontier), mantendo `parseTiledMap` e `public/maps/hub.json` intactos. | Preserva toda a suíte de testes da Spec 001 sem quebrar retrocompatibilidade e permite representar `overhead`, `elevation`, `behaviors`, `warps`, `npcs`, `animations` e `elevatedObjects` de forma limpa. |
| T3 | O importador deduplica os metatiles usados em `OutsideWest` + `OutsideEast` em dois atlases PNG com padding de 1 px por tile (`ground-atlas.png` e `overhead-atlas.png`). | Evita *texture bleeding* em WebGL e reduz o terreno da ilha inteira (~120×70 tiles) a 1 draw call por camada com `BufferGeometry` indexada. |
| T4 | Animações de tiles (água, flores, bandeiras) atualizam as regiões correspondentes em um `CanvasTexture` backing do `ground-atlas` no `useFrame` (~266 ms por frame). | Atualiza centenas de tiles animados simultaneamente sem reconstruir `BufferGeometry` nem aumentar draw calls. |
| T5 | Os novos campos em `MapData` (`tileSize`, `overhead`, `elevation`, `behaviors`, `warps`, `npcs`, `atlas`, `elevatedObjects`) são opcionais. | Todos os testes e fixtures de `MapData` da Spec 001 continuam passando sem alteração. |
| T6 | O extrator de sprites converte o layout GBA de `object_events` (`down`, `up`, `left` + espelhamento para `right`) para sheets RGBA padronizados de **3 cols × 4 rows** (`48×128` px, 16×32 por frame). | Reaproveita diretamente o `frameFor()` de `src/logic/spriteFrames.ts` e o sistema de UV offset do `Player.tsx`. |
| T7 | Na Etapa 2 (elevação 2.5D), um manifesto declarativo (`scripts/pokeemerald/elevatedObjects.ts`) define as construções e árvores elevadas, recortando suas fachadas diretamente dos metatiles reais do decomp e substituindo o fundo pelo tile de chão base. | Garante recorte limpo e determinístico das fachadas reais do GBA, sem heurísticas frágeis por cor de pixel. |
| T8 | Testes unitários dos decodificadores usam fixtures binárias sintéticas inline; o teste de integridade `frontierIntegrity.test.ts` valida o `frontier.json` gerado após `npm run map:import` (fazendo `skip` amigável se o import ainda não tiver sido executado em ambientes sem rede). | Mantém `npm test` rápido e offline-first, enquanto valida a Battle Frontier real sempre que importada. |

---

## Fase 1 — Infraestrutura de importação e decodificadores GBA com TDD (`feat/frontier-decoders`)

- [x] **1.1 Configurar `.gitignore`, dependências de importação e scripts npm**
  - **Alterar** `.gitignore`: adicionar:
    - `vendor/`
    - `public/maps/battle-frontier/`
    - `public/sprites/pokeemerald/`
  - **Alterar** `package.json`:
    - rodar `npm i -D fast-png tsx`;
    - adicionar o script `"map:import": "tsx scripts/import-battle-frontier.ts"`.
  - **Como verificar:** `npm run lint` e `npm test` continuam passando sem erro.

- [x] **1.2 Testes do parser `JASC-PAL` e leitura de PNG 4bpp (falhando)**
  - **Criar** `src/logic/pokeemerald/palette.test.ts`. Testar que:
    - `parseJascPal(text)` lê cabeçalho `JASC-PAL`, versão `0100`, contagem `16` e devolve 16 entradas `[r, g, b]`;
    - lança erro se o cabeçalho não for `JASC-PAL` ou se faltarem cores;
    - `decodeIndexed4bppTile(indices, width, height, tileIndex, palette, { flipH, flipV, transparentZero })`:
      - extrai o sub-tile 8×8 correto de uma grade de 16 sub-tiles de largura (`128 px`);
      - aplica `flipH` e `flipV` corretamente;
      - torna índice `0` com `alpha = 0` quando `transparentZero: true`, e opaco (`alpha = 255`) quando `false`.

- [x] **1.3 Implementar parser `JASC-PAL` e decodificador 4bpp**
  - **Criar** `src/logic/pokeemerald/palette.ts`:
    - exportar `type RgbColor = [number, number, number]` e `type Palette16 = RgbColor[]`;
    - exportar `parseJascPal(text: string): Palette16`;
    - exportar `decodeIndexedPng(bytes: Uint8Array): { width: number; height: number; indices: Uint8Array }` usando `decode` do `fast-png` (suportando tanto PNG indexado quanto fallback por mapeamento de paleta quando necessário);
    - exportar `blitSubTile8x8(src, tileIndex, palette, dstRgba, dstWidth, dstX, dstY, opts)` com suporte a `flipH`, `flipV` e `transparentZero`.
  - **Como verificar:** os testes da 1.2 passam.

- [x] **1.4 Testes dos decodificadores de `metatiles.bin`, `metatile_attributes.bin` e `map.bin` (falhando)**
  - **Criar** `src/logic/pokeemerald/metatiles.test.ts` com buffers binários sintéticos (`Uint8Array` little-endian). Testar que:
    - `parseMetatiles(bytes, layersPerMetatile)` extrai corretamente `tileIndex` (bits `0–9`), `flipH` (bit `10`), `flipV` (bit `11`) e `paletteId` (bits `12–14`) para dual-layer (8 sub-tiles) e triple-layer (12 sub-tiles);
    - `parseMetatileAttributes(bytes, metatileCount)` detecta automaticamente formato 16-bit (`bytes.length === metatileCount * 2`) e 32-bit (`bytes.length === metatileCount * 4`), retornando `{ behavior, layerType }` (`0 = Normal`, `1 = Covered`, `2 = Split`);
    - `parseMapBin(bytes, width, height)` decodifica cada `uint16` em `{ metatileId, collision, elevation }` (bits `0–9`, `10–11`, `12–15`) e lança erro se `bytes.length !== width * height * 2`;
    - `parseBehaviorsHeader(cHeaderText)` extrai um mapa `Record<string, number>` de `#define MB_* 0x..` a partir de `metatile_behaviors.h`.

- [x] **1.5 Implementar decodificadores de metatiles, atributos e `map.bin`**
  - **Criar** `src/logic/pokeemerald/metatiles.ts` com `parseMetatiles`, `parseMetatileAttributes`, `parseMapBin` e `parseBehaviorsHeader`, em TypeScript puro sem dependências externas.
  - **Como verificar:** os testes da 1.4 passam.

- [x] **1.6 Testes de costura (`stitch`) West + East e normalização de eventos (falhando)**
  - **Criar** `src/logic/pokeemerald/stitch.test.ts`. Testar que:
    - `stitchHorizontalMaps(west, east, eastOffsetY)` alinha dois mapas conectados horizontalmente (`west` à esquerda, `east` à direita deslocado em `eastOffsetY`):
      - calcula corretamente `width = west.width + east.width` e `height` cobrindo o intervalo vertical completo (inclusive quando `eastOffsetY` é negativo ou positivo);
      - preenche células fora da interseção com o padrão de borda (`border`) e marca essas células como bloqueadas (`collision = 1`);
      - diferencia `metatileId` dos tilesets secundários (`>= 0x200`) de West e East atribuindo um namespace/offset distinto para que não colidam no atlas unificado;
      - ajusta as coordenadas `(x, y)` de `warp_events` e `object_events` de ambos os mapas para o sistema global costurado.

- [x] **1.7 Implementar costura West + East**
  - **Criar** `src/logic/pokeemerald/stitch.ts` com `stitchHorizontalMaps`, normalização de IDs de metatile (`primary` `0..511`, `secondaryWest` `512..1023`, `secondaryEast` `1024..1535`), preenchimento de bordas e remapeamento de `warps` e `npcs`.
  - **Como verificar:** os testes da 1.6 passam (`npm test` + `npm run lint`).

---

## Fase 2 — CLI de importação da Battle Frontier (`feat/frontier-importer`)

- [x] **2.1 Helper para garantir o clone do `pokeemerald-expansion`**
  - **Criar** `scripts/pokeemerald/ensureRepo.ts`:
    - se `process.env.POKEEMERALD_DIR` estiver definido e existir, retorna esse caminho;
    - caso contrário, verifica `vendor/pokeemerald-expansion/`; se não existir, executa `git clone --depth 1 https://github.com/rh-hideout/pokeemerald-expansion.git vendor/pokeemerald-expansion` com log claro de progresso;
    - valida a presença de `data/layouts/layouts.json` e `data/maps/BattleFrontier_OutsideWest/map.json`, lançando erro descritivo se o caminho for inválido.

- [x] **2.2 Compositor de atlases PNG e extrator de animações de tiles**
  - **Criar** `scripts/pokeemerald/buildAtlas.ts`:
    - recebe o grid costurado + os 3 tilesets (`general`, `battle_frontier_outside_west`, `battle_frontier_outside_east`), cada um com `tiles.png`, `metatiles.bin`, `metatile_attributes.bin` e paletas `00.pal`–`12.pal`;
    - deduplica os `metatileId` efetivamente presentes no mapa costurado em um índice compacto `1..N`;
    - compõe cada metatile 16×16 em duas camadas conforme `layerType` (`Normal`: bottom no `ground`, top no `overhead`; `Covered`: bottom + top no `ground`; `Split`: bottom no `ground`, top no `overhead`);
    - grava `ground-atlas.png` e `overhead-atlas.png` com células de 16×16 + 1 px de padding (extrusão de borda de 1 px para zerar *texture bleeding*), codificados via `encode` do `fast-png`;
    - lê os frames de animação em `data/tilesets/primary/general/anim/` e `secondary/battle_frontier_outside_{west,east}/anim/` (água, flores, bandeiras), identifica quais metatiles do `ground-atlas` contêm sub-tiles animados, compõe os frames alternativos desses metatiles em `anim-atlas.png` e devolve os metadados `animations: AtlasAnimation[]` (`{ atlasIndex, frames: { x, y }[], intervalMs }`).

- [x] **2.3 Extrator de sprites do protagonista e NPCs**
  - **Criar** `scripts/pokeemerald/extractSprites.ts`:
    - localiza os spritesheets e paletas do protagonista (`brendan` e `may`) em `graphics/object_events/pics/people/` e de cada `graphics_id` (`OBJ_EVENT_GFX_*`) presente nos `object_events` de `BattleFrontier_OutsideWest` e `BattleFrontier_OutsideEast` (lendo o mapeamento de tabela em `src/data/object_events/object_event_graphics_info_pointers.h` / `object_event_graphics_info.h` / `object_event_pic_tables.h` ou mapa explícito de fallback);
    - aplica a paleta `.pal` com índice `0` transparente;
    - converte os frames GBA (`down`, `up`, `left` + espelhamento horizontal para `right`) para o layout padronizado `3 cols × 4 rows` (`48×128` px) e grava cada PNG em `public/sprites/pokeemerald/<key>.png`;
    - mapeia `movement_type` do `map.json` (ex.: `MOVEMENT_TYPE_FACE_DOWN`, `MOVEMENT_TYPE_LOOK_AROUND`, `MOVEMENT_TYPE_WANDER_AROUND`) para a direção inicial `facing: Direction`.

- [x] **2.4 CLI `import-battle-frontier.ts` e teste de integridade do mapa gerado**
  - **Criar** `scripts/import-battle-frontier.ts` (executado via `tsx`):
    - orquestra `ensureRepo` → leitura de `layouts.json`, `metatile_behaviors.h`, `BattleFrontier_OutsideWest` e `BattleFrontier_OutsideEast` → `stitchHorizontalMaps` → `buildAtlas` → `extractSprites`;
    - define o `spawn` no cais de chegada da Battle Frontier (posição livre logo na entrada do porto de `OutsideWest`);
    - grava `public/maps/battle-frontier/frontier.json` contendo: `version: 2`, `tileSize: 16`, `width`, `height`, `spawn`, `ground` (índices no atlas), `overhead` (índices no atlas), `blocked`, `elevation`, `behaviors`, `warps`, `npcs`, `atlas` (urls, dimensões, `tilePx`, `paddingPx`, `cols`, `animations`), `elevatedObjects: []`.
  - **Alterar** `package.json`: garantir que `"map:import": "tsx scripts/import-battle-frontier.ts"` aponta para o arquivo criado.
  - **Executar** `npm run map:import` para gerar `public/maps/battle-frontier/` e `public/sprites/pokeemerald/` localmente.
  - **Criar** `src/logic/frontierIntegrity.test.ts`: se `public/maps/battle-frontier/frontier.json` existir, valida com Vitest que:
    - dimensões são coerentes (`width > 80`, `height > 50`);
    - o `spawn` não está bloqueado;
    - existem warps registrados para as 7 instalações da Battle Frontier;
    - BFS respeitando `blocked` e `elevation` alcança tiles adjacentes às entradas principais em West e East a partir do `spawn`.
  - **Como verificar:** `npm run map:import` completa sem erros e `npm test` + `npm run lint` passam.

---

## Fase 3 — Lógica de grid: elevação, ledges e parser da Battle Frontier com TDD (`feat/frontier-grid-logic`)

- [x] **3.1 Estender tipos do domínio e constantes de behavior**
  - **Criar** `src/logic/behaviors.ts`: exportar constantes usadas em runtime (`MB_JUMP_EAST`, `MB_JUMP_WEST`, `MB_JUMP_NORTH`, `MB_JUMP_SOUTH` e helper `ledgeDirectionFor(behavior): Direction | null`).
  - **Alterar** `src/logic/types.ts` (de forma retrocompatível, todos os novos campos opcionais em `MapData`):
    - `type MoveKind = 'none' | 'walk' | 'jump'`
    - `type WarpPoint = { x: number; y: number; destMap: string; destWarpId: number }`
    - `type NpcPlacement = { id: string; x: number; y: number; elevation: number; spriteKey: string; facing: Direction }`
    - `type AtlasAnimation = { atlasIndex: number; frames: { x: number; y: number }[]; intervalMs: number }`
    - `type MapAtlasInfo = { groundUrl: string; overheadUrl: string; animUrl?: string; cols: number; rows: number; tilePx: number; paddingPx: number; animations: AtlasAnimation[] }`
    - `type ElevatedObject = { id: string; spriteUrl: string; x: number; y: number; w: number; h: number; heightTiles: number; windows?: { x: number; y: number; w: number; h: number }[] }`
    - ampliar `MapData` com `tileSize?: number`, `overhead?: number[]`, `elevation?: number[]`, `behaviors?: number[]`, `warps?: WarpPoint[]`, `npcs?: NpcPlacement[]`, `atlas?: MapAtlasInfo`, `elevatedObjects?: ElevatedObject[]`, `spawnElevation?: number`;
    - ampliar `PlayerGridState` com `elevation?: number`.

- [x] **3.2 Testes de elevação e ledges unidirecionais (falhando)**
  - **Alterar** `src/logic/grid.test.ts`: adicionar suítes testando:
    - `canTransitionElevation(fromElev, toElev)`: permite mesma elevação, permite transição entrando/saindo de `0` (escada/rampa) e permite passagem por elevação `15` (ponte/multi-nível); bloqueia salto direto entre `3` e `4`;
    - `tryMove` com `elevation`: impede andar para tile livre de elevação incompatível e atualiza `state.elevation` ao cruzar tile com `elevation !== 0` (mantendo a elevação atual quando pisa em `0` ou `15`, conforme GBA);
    - `tryMove` com ledges (`MB_JUMP_SOUTH`, `MB_JUMP_NORTH`, `MB_JUMP_EAST`, `MB_JUMP_WEST`):
      - andar na direção do ledge retorna `{ moved: true, kind: 'jump', state: { pos: doisTilesAFrente, facing: dir, elevation } }`;
      - tentar andar contra o ledge ou lateralmente retorna `{ moved: false, kind: 'none' }`;
      - se o tile de aterrissagem (2 tiles à frente) estiver bloqueado ou fora do mapa, não pula (`moved: false`).
    - todos os testes antigos da Spec 001 (sem `elevation`/`behaviors`) continuam passando.

- [x] **3.3 Implementar elevação e ledges em `src/logic/grid.ts`**
  - **Alterar** `src/logic/grid.ts`:
    - exportar `canTransitionElevation(fromElev: number, toElev: number): boolean`;
    - atualizar `tryMove(map, state, dir)` para retornar `{ moved: boolean; kind: MoveKind; state: PlayerGridState }`;
    - verificar primeiro se o tile adjacente possui behavior de ledge na direção `dir` (se sim, validar se o tile `pos + 2 * delta` está dentro do mapa e não bloqueado, retornando `kind: 'jump'`);
    - caso contrário, validar `isBlocked` e `canTransitionElevation` (quando `map.elevation` estiver presente).
  - **Como verificar:** todos os testes em `src/logic/grid.test.ts` passam.

- [x] **3.4 Testes do parser `parseFrontierMap` e atualização do `mapStore` (falhando)**
  - **Criar** `src/logic/frontierMap.test.ts`: com fixture sintética de `FrontierMapJson`, testar que `parseFrontierMap`:
    - valida `version === 2` e tamanho dos arrays (`width * height`);
    - popula `ground`, `overhead`, `blocked`, `elevation`, `behaviors`, `warps`, `npcs`, `atlas` e `elevatedObjects`;
    - marca as posições ocupadas por `npcs` como `blocked = true` para evitar que o jogador atravesse NPCs;
    - lança erro para JSON malformado.
  - **Alterar** `src/state/mapStore.test.ts`: adicionar teste validando que `useMapStore.getState().load('/maps/battle-frontier/frontier.json')` detecta `version === 2` e usa `parseFrontierMap`, mantendo suporte a mapas Tiled da Spec 001.

- [x] **3.5 Implementar `parseFrontierMap` e evoluir `mapStore`**
  - **Criar** `src/logic/frontierMap.ts`: exportar `FrontierMapJson`, `isFrontierMapJson(json)` e `parseFrontierMap(json)`.
  - **Alterar** `src/state/mapStore.ts`: em `load(url)`, usar `isFrontierMapJson(json) ? parseFrontierMap(json) : parseTiledMap(json)`.
  - **Como verificar:** `frontierMap.test.ts` e `mapStore.test.ts` passam.

- [x] **3.6 Evoluir `playerStore` com `moveKind` e `elevation` (TDD)**
  - **Alterar** `src/state/playerStore.test.ts`: adicionar testes cobrindo:
    - `init(spawn, elevation?)` inicializa `grid.elevation` e `moveKind = 'walk'`;
    - `step` sobre um ledge define `moveKind = 'jump'`, `from` na posição anterior e `grid.pos` dois tiles à frente;
    - `step` normal define `moveKind = 'walk'` e preserva a elevação atualizada.
  - **Alterar** `src/state/playerStore.ts`: adicionar `moveKind: 'walk' | 'jump'` ao estado e repassar `elevation` no `init` e `step`.
  - **Como verificar:** `npm test` + `npm run lint` passam.

---

## Fase 4 — Cena 3D Etapa 1: Mapa da Battle Frontier em atlas, overhead, animações e sombras móveis (`feat/frontier-scene-2d`)

- [x] **4.1 Gerador de `BufferGeometry` por atlas (teste antes)**
  - **Criar** `src/world/atlasGeometry.test.ts`. Testar que `buildAtlasLayerGeometry(layer, width, height, atlas, yHeight)`:
    - ignora tiles com índice `0` (vazios);
    - gera 4 vértices e 6 índices por tile preenchido;
    - posiciona cada quad de `1×1` no plano XZ correspondente ao tile `(x, y)` na altura `yHeight` com normal `(0, 1, 0)`;
    - calcula UVs corretos respeitando `cols`, `rows`, `tilePx` e `paddingPx` (considerando eixo V invertido do WebGL).
  - **Criar** `src/world/atlasGeometry.ts` implementando `buildAtlasLayerGeometry`.
  - **Como verificar:** `atlasGeometry.test.ts` passa.

- [x] **4.2 Evoluir `Ground.tsx` para atlas com animações de tiles do GBA**
  - **Alterar** `src/world/Ground.tsx`:
    - manter o comportamento legado (`InstancedMesh`) quando `!map.atlas`;
    - quando `map.atlas` estiver presente:
      - construir a geometria da camada `map.ground` com `buildAtlasLayerGeometry` (1 draw call para toda a ilha);
      - carregar `map.atlas.groundUrl` (e `animUrl` se houver) num `<canvas>` offscreen ligado a uma `THREE.CanvasTexture` com `NearestFilter`, `generateMipmaps = false` e `SRGBColorSpace`;
      - no `useFrame`, acompanhar `elapsedTime * 1000`; quando o frame de alguma entrada de `map.atlas.animations` mudar (ex.: água/flores/bandeiras a cada ~266 ms), copiar o retângulo do frame atual do `animUrl` para a célula correspondente no `<canvas>` (incluindo padding de 1 px) e marcar `texture.needsUpdate = true`;
      - descartar geometria e textura no unmount.

- [x] **4.3 Criar camada superior `OverheadLayer.tsx`**
  - **Criar** `src/world/OverheadLayer.tsx`:
    - se `!map.atlas || !map.overhead`, retorna `null`;
    - constrói a geometria de `map.overhead` via `buildAtlasLayerGeometry` em `y = 1.65` (acima da cabeça do jogador de 1×2 tiles, ajustado para projeção 3/4) — ou `y = 0.04` com `renderOrder` adequado para peças que passam sobre o personagem;
    - carrega `map.atlas.overheadUrl` com `NearestFilter` e `SRGBColorSpace`, usando `<meshStandardMaterial map={texture} alphaTest={0.5} transparent={false} />` com `castShadow` e `receiveShadow`.

- [x] **4.4 Câmera de sombra dinâmica acompanhando o jogador em `Lights.tsx`**
  - **Alterar** `src/scene/Lights.tsx`:
    - manter ref para a `directionalLight` e seu `target`;
    - no `useFrame`, calcular o centro de sombra ancorado em `playerVisual`, arredondado ao tamanho de um texel do shadow map (`texelSize = (2 * 25) / 2048`) para eliminar cintilação (*shadow swimming*);
    - posicionar `target` no ponto snappado `(snapX, 0, snapZ)` e a `directionalLight` em `(snapX + sx, sy, snapZ + sz)`, chamando `target.updateMatrixWorld()`.

- [x] **4.5 Carregar a Battle Frontier no `App.tsx` e `GameCanvas.tsx`**
  - **Alterar** `src/App.tsx`:
    - carregar `/maps/battle-frontier/frontier.json` por padrão (ou `import.meta.env.VITE_MAP_URL || '/maps/battle-frontier/frontier.json'`);
    - se falhar com 404, exibir mensagem orientando rodar `npm run map:import` no terminal.
  - **Alterar** `src/scene/GameCanvas.tsx`: renderizar `<OverheadLayer map={map} />`.
  - **Como verificar:** `npm run dev`, abrir `http://localhost:4200/` e confirmar que a Battle Frontier inteira (West + East) renderiza com água/flores/bandeiras animadas, camada `overhead` e sombras nítidas acompanhando o jogador.

---

## Fase 5 — Protagonista de Emerald, pulo em ledges e NPCs estáticos (`feat/frontier-characters`)

- [x] **5.1 Carregamento dinâmico de sprites importados em `assets.ts`**
  - **Alterar** `src/world/assets.ts`:
    - adicionar `loadExternalSpriteTexture(url: string, fallbackKey?: SpriteKey): THREE.Texture`, com cache por URL, `NearestFilter`, `generateMipmaps = false`, `SRGBColorSpace` e fallback para placeholder se falhar;
    - manter `loadSpriteTexture` e `SPRITES` intactos para compatibilidade.

- [x] **5.2 Protagonista original (Brendan/May) e arco de pulo em `Player.tsx`**
  - **Alterar** `src/env.d.ts`: adicionar `readonly VITE_PLAYER_SPRITE?: string` e `readonly VITE_MAP_URL?: string`.
  - **Alterar** `src/player/Player.tsx`:
    - carregar `/sprites/pokeemerald/${import.meta.env.VITE_PLAYER_SPRITE || 'brendan'}.png` (com fallback para placeholder `'player'`), clonando com `repeat = (1/3, 1/4)` e renderizando `<SpriteObject>` em `widthTiles={1}` e `heightTiles={2}` (proporção 16×32 do GBA);
    - passar `map.spawnElevation` ao chamar `init(map.spawn, map.spawnElevation)`;
    - quando `current.moveKind === 'jump'`:
      - usar duração `STEP_DURATION_MS * 1.8`;
      - aplicar arco vertical `y = Math.sin(Math.PI * t) * 0.75` na posição do sprite (mantendo `playerVisual.y = 0` para a câmera não chacoalhar verticalmente);
      - exibir uma pequena sombra circular no chão (`y = 0.02`, `circleGeometry`) sob o jogador durante o pulo.

- [x] **5.3 Renderização de NPCs estáticos (`Npcs.tsx`)**
  - **Criar** `src/world/Npcs.tsx`:
    - para cada NPC em `map.npcs ?? []`, carregar `/sprites/pokeemerald/${npc.spriteKey}.png` (clonando textura com `repeat = (1/3, 1/4)` e `offset` no frame parado da direção `npc.facing` via `frameFor(npc.facing, false, 0)`);
    - renderizar um `<SpriteObject>` de `1×2` tiles na posição `tileToWorld({ x: npc.x, y: npc.y })` com sombra recortada;
    - descartar clones de textura no unmount.
  - **Alterar** `src/scene/GameCanvas.tsx`: renderizar `<Npcs map={map} />`.

- [x] **5.4 Helpers de depuração para mapa grande (`exposeGameState.ts`)**
  - **Alterar** `src/debug/exposeGameState.ts` e `src/global.d.ts`:
    - adicionar `window.__game.teleport(x: number, y: number, elevation?: number): void` (apenas em DEV), que reposiciona `usePlayerStore` e `playerVisual` diretamente (útil para validar rapidamente ledges, escadas, Battle Tower e fronteira West↔East nos testes E2E e no Chrome).
  - **Como verificar:** `npm run lint`, `npm test` e `npm run build` passam; no navegador o protagonista Brendan anda, pula ledges e os NPCs aparecem parados bloqueando seus tiles.

---

## Fase 6 — Etapa 2: Elevação 2.5D de prédios e árvores + bloom nas janelas (`feat/frontier-25d`)

- [x] **6.1 Manifesto e extrator de fachadas 2.5D e janelas emissivas**
  - **Criar** `scripts/pokeemerald/elevatedObjects.ts`:
    - definir o manifesto declarativo das construções principais da Battle Frontier (Battle Tower, Battle Dome, Battle Palace, Battle Arena, Battle Factory, Battle Pike, Battle Pyramid, Pokémon Center, Poké Mart, Battle Lounge / Exchange Service) e dos clusters/modelos de árvores (palmeiras/pinheiros/árvores da ilha) com suas regiões de metatiles e janelas emissivas;
    - implementar `extractElevatedObjects(stitchedMap, tilesets, outSpritesDir)`:
      - compõe a imagem RGBA recortada (fundo transparente) de cada fachada/árvore a partir dos metatiles reais do decomp (mesclando camadas relevantes);
      - grava os PNGs em `public/sprites/pokeemerald/objects/<id>.png`;
      - limpa os metatiles elevados da camada `overhead` (e substitui a pegada na camada `ground` pelo tile de piso adjacente/base quando aplicável, evitando "prédio duplicado deitado no chão");
      - retorna `ElevatedObject[]` com `{ id, spriteUrl, x, y, w, h, heightTiles, windows }`.
  - **Criar** `scripts/pokeemerald/elevatedObjects.test.ts`: teste unitário (com mini-grid sintético) garantindo que o extrator gera dimensões corretas, limpa a camada `overhead` na pegada e retorna coordenadas válidas.

- [x] **6.2 Integrar extração 2.5D no importador e regenerar a Battle Frontier**
  - **Alterar** `scripts/import-battle-frontier.ts`: chamar `extractElevatedObjects` antes de gravar `frontier.json` e incluir o array `elevatedObjects` no JSON final.
  - **Executar** `npm run map:import` e validar que `frontierIntegrity.test.ts` continua passando.

- [x] **6.3 Renderizar `elevatedObjects` em `WorldObjects.tsx` com sombras recortadas e bloom**
  - **Alterar** `src/world/WorldObjects.tsx`:
    - renderizar `map.elevatedObjects` (quando presentes) como `<SpriteObject>` usando `loadExternalSpriteTexture(obj.spriteUrl)` posicionado em `footprintAnchor({ ...obj, id: 0, kind: 'building', variant: obj.id })`, com sombra projetada e recortada via `customDepthMaterial`;
    - para cada janela definida em `obj.windows`, renderizar o plano filho emissivo (`z = 0.01`, `meshBasicMaterial` com `toneMapped={false}` e cor `[2.5, 2.0, 1.2]`) para acionar o `Bloom`;
    - manter a renderização legada de `map.objects` para compatibilidade com `hub.json`.

- [x] **6.4 Calibrar iluminação, névoa, bloom e câmera para a Battle Frontier**
  - **Alterar** `src/scene/constants.ts`: ajustar `CAMERA_OFFSET`, `FOG_COLOR`, `FOG_DENSITY`, `BLOOM_DEFAULTS` e `DOF_DEFAULTS` para harmonizar com a paleta tropical/noturna da Battle Frontier e escala 16×16 px.
  - **Como verificar:** no Chrome (`http://localhost:4200/`), prédios e árvores projetam sombra recortada, janelas brilham com bloom, névoa e DoF mantêm nitidez no jogador e `r3f-perf` fica em ~60 fps.

---

## Fase 7 — Testes E2E e documentação (`feat/frontier-e2e`)

- [x] **7.1 Testes E2E da Battle Frontier no Chrome**
  - **Criar** `e2e/battle-frontier.spec.ts`:
    - **Console limpo:** abrir `/` e verificar zero `console.error` e zero `pageerror`;
    - **Carregamento e spawn:** confirmar que `window.__game.map()` carrega a Battle Frontier (`width > 80`, `npcs.length > 0`, `warps.length >= 7`) e o jogador inicia no spawn do cais;
    - **Movimento e colisão:** andar com setas e WASD, confirmar colisão contra água/bordas/NPCs;
    - **Costura West → East:** usar `window.__game.teleport` próximo à divisa West/East e atravessar andando para o lado East sem erro ou bloqueio indevido;
    - **Elevação e ledge:** posicionar acima de um ledge conhecido (`MB_JUMP_SOUTH`), pressionar `ArrowDown` e confirmar deslocamento de **2 tiles** (`y + 2`) e que tentar voltar (`ArrowUp`) é bloqueado;
    - **Regressão do motor de batalha:** `await window.__game.battleSmoke('pkmn')` começa com `'start'` e termina com `'end'`.
  - **Alterar** `e2e/explore.spec.ts` (ou consolidar): garantir que os testes E2E passam integralmente com a Battle Frontier como mapa padrão (`npm run e2e`).

- [x] **7.2 Atualizar documentação (`CLAUDE.md`, `AGENTS.md`, `.env.example`)**
  - **Alterar** `.env.example`: adicionar comentários opcionais para `POKEEMERALD_DIR` e `VITE_PLAYER_SPRITE=brendan`.
  - **Alterar** `CLAUDE.md` e `AGENTS.md`: documentar:
    - comando `npm run map:import` (clone raso em `vendor/pokeemerald-expansion/` + geração em `public/maps/battle-frontier/` e `public/sprites/pokeemerald/`);
    - decodificadores binários GBA em `src/logic/pokeemerald/`;
    - regras de elevação e pulo em ledges em `src/logic/grid.ts`;
    - renderização de atlas animado (`Ground.tsx`, `OverheadLayer.tsx`), NPCs (`Npcs.tsx`), fachadas 2.5D (`WorldObjects.tsx`) e câmera de sombra acompanhando `playerVisual`.

---

## Release (`release/002-battle-frontier`)

- [x] **R.1 Merge das fases e validação automatizada**
  - **Como:**
    1. `git checkout main && git checkout -b release/002-battle-frontier` (ou a partir da base da Fase 1 se `release/001-mvp` ainda não estiver na `main`).
    2. `git merge --no-ff` das branches `feat/frontier-decoders`, `feat/frontier-importer`, `feat/frontier-grid-logic`, `feat/frontier-scene-2d`, `feat/frontier-characters`, `feat/frontier-25d` e `feat/frontier-e2e`, nessa ordem.
    3. Rodar `npm run map:import`, `npm run lint`, `npm test`, `npm run build` e `npm run e2e`.

- [x] **R.2 Teste manual no Chrome (`http://localhost:4200`)**
  - Subir com `npm run dev` e conferir:
    - a ilha completa da Battle Frontier (West + East) carrega sem corte;
    - água, flores e bandeiras estão animadas;
    - camada `overhead` cobre o jogador corretamente ao passar atrás de arcos/árvores;
    - escadas/elevação funcionam e ledges pulam 2 tiles com arco visual e sombra;
    - Brendan (e May via `VITE_PLAYER_SPRITE=may`) anda e anima nas 4 direções;
    - NPCs originais estão posicionados e bloqueiam seus tiles;
    - prédios principais e árvores elevados em 2.5D projetam sombra recortada (acompanhando o jogador sem cintilar) e janelas brilham com bloom;
    - `r3f-perf` mantém ~60 fps e `await __game.battleSmoke('pkmn')` termina em `'end'` sem erros.
  - Registrar problemas encontrados como tasks novas na fase correspondente.

- [ ] **R.3 Abrir PR para a `main`**
  - Confirmar remote do GitHub com o usuário caso ainda não esteja configurado.
  - No topo do PR, listar as decisões 1 a 7 do `context.md`, T1 a T8 deste `tasks.md` e o [Registro de alterações](#registro-de-alterações).

---

## Registro de alterações

| Data | Fase/Task | Alteração | Motivo |
|------|-----------|-----------|--------|
| 2026-12-02 | Criação inicial | Definição das Fases 1 a 7 e Release da Spec 002 (Battle Frontier via `pokeemerald-expansion`). | Comando `Task` após fechamento do `context.md` com as decisões Q1–Q4. |
| 2026-12-03 | Fix (`fix.md`) | Removidos recortes verticais planos das construções (`elevatedObjects: []`) e adicionado sistema de relevo 3D do solo (`terrainRelief.ts`, `terrainGeometry.ts`, `terrainTextures.ts`, `GrassTufts.tsx`): água rebaixada, penhascos/rochas elevados com paredes verticais estratificadas, 4 degraus 3D em escadas, texturas pixel-art recriadas + normal maps Sobel e controles `Relevo 3D` no Leva (`blended`/`recreated`/`original`). | Feedback do usuário: construções recortadas ficaram estranhas; pedido de fix para testar relevo 3D real no solo, rochas, grama, escadas e construções com texturas recriadas próximas do Emerald. |
