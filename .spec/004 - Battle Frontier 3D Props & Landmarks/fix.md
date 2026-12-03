# Fix — Sprite duplicado do jogador e refinamento da modelagem 3D (Spec 004)

Origem: teste manual no Chrome (`http://localhost:4200`) da branch `release/004-3d-props`, percorrendo spawn, Pokémon Center/Mart, Battle Tower, Dome, Factory, Pike, Arena, Pyramid e Palace. Console sem erros; ~160 FPS, ~520 draw calls, ~274k triângulos.

> Fora do escopo deste fix (ficam para uma spec própria): jogador invisível dentro do volume do `reception-gate` no spawn e oclusão do jogador por prédios/arcos (fade/dither ou silhueta).

## Decisões e correções em relação ao planejado

- **Item 3 — causa do "branco estourado":** não eram as paredes (já `#eff2f7`), e sim as janelas laterais chanfradas do Pokémon Center/Mart com `meshBasicMaterial` HDR (`toneMapped={false}`). Em vez de ajustar cor a cor, o teto diurno foi centralizado em `src/world/buildings/glow.ts` (`dayGlow`, canal máximo 0.96 < `luminanceThreshold` 1.05) e aplicado a vidros, portas, letreiros e emblemas de todos os prédios e arcos. Lanternas, faróis e olhos (Palace, Pyramid, Pike, topo do Tower) seguem HDR de propósito.
- **Item 2 — helper de chanfro:** `createChamferedBoxGeometry` já existia em `buildingGeometries.ts`; foi reaproveitado nas torres de tijolo do Tower (com `repeat` ajustado às UVs em unidades de mundo da extrusão). Não foi criado helper novo.
- **Item 4 — variação:** tom do telhado dos lounges escolhido por hash do `id` em `buildingVariation.ts` (`pickRoofTint`), para escalar a novos prédios sem tabela manual.
- **Item 7 — ambiente:** `<Environment>` montado com `Lightformer`s locais (`SceneEnvironment.tsx`), sem `preset` do drei, para não baixar HDR de CDN externa.
- **Item 8 — píer:** a causa era a classificação: `classifyTerrainTile` marcava as paredes do píer (secundário `0x21c`/`0x224`) como `cliff`, interpolado como rampa. Passam a `building` (herdam a altura do deck; queda vertical até o mar). **É preciso rodar `npm run map:import`** para regenerar `frontier.json` (gitignored).
- **Item 8 — escadas:** os degraus já existiam; o ganho de leitura (espelho com perfil inteiro + quina clara/face escura) é limitado pela altura de cada espelho (poucos px na câmera 3/4). Se ainda não bastar, o próximo passo é reduzir para 2 degraus por tile, ajustando também a textura da pisada.
- **Item 9 — câmera:** das duas opções, foi escolhido o zoom pela roda do mouse (0.7×–2.0× do `CAMERA_OFFSET`, ângulo fixo), por ser previsível e não depender de saber onde ficam os prédios grandes.
- **Custo de render:** as cercas vivas com tufos subiram de ~274k para ~375k triângulos; FPS estável em ~165 no teste.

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

Status (branch `release/004-3d-props`):

- [x] 1 — `46822dd` fix(assets)
- [x] 2 — `8605c4d` fix(battle-tower)
- [x] 3 — `987ded8` fix(buildings) dayGlow
- [x] 4 — `b47a8c5` fix(buildings) variação
- [x] 5 — `1a0713a` fix(battle-pike)
- [x] 6 — `6cf8b5f` fix(props)
- [x] 7 — `2f5efda` feat(scene) ambiente
- [x] 8 — `49db632` fix(terrain)
- [x] 9 — `ef5eee2` feat(camera)

