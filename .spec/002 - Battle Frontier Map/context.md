# Spec 002 — Mapa da Battle Frontier (via `pokeemerald-expansion`)

## Contexto e relação com a Spec 001

Na Spec 001 construímos a base do motor 3D/2.5D (câmera fixa 3/4, movimentação em grid, colisão, pós-processamento, sprites com sombra recortada e base de batalhas com `@pkmn/sim`) usando um hub original de 40×30 tiles com placeholders.

Nesta spec, substituímos o hub placeholder pela **Battle Frontier de Pokémon Emerald**, importando diretamente os layouts binários, metatiles, paletas, animações de tiles, colisões, elevações, ledges e sprites de personagens do repositório **`rh-hideout/pokeemerald-expansion`** por meio de um pipeline automatizado de conversão.

## Decisões tomadas

| # | Decisão | Motivo |
|---|---------|--------|
| 1 | A fonte oficial dos dados, tiles e sprites da Battle Frontier será o repositório **`rh-hideout/pokeemerald-expansion`**. | Revisão das decisões 1 e 2 da Spec 001 a pedido do usuário: reproduzir fielmente o mapa da Battle Frontier usando os assets e dados originais do decomp. |
| 2 | Um script (`npm run map:import`) clona automaticamente (`--depth 1`) o `pokeemerald-expansion` em **`vendor/pokeemerald-expansion/`** (ignorado no `.gitignore`), aceitando também a variável opcional `POKEEMERALD_DIR` para reutilizar um clone existente. | Resposta do usuário (Q1). Evita duplicar centenas de MB no nosso git e garante reprodutibilidade em um único comando. |
| 3 | Os artefatos gerados em **`public/maps/battle-frontier/`** e **`public/sprites/pokeemerald/`** ficam **ignorados no `.gitignore`** e são gerados localmente com `npm run map:import`. | Resposta do usuário (Q4). Mantém o repositório limpo de assets proprietários extraídos, com regeneração determinística local. |
| 4 | Os mapas **`BattleFrontier_OutsideWest`** e **`BattleFrontier_OutsideEast`** serão costurados (`stitch`) num único mapa contínuo da ilha externa usando `connections` do próprio `map.json`. | No GBA a ilha externa é dividida em dois mapas por limite de tileset secundário; no browser/WebGL podemos percorrer a ilha inteira sem corte. |
| 5 | A renderização do terreno usará **Texture Atlas + geometria em batch/chunks** (em vez de um `InstancedMesh` por ID de tile como na Spec 001). | A Battle Frontier tem centenas de metatiles distintos; 1 mesh por ID explodiria os draw calls e derrubaria os 60 fps. |
| 6 | **Entrega visual 2.5D em duas etapas (Opção C):** primeiro entregar o mapa 100% fiel em 2D plano + camada `overhead`, e na fase final da mesma spec elevar prédios e árvores principais para planos verticais 2.5D com sombras recortadas e janelas emissivas (bloom). | Resposta do usuário (Q2). Reduz risco técnico: valida layout, colisão, elevação e animações antes do recorte 2.5D. |
| 7 | Incluir já nesta spec: **animações de tiles do GBA** (água, flores, bandeiras), **pulo em ledges** (barrancos unidirecionais) e **sprites originais do protagonista (Brendan/May) + NPCs estáticos** de `object_events`. | Resposta do usuário (Q3). Dá vida e fidelidade completa à exploração da Battle Frontier desde a Spec 002. |

## Objetivo

Importar o mapa externo completo da Battle Frontier (`BattleFrontier_OutsideWest` + `BattleFrontier_OutsideEast`) diretamente do `pokeemerald-expansion`, preservando com fidelidade:

- o layout exato de metatiles, paletas originais do GBA e animações de tiles (água, flores, bandeiras);
- as camadas de profundidade: chão + camada `overhead` (topos de árvores, arcos, pontes) e, na fase final, elevação 2.5D de fachadas/árvores com sombras recortadas e janelas emissivas (bloom);
- colisão real (`map.bin`), níveis de elevação (escadas, pontes, plataformas), pulo em ledges unidirecionais (`MB_JUMP_*`) e metadados de warps das 7 instalações;
- protagonista original de Emerald (Brendan/May) com animação de caminhada/pulo e NPCs estáticos posicionados a partir de `object_events` com bloqueio de tile;
- iluminação, sombras acompanhando o jogador, bloom, névoa, DoF e partículas funcionando em toda a extensão da ilha (~120×70 tiles).

