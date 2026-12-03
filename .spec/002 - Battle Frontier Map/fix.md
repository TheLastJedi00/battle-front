# Fix — Relevo 3D do solo, texturas recriadas e correção das construções (Spec 002)

## Problemas identificados

1. **Construções 2.5D distorcidas:** os recortes planos da Fase 6 (`elevatedObjects.ts`) projetavam metatiles 2D oblíquos num único plano vertical e substituíam o chão por baixo, gerando fachadas chapadas e artefatos visuais.
2. **Solo sem relevo 3D:** água, penhascos/rochas, grama, trilhas de solo, praças e escadas estavam todos no mesmo plano `y = 0`, sem variação de altura, sem paredes verticais de penhasco/meio-fio, sem degraus 3D em escadas e sem normal maps reagindo à luz direcional.

## Correções e melhorias aplicadas

- **Remoção dos recortes verticais planos:** preserva intactos os tiles reais do GBA em `ground` e `overhead` (sem buracos no piso), substituindo os planos estranhos por extrusão volumétrica 3D controlada via `terrainKinds` + `buildingRelief`.
- **Classificação semântica e mapa de altura 3D (`src/logic/terrainRelief.ts`):** classifica cada célula da Battle Frontier em `water`, `cliff`, `stairs`, `soil`, `grass`, `plaza` e `building` a partir dos metadados do decomp (`behaviors`, `blocked`, `elevation`) e da paleta RGB dos tiles, exportando `terrainKinds` e `terrainHeights` no `frontier.json`.
- **Texturas pixel-art recriadas + Normal Maps (`src/world/terrainTextures.ts`):** recria texturas 16×16 fiéis à paleta do Pokémon Emerald para **solo/terra**, **rocha/penhasco** (topo e parede vertical estratificada), **grama**, **escada** (piso + espelho vertical) e **praça** (laje + meio-fio), com síntese automática de normal map (filtro Sobel) tanto para as texturas recriadas quanto para o atlas original.
- **Malha 3D volumétrica do terreno (`src/world/terrainGeometry.ts`):**
  - gera faces superiores na altura real `terrainHeight * terrainRelief`;
  - gera automaticamente **paredes verticais 3D (skirts)** entre qualquer par de tiles com desnível, usando a textura lateral correspondente (rocha em penhascos, corte de terra em grama, meio-fio em praças, alvenaria em construções);
  - constrói **4 degraus 3D reais** em cada tile de escada;
  - separa a água em malha própria rebaixada (`roughness` baixo para reflexo suave da luz);
  - adiciona tufos de grama 3D instanciados (`src/world/GrassTufts.tsx`) sobre áreas de grama.
- **Sincronização vertical e testes ao vivo no Leva:**
  - `OverheadLayer.tsx`, `Player.tsx` e `Npcs.tsx` acompanham a altura 3D exata do solo (incluindo descida/subida em escadas e salto parabólico de ledges entre desníveis);
  - nova pasta **`Relevo 3D`** no Leva (`textureMode`: `blended` / `recreated` / `original`, `terrainRelief`, `buildingRelief`, `normalStrength`, `grassTufts`) para experimentar possibilidades ao vivo no Chrome.
