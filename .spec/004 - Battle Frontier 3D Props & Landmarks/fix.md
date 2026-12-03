# Fix — Sprite duplicado do jogador e refinamento da modelagem 3D (Spec 004)

Origem: teste manual no Chrome (`http://localhost:4200`) da branch `release/004-3d-props`, percorrendo spawn, Pokémon Center/Mart, Battle Tower, Dome, Factory, Pike, Arena, Pyramid e Palace. Console sem erros; ~160 FPS, ~520 draw calls, ~274k triângulos.

> Fora do escopo deste fix (ficam para uma spec própria): jogador invisível dentro do volume do `reception-gate` no spawn e oclusão do jogador por prédios/arcos (fade/dither ou silhueta).

## Problemas identificados

### 1. Jogador renderizado em dobro (bug)

- **Sintoma:** dois Brendans lado a lado, se movendo juntos. NPCs não são afetados.
- **Diagnóstico:** existe um único mesh com `brendan.png`; ao esconder esse mesh, os dois somem. Com `texture.repeat.x = 1/6` aparece um único boneco.
- **Causa raiz:** `createExternalSpriteSheetTexture` (`src/world/assets.ts:101-122`) cria a textura com a imagem placeholder do jogador (**96×128 px**: `1 tile × 32 px × 3 cols`, `src/world/placeholders.ts:147-148`) e depois troca `tex.image` pelo PNG real (**48×128 px**). O three r187 aloca o armazenamento imutável da textura (`texStorage2D`) no primeiro upload e reaproveita esse tamanho: o PNG de 48 px ocupa só a metade esquerda, e `repeat.x = 1/3` amostra dois quadros.

### 2. Volumes com cara de caixa lisa

- **Battle Tower:** bloco com vidros chapados no mesmo plano da fachada; sem profundidade de janela, esquadrias, cornija ou platibanda.
- **Geral:** arestas vivas e faces planas com sombreamento uniforme em todos os prédios — a luz não "pega" nas quinas.

### 3. Brilho exagerado de dia

- Janelas da Battle Factory e logos dos telhados (reception gate, exchange corner) brilham forte com o bloom (`threshold 1.05`).
- Paredes laterais brancas do Pokémon Center e do Poké Mart aparecem estouradas.

### 4. Repetição de prédios

- Reception gate, Exchange Corner e lounges usam o mesmo telhado laranja com o mesmo logo emissivo, ficando quase idênticos à distância.

### 5. Battle Pike

- Olhos parecem recortes colados na face frontal de uma caixa.
- Crista amarela flutua acima da cabeça, sem contato com o volume.

### 6. Vegetação e pedras

- Cercas vivas grandes (ao redor do Battle Dome e do Battle Pike) viram cubos de topo reto.
- Pedras em frente à Battle Pyramid parecem montes de terra (forma arredondada + textura ruidosa marrom).

### 7. Materiais sem reflexo

- Vidros (Tower, Dome, Factory, Pokémon Center), a cúpula do Dome e o topo dourado da Pyramid são todos foscos; não há mapa de ambiente na cena.

### 8. Terreno

- **Escadarias** (Tower, Dome): a geometria já tem 4 degraus por tile (`src/world/terrainGeometry.ts:293-307`), mas na câmera 3/4 elas se leem como rampa listrada — espelhos baixos e com pouco contraste em relação ao piso.
- **Píer ao sul do spawn:** a borda parece uma placa grossa com textura esticada.

### 9. Câmera

- Com `CAMERA_FOV = 30` (`src/scene/constants.ts:1`), prédios grandes (Battle Tower, Dome, Pyramid) nunca aparecem inteiros perto da entrada.

## Correções esperadas

1. **Sprite duplicado — `src/world/assets.ts`:** em `createExternalSpriteSheetTexture`, chamar `tex.dispose()` antes de `tex.image = img` no `.then` (força a realocação com o tamanho novo), mantendo `tex.needsUpdate = true`. Adicionar teste unitário garantindo que a textura é descartada/realocada quando a imagem carregada tem dimensões diferentes do placeholder.
2. **Profundidade de fachada — `BattleTower3D.tsx`, `buildingGeometries.ts`:** janelas recuadas `0.05–0.1` com esquadrias, cornija/platibanda no topo; helper de caixa chanfrada reutilizável em `buildingGeometries.ts` aplicado aos volumes principais dos prédios.
3. **Brilho — `BattleFactory3D.tsx`, `PokemonCenter3D.tsx`, `PokeMart3D.tsx`, `ReceptionGate3D.tsx`, `CivicBuildings3D.tsx`:** reduzir `emissiveIntensity` de janelas e logos para não estourar o bloom de dia; paredes brancas em off-white (ex.: `#ececec`).
4. **Variação — `CivicBuildings3D.tsx`, `LoungesAndCottages3D.tsx`:** Exchange Corner e lounges com formato de telhado e paleta próprios (sem o logo emissivo do reception gate).
5. **Battle Pike — `BattlePike3D.tsx`:** cabeça arredondada (cápsula ou `LatheGeometry`), crista presa ao volume, olhos em relevo.
6. **Vegetação e pedras — `src/world/props/BushesAndHedges3D.tsx`, `RocksAndBoulders3D.tsx`:** cercas vivas como tufos arredondados instanciados (ou topo com ruído de vértice); pedras como poliedros facetados (`IcosahedronGeometry` deformado) com `flatShading` e paleta cinza-marrom.
7. **Reflexo — `src/scene/GameCanvas.tsx`:** `<Environment>` do drei com intensidade baixa (≈ `0.3`) para vidro e metal; ajustar `roughness`/`metalness` dos vidros, da cúpula e do topo da Pyramid.
8. **Terreno — `src/world/terrainGeometry.ts`, `terrainTextures.ts`:** espelhos de escada mais altos/escuros para leitura de degrau na câmera 3/4; investigar a malha da borda do píer e corrigir o UV esticado.
9. **Câmera — `src/scene/constants.ts`, `CameraRig.tsx`:** abrir a câmera perto de prédios grandes (afastamento suave de `CAMERA_OFFSET` por proximidade) ou permitir zoom pela roda do mouse com limites.

## Validação

- Chrome em `http://localhost:4200`: jogador com um único sprite em todas as direções e durante a caminhada; revisitar cada instalação listada acima e comparar com o estado descrito em "Problemas identificados".
- `npm test`, `npm run lint` e `npm run e2e` verdes.
