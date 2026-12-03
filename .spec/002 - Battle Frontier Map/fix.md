# Fix — Relevo 3D do solo, texturas recriadas e correção das construções (Spec 002)

## Problemas identificados

1. **Construções 2.5D distorcidas:** os recortes planos da Fase 6 (`elevatedObjects.ts`) projetavam metatiles 2D oblíquos num único plano vertical e substituíam o chão por baixo, gerando fachadas chapadas e artefatos visuais.
2. **Solo sem relevo 3D:** água, penhascos/rochas, grama, trilhas de solo, praças e escadas estavam todos no mesmo plano `y = 0`, sem variação de altura, sem paredes verticais de penhasco/meio-fio, sem degraus 3D em escadas e sem normal maps reagindo à luz direcional.

## Correções e melhorias aplicadas

- **Remoção dos recortes verticais planos:** preserva intactos os tiles reais do GBA em `ground` e `overhead` (sem buracos no piso); `buildingRelief` inicia em `0.0` (ajustável no Leva para testes) para evitar blocos artificiais sobre os telhados até a entrada dos `.glb`.
- **Classificação exata por metatile ID + topografia real (`src/logic/terrainRelief.ts`):**
  - usa os IDs exatos de `primary/general` (`0x070..0x0ae` para barrancos, `0x0cf`/`0x0af` para escadas, `0x150..0x19f` para mar/costa, `0x05e`/`0x100..0x11f` para praça, `0x120..0x12f` para solo/areia) — nunca mais confunde telhados avermelhados com barrancos;
  - calcula platôs reais via grafo de escadas (mar em `-1.10`, platô principal em `0.0`, terraços superiores como Battle Dome e Battle Tower em `+0.85`);
  - interpola harmonicamente os tiles de barranco (`cliff`) e escada (`stairs`) para que **todo barranco desça continuamente do platô até o mar ou terraço inferior** (jamais subindo acima do solo!).
- **Texturas pixel-art recriadas + Normal Maps (`src/world/terrainTextures.ts`):** recria texturas 16×16 fiéis à paleta do Pokémon Emerald para **solo/terra**, **rocha/barranco** (encosta estratificada), **grama**, **escada** (piso + espelho vertical) e **praça** (laje + meio-fio), com síntese automática de normal map (filtro Sobel).
- **Malha 3D volumétrica do terreno (`src/world/terrainGeometry.ts`):**
  - barrancos (`cliff`) renderizados como **encostas 3D contínuas com vértices compartilhados** conectando sem frestas a borda do platô até o oceano (`-1.10`) ou terraço inferior, com normal geométrica real reagindo à luz;
  - **4 degraus 3D reais** em cada tile de escada alinhados entre os platôs superior e inferior;
  - paredes verticais (meio-fios/cortes de solo) entre platôs de níveis diferentes;
  - água em malha própria rebaixada (`-1.10`) com material brilhante e tufos de grama 3D instanciados (`src/world/GrassTufts.tsx`).
- **Sincronização vertical e testes ao vivo no Leva:**
  - `OverheadLayer.tsx`, `Player.tsx` e `Npcs.tsx` acompanham a altura 3D exata do solo (incluindo descida/subida em escadas e salto parabólico de ledges entre desníveis);
  - nova pasta **`Relevo 3D`** no Leva (`textureMode`: `blended` / `recreated` / `original`, `terrainRelief`, `buildingRelief`, `normalStrength`, `grassTufts`) para experimentar possibilidades ao vivo no Chrome.