## Escopo

### Incluído na Spec 002

- [ ] **Pipeline de obtenção e importação (`npm run map:import`):**
  - clona automaticamente `rh-hideout/pokeemerald-expansion` (`--depth 1`) em `vendor/pokeemerald-expansion/` caso ainda não exista (ou lê de `POKEEMERALD_DIR`);
  - lê `data/layouts/layouts.json`, `data/maps/BattleFrontier_Outside{West,East}/map.json`, `data/layouts/BattleFrontier_Outside{West,East}/{map.bin,border.bin}`;
  - lê tilesets `data/tilesets/primary/general/`, `data/tilesets/secondary/battle_frontier_outside_west/` e `data/tilesets/secondary/battle_frontier_outside_east/` (`tiles.png`, `metatiles.bin`, `metatile_attributes.bin`, `palettes/*.pal`, e frames em `anim/`);
  - lê sprites do protagonista (Brendan/May) e NPCs referenciados em `object_events` em `graphics/object_events/pics/people/` com suas paletas `.pal` correspondentes;
  - gera tudo em `public/maps/battle-frontier/` e `public/sprites/pokeemerald/` (ambos ignorados no `.gitignore`).
- [ ] **Decodificadores puros (TDD com Vitest):**
  - parser de paletas `JASC-PAL` (16 cores, índice 0 transparente em camadas superiores e sprites);
  - decodificador de `tiles.png` 4bpp (índices de paleta `0..15`), `metatiles.bin` (sub-tiles 8×8, flip H/V, índice de paleta, camadas inferior/superior) e `metatile_attributes.bin` (`behavior`, `layerType`);
  - decodificador de `map.bin` (`metatileId`, `collision`, `elevation`) e costura (`stitch`) de `OutsideWest` + `OutsideEast` alinhados via `connections`;
  - extrator de frames de animação de tiles (água, flores, bandeiras) e gerador de spritesheets RGBA (protagonista + NPCs).
- [ ] **Evolução da lógica de grid (`src/logic/`, TDD):**
  - suporte a tamanho de tile nativo **16×16 px** (ou `tileSize` configurável `16 | 32`);
  - suporte a **elevação** (`elevation`) no `MapData` e em `tryMove` (escadas, pontes, transição via elevação `0` e validação entre níveis conforme regras do GBA);
  - suporte a **ledges unidirecionais** (`MB_JUMP_SOUTH`, `MB_JUMP_NORTH`, `MB_JUMP_EAST`, `MB_JUMP_WEST`): ao andar na direção permitida sobre um ledge, o jogador salta 2 tiles (aterrissando além do barranco, desde que o destino não esteja bloqueado);
  - bloqueio de tiles ocupados por NPCs estáticos (`object_events`) e registro tipado de `warps` (portas das 7 instalações) no `MapData`.
- [ ] **Camada 3D — Etapa 1 (Mapa 100% fiel em 2D plano + overhead + animações):**
  - renderizador de terreno baseado em texture atlas + geometria em batch/chunks (~2–4 draw calls para toda a ilha);
  - camada `OverheadLayer` acima do jogador para topos de árvores, arcos e telhados (`layerType`);
  - animação de tiles do GBA (água, flores, bandeiras) atualizando regiões/frames do atlas no `useFrame` sem recriar geometria;
  - `DirectionalLight` com câmera de sombra acompanhando `playerVisual` (com snap em texels do shadow map para evitar *shadow swimming*);
  - protagonista com sprite original (Brendan ou May) + arco parabólico visual no pulo de ledges + renderização dos NPCs estáticos como `SpriteObject` com sombra recortada;
  - spawn inicial no cais/porto de chegada da Battle Frontier (posição original do S.S. Tidal).
- [ ] **Camada 3D — Etapa 2 (Elevação 2.5D de prédios e árvores):**
  - extração das fachadas das construções principais (Battle Tower, Dome, Palace, Arena, Factory, Pike, Pyramid, Pokémon Center, Mart, Lounge) e árvores em planos verticais (`SpriteObject`) com recorte alpha, projeção de sombra recortada e janelas emissivas para o `Bloom`;
  - limpeza dos metatiles elevados na camada horizontal para evitar duplicação visual no chão.