1. **Sprite duplicado — `src/world/assets.ts`:** em `createExternalSpriteSheetTexture`, chamar `tex.dispose()` antes de `tex.image = img` no `.then` (força a realocação com o tamanho novo), mantendo `tex.needsUpdate = true`. Adicionar teste unitário garantindo que a textura é descartada/realocada quando a imagem carregada tem dimensões diferentes do placeholder.
2. **Profundidade de fachada — `BattleTower3D.tsx`, `buildingGeometries.ts`:** janelas recuadas `0.05–0.1` com esquadrias, cornija/platibanda no topo; helper de caixa chanfrada reutilizável em `buildingGeometries.ts` aplicado aos volumes principais dos prédios.
3. **Brilho — `BattleFactory3D.tsx`, `PokemonCenter3D.tsx`, `PokeMart3D.tsx`, `ReceptionGate3D.tsx`, `CivicBuildings3D.tsx`:** reduzir `emissiveIntensity` de janelas e logos para não estourar o bloom de dia; paredes brancas em off-white (ex.: `#ececec`).
4. **Variação — `CivicBuildings3D.tsx`, `LoungesAndCottages3D.tsx`:** Exchange Corner e lounges com formato de telhado e paleta próprios (sem o logo emissivo do reception gate).
5. **Battle Pike — `BattlePike3D.tsx`:** cabeça arredondada (cápsula ou `LatheGeometry`), crista presa ao volume, olhos em relevo.
6. **Vegetação e pedras — `src/world/props/BushesAndHedges3D.tsx`, `RocksAndBoulders3D.tsx`:** cercas vivas como tufos arredondados instanciados (ou topo com ruído de vértice); pedras como poliedros facetados (`IcosahedronGeometry` deformado) com `flatShading` e paleta cinza-marrom.
7. **Reflexo — `src/scene/GameCanvas.tsx`:** `<Environment>` do drei com intensidade baixa (≈ `0.3`) para vidro e metal; ajustar `roughness`/`metalness` dos vidros, da cúpula e do topo da Pyramid.
8. **Terreno — `src/world/terrainGeometry.ts`, `terrainTextures.ts`:** espelhos de escada mais altos/escuros para leitura de degrau na câmera 3/4; investigar a malha da borda do píer e corrigir o UV esticado.
9. **Câmera — `src/scene/constants.ts`, `CameraRig.tsx`:** abrir a câmera perto de prédios grandes (afastamento suave de `CAMERA_OFFSET` por proximidade) ou permitir zoom pela roda do mouse com limites.

## Rodada 2 — elementos que ficavam só desenhados no chão

Origem: capturas em `references/` (`arco-chao`, `Bandeiras-*`, `Canteiro-flores-*`, `pedra-cercas-pokecenter`) e as regiões de árvore sem modelo 3D. Causa comum: IDs de metatile que `detectMapProps` (`src/logic/propCatalog.ts`) não reconhecia, então o tile ficava chapado no chão.

- [x] 10 — **Árvores:** a árvore do Hoenn tem 2 tiles de largura (copas `0x0e|0x0f`, troncos `0x0c6|0x0c7`, bases `0x016|0x017`). Só a coluna esquerda era detectada. Agora as bases `0x016/0x017` viram palmeira e absorvem o tronco e a copa acima. Troncos soltos (`0x0c6/0x0c7`) viram cerca viva. Copas (`0x0e`, `0x0f`, `0x0ce` sobre penhasco, `0x01d` sobre a borda da praça) são absorvidas pelo tile de baixo.
- [x] 11 — **Canteiros:** as bordas do meio (`0x209/0x211/0x219` e `0x409/0x411/0x419`) entraram em `PLANTER_IDS`. Cada canteiro vira um único volume.
- [x] 12 — **Bandeiras:** as laterais das muretas (`0x3f6+0x3f7/0x3f5`, `0x5f6..`) ganharam `variant: 'side'`. Os estandartes 2×2 do norte e do píer (`0x3c6..0x3cf`, `0x5ea..0x5f3`) ganharam `variant: 'banner'`. O toco de mastro sob as bandeiras comuns (`0x3fd/0x5fd`) é limpo. `WavingFlags3D` ancora cada variante. A textura da bandeira continua sendo recortada só das bandeiras de par horizontal (sem `variant`).
- [x] 13 — **Arco no chão:** o desenho do arco ocupa as 4 linhas acima dos pilares. A arcada norte passou a limpar `y=46..50` (antes `48..50`), e os IDs do desenho (`ARCH_ART_IDS`) são limpos também na camada de chão.
- [x] 14 — **Jardim do Pokémon Center:**
  - Novo `kind: 'fence'` (`0x134..0x14a`, `variant` = lados conectados em ordem `nesw`), renderizado por `Fences3D.tsx` (poste + meio-trilho por lado).
  - Pedra 2×2 `0x083/0x084/0x08b/0x08c` vira `rock-mound`; também cobre as pedras ao lado da Arena.
  - Arbusto `0x403` vira `round-bush`.

Resultado: 597 → 773 props. Cena com ~480k triângulos e ~120 FPS na aba de teste. **É preciso rodar `npm run map:import`.**

## Validação

- Chrome em `http://localhost:4200`: jogador com um único sprite em todas as direções e durante a caminhada; revisitar cada instalação listada acima e comparar com o estado descrito em "Problemas identificados".
- `npm test`, `npm run lint` e `npm run e2e` verdes.