- [ ] **Testes e validação:**
  - testes unitários dos decodificadores binários, costura West+East, elevação, ledges e integridade do mapa gerado (BFS do spawn até a porta de cada uma das 7 instalações);
  - testes E2E no Chrome validando carregamento da Battle Frontier, movimento, colisão, travessia West→East, elevação/escadas, pulo em ledge, NPCs e ausência de erros no console.

### Fora da Spec 002

- Interiores das 7 instalações da Battle Frontier, Pokémon Center, Mart e Lounge (e transições de warp para interiores).
- Diálogos com NPCs e execução de event scripts/Poryscript do `pokeemerald`.
- Movimentação/patrulha de NPCs (nesta spec os NPCs são estáticos, virados na direção original do `movement_type` do `map.json`).
- Batalhas jogáveis (UI de batalha, menus, animações) — o motor `@pkmn/sim` da Spec 001 permanece pronto em segundo plano.
- Mecânicas avançadas de campo (Surf na água, bicicleta, pesca).

## Estrutura de dados do `pokeemerald-expansion`

### Arquivos lidos pelo importador

| Arquivo no `pokeemerald-expansion` | Conteúdo |
|------------------------------------|----------|
| `data/layouts/layouts.json` | Largura, altura, caminhos de `map.bin`/`border.bin` e tilesets primário/secundário |
| `data/maps/BattleFrontier_OutsideWest/map.json` | Conexão com `OutsideEast`, `warp_events`, `object_events` (NPCs), `bg_events` |
| `data/maps/BattleFrontier_OutsideEast/map.json` | Conexão com `OutsideWest`, `warp_events`, `object_events` (NPCs), `bg_events` |
| `data/layouts/BattleFrontier_Outside{West,East}/map.bin` | Grid 16-bit little-endian (`width × height × 2` bytes): bits `0–9` metatileId, `10–11` colisão, `12–15` elevação |
| `data/layouts/BattleFrontier_Outside{West,East}/border.bin` | Padrão de borda repetido fora dos limites do mapa |
| `data/tilesets/primary/general/` | Tileset primário (`tiles.png`, `metatiles.bin`, `metatile_attributes.bin`, `palettes/00.pal`–`05.pal`, `anim/`) — metatiles `0x000–0x1FF` |
| `data/tilesets/secondary/battle_frontier_outside_west/` | Tileset secundário Oeste (`tiles.png`, `metatiles.bin`, `metatile_attributes.bin`, `palettes/06.pal`–`12.pal`, `anim/`) — metatiles `0x200–0x3FF` |
| `data/tilesets/secondary/battle_frontier_outside_east/` | Tileset secundário Leste (`tiles.png`, `metatiles.bin`, `metatile_attributes.bin`, `palettes/06.pal`–`12.pal`, `anim/`) — metatiles `0x200–0x3FF` |
| `graphics/object_events/pics/people/` + `palettes/` | Spritesheets e paletas do protagonista (Brendan/May) e NPCs listados em `object_events` |
| `include/constants/metatile_behaviors.h` | Constantes `MB_*` (ex.: `MB_JUMP_EAST`, `MB_JUMP_WEST`, `MB_JUMP_NORTH`, `MB_JUMP_SOUTH`, `MB_WARP_DOOR`) |

### Detalhes do formato binário GBA

- **Metatile (16×16 px):** composto por 8 (dual-layer) ou 12 (triple-layer, conforme configuração do `pokeemerald-expansion`) sub-tiles de 8×8 px em `uint16` little-endian:
  - bits `0–9` (`0x03FF`): índice do sub-tile 8×8 em `tiles.png` (`0–511` primário, `512–1023` secundário);
  - bit `10` (`0x0400`): flip horizontal;
  - bit `11` (`0x0800`): flip vertical;
  - bits `12–14` (`0x7000`): índice de paleta (`0–12`; paletas `0–5` vêm do primário e `6–12` do secundário).
- **`metatile_attributes.bin`:** array de `uint16` ou `uint32` (detectado automaticamente pelo tamanho do arquivo dividido pelo número de metatiles) com `behavior` e `layerType` (`Normal`, `Covered`, `Split`).
- **Paletas (`.pal`):** texto formato `JASC-PAL` (16 linhas RGB); o índice `0` é transparente nas camadas superiores e sprites.
- **Elevação (`map.bin` bits `12–15`):** no GBA, elevação `0` atua como transição (permite mover entre níveis), elevação `15` permite passagem em múltiplos níveis (ex.: pontes sobre água/caminhos) e elevações normais (`1–14`) só conectam com a mesma elevação ou `0`.

## Impacto na arquitetura da Spec 001

```text
vendor/
  pokeemerald-expansion/          # clone --depth 1 (ignorado no .gitignore)
scripts/
  pokeemerald/                    # decodificadores puros (JASC-PAL, 4bpp, metatiles, map.bin, anims, stitcher, object sprites)
  import-battle-frontier.ts       # CLI (`npm run map:import`): garante clone e gera assets em public/
src/
  logic/
    types.ts                      # adiciona elevation, behaviors, ledges, warps, npcs, tileSize e camadas
    grid.ts                       # tryMove respeita elevação e suporta pulo de 2 tiles em ledges
    tiledMap.ts / frontierMap.ts  # parser do mapa exportado da Battle Frontier (com fallback para hub.json em testes)
  world/
    Ground.tsx                    # evolui para malha chunked/atlas com suporte a tiles animados
    OverheadLayer.tsx             # camada superior (topos de árvores, arcos, telhados)
    Npcs.tsx                      # NPCs estáticos de object_events como SpriteObject
    WorldObjects.tsx              # fachadas 2.5D de prédios/árvores elevadas + janelas emissivas (Etapa 2)
    assets.ts                     # carrega sprites importados (protagonista, NPCs, fachadas) com fallback placeholder
  player/
    Player.tsx                    # sprite original Brendan/May + animação parabólica de pulo em ledge
  scene/
    Lights.tsx                    # shadow camera acompanha playerVisual com snap em texels
public/
  maps/battle-frontier/           # JSON do mapa + atlases (ignorado no .gitignore, gerado por npm run map:import)
  sprites/pokeemerald/            # spritesheets RGBA do protagonista, NPCs e fachadas 2.5D (ignorado no .gitignore)
```

## Requisitos visuais e de performance

| Aspecto | Abordagem técnica |
|---------|-------------------|
| Resolução dos tiles | Nativo **16×16 px** do GBA mapeado para **1×1 unidade de mundo**, com `NearestFilter` e sem mipmaps. |
| Draw calls | Atlas de metatiles em `BufferGeometry` por camada/chunk, mantendo a ilha inteira (~120×70 tiles) em poucos draw calls a ~60 fps. |
| Animações de tiles | Atualização periódica de frames (água, flores, bandeiras) via sub-textura/canvas atlas ou shader UV swap, sincronizada ao ritmo do GBA (~16 frames = ~266 ms). |
| Sombras em mapa grande | `DirectionalLight` transladando com `playerVisual` com arredondamento ao texel do shadow map (`shadow-mapSize` 2048, frustum ±25), sem cintilação. |
| Pulo em ledge | Movimento de 2 tiles na lógica (`tryMove` retorna `kind: 'jump'`) + arco vertical (`sin(π * t)`) e sombra circular no chão durante o salto. |
| Elevação 2.5D (Etapa 2) | Fachadas dos prédios e copas de árvores principais extraídas para planos verticais (`SpriteObject`) com `alphaTest`, `customDepthMaterial` e janelas emissivas acima do limiar do `Bloom`. |
| Pós-processamento | Mantém `Bloom`, `DepthOfField`, `Vignette`, `ToneMapping` ACES Filmic, `FogExp2` e partículas de poeira da Spec 001 calibrados para a paleta da Battle Frontier. |

## Dependências adicionais

### Desenvolvimento (pipeline de importação)

| Pacote | Uso |
|--------|-----|
| `fast-png` | Leitura de `tiles.png` e sprites 4bpp indexados (preservando índices de paleta `0..15`) e escrita dos atlases/spritesheets RGBA PNG em Node puro, sem dependência nativa. |
| `tsx` | Execução direta do CLI de importação em TypeScript (`scripts/import-battle-frontier.ts`), reutilizando os decodificadores tipados de `src/logic/pokeemerald/`. |

*(Nenhuma dependência nova de runtime é obrigatória.)*

## Questões em aberto

Nenhuma — todas as decisões de escopo (Q1–Q4) foram alinhadas com o usuário. *(O protagonista padrão será Brendan, podendo alternar para May via configuração ou variável se desejado.)*
