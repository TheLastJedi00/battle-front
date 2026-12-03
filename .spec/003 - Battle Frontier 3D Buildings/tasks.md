# Spec 003 — Construções 3D da Battle Frontier: tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** cada fase tem sua branch `feat/<fase>`. Cada fase sai da anterior; a Fase 1 sai da branch consolidada com a Spec 002 + fix do relevo 3D (`main` após merge da `release/002-battle-frontier`, ou diretamente de `release/002-battle-frontier` enquanto aberta).
- **Commits:** um commit por task, no formato `<tipo>(<escopo>): <descrição>`, com tipo `feat`, `test`, `chore` ou `docs`. Exemplo: `feat(buildings): modelo 3D da Battle Pike (cabeça de Seviper)`.
- **Checkbox:** marcar `[x]` logo depois de concluir a task, no mesmo commit.
- **TDD:** toda lógica pura de extração de texturas/paletas/pegadas (`src/logic/buildings/` e `scripts/pokeemerald/extractBuildingTextures.ts`) e o manifesto/registro têm testes unitários escritos e commitados **antes** da implementação, em tasks separadas.
- **Fidelidade arquitetônica por prompt:** cada fase de construção (Fases 2 a 13) contém um bloco **Prompt Arquitetônico** dedicado — com conceito em Pokémon Emerald, pegada exata no `frontier.json`, silhueta 3D, texturas/paletas reais do `pokeemerald-expansion`, elementos emissivos e critério visual — que deve ser seguido integralmente durante a execução.
- **Alterações:** qualquer desvio desta lista vai para o [Registro de alterações](#registro-de-alterações), para a fase afetada e para o PR.
- **Coordenadas e escala:**
  - 1 metatile do GBA = `16×16 px` = `1.0` unidade de mundo;
  - o centro do tile `(tx, ty)` está em `(tx + 0.5, y, ty + 0.5)`;
  - a frente de todas as construções olha para `+z` (sul / câmera 3/4 `FOV 30°`);
  - o `BuildingAnchor` posiciona o grupo na origem central do footprint `(x + w/2, baseY, y + h/2)`, onde `y = 0` local é o piso do terraço e `+z = +h/2` é a fachada frontal alinhada à porta (`warp`).

## Decisões tomadas nas tasks

| # | Decisão | Motivo |
|---|---------|--------|
| T1 | Manifesto declarativo central em `src/logic/buildingManifest.ts` (TypeScript puro) descrevendo os 24 prédios/estruturas da ilha (`id`, `kind`, `footprint: { x, y, w, h }`, `door: { x, y }`, `facadeRect`, `paletteSampleRect`, `floorFillSample`, `variant`). | Compartilhado entre o importador Node (`scripts/import-battle-frontier.ts`), os testes Vitest e o runtime 3D, garantindo fonte única de verdade sem drift de coordenadas. |
| T2 | Pipeline híbrido de texturas (Decisão 6 do `context.md`): `extractBuildingTextures.ts` recorta PNGs diretos dos metatiles reais do `pokeemerald-expansion` em `public/sprites/pokeemerald/buildings/<id>-facade.png` e `<id>-door.png` (para fachadas frontais, portas, placas e emblemas) e extrai a paleta real de cores dominantes (`palette: { roof, wall, trim, accent, dark }`) gravada em `frontier.json` para gerar texturas pixel-art limpas (32×32/64×64 `NearestFilter` + normal map Sobel) nas paredes laterais/traseiras e telhados 3D. | Evita artefatos de projeção 2D esticada em superfícies curvas/inclinadas, mantendo 100% de fidelidade às cores, portas e emblemas do Pokémon Emerald. |
| T3 | Limpeza inteligente da pegada no chão + nivelamento de `terrainHeights`: o importador substitui os metatiles de telhado/parede dentro do footprint (e limpa o `overhead` da pegada) pelo tile de piso base do terraço (`floorFillSample`), **preservando 100% intactos `blocked[]` e `warps[]`**, e nivela `terrainHeights` dentro da pegada para `baseY` medido no tile caminhável em frente à porta `(door.x, door.y + 1)`. | Elimina prédios duplicados deitados no chão e corrige os "buracos" `-1.10` que ocorriam em tiles de porta escuros (Battle Tower, Battle Dome, PokéCenter, Poké Mart, Lounges), assentando cada prédio perfeitamente sobre seu terraço. |
| T4 | `BuildingAnchor.tsx` aceita override opcional via `public/models/buildings/<id>.glb` (carregado sob demanda com `useGLTF` apenas quando o manifesto/HEAD confirma a existência do arquivo, com fallback imediato para o componente procedural 3D). | Evita 404 ruidosos no console do Chrome quando não há `.glb` customizado, mantendo plug-and-play para modelos futuros do Blockbench/Blender. |
| T5 | Materiais e geometrias compartilhados em `src/world/buildings/buildingMaterials.ts` com cache por `(id, surface)` e `dispose` controlado; todas as malhas usam `castShadow` e `receiveShadow` (exceto planos puramente emissivos). | Mantém draw calls enxutas e ~60 fps estáveis na ilha `128×72` mesmo com todas as 24 construções em 3D. |
| T6 | Ajuste fino da `DirectionalLight` em `src/scene/Lights.tsx` (`shadow-camera-far`, `shadow-bias`, `shadow-normalBias`) para acomodar edifícios altos (Battle Tower, Battle Pyramid) sem *shadow acne* nem corte de sombra. | Prédios de 4 a 7 unidades de altura em terraços `+0.85` exigem `normalBias` calibrado para sombras nítidas no solo. |
| T7 | Controles no Leva (`Relevo 3D` em `src/debug/visualControls.ts`): adicionar `buildings3D: boolean` (default `true`) e `buildingScaleY` (default `1.0`, `0.5..1.5`) para inspeção rápida de proporção e comparação. | Facilita calibrar alturas de cada prédio na câmera 3/4 sem obstruir caminhos ao norte. |
| T8 | Cada construção principal é verificada visualmente no Chrome (`http://localhost:4200`) usando `window.__game.teleport(doorX, doorY + 2)` logo ao concluir sua fase. | Garante validação estética imediata contra o prompt arquitetônico antes de avançar para o próximo prédio. |

---

## Fase 1 — Infraestrutura 3D & extrator de texturas originais (`feat/bldg-foundation`)

- [x] **1.1 Testes unitários do manifesto de construções e tipos (falhando)**
  - **Criar** `src/logic/buildingManifest.test.ts`. Testar que:
    - todos os 24 itens do manifesto (`BATTLE_FRONTIER_BUILDINGS`) possuem `id` único, `w >= 2`, `h >= 2` e coordenadas dentro dos limites `128×72`;
    - cada `door` (ou lista `doors` no Reception Gate) está contida na borda sul ou interior do respectivo `footprint`;
    - cada uma das 7 instalações icônicas (`battle-tower`, `battle-dome`, `battle-palace`, `battle-arena`, `battle-factory`, `battle-pike`, `battle-pyramid`), mais `reception-gate`, `pokemon-center`, `poke-mart`, `ranking-hall`, `exchange-corner`, `scotts-house`, `lounge-1`..`lounge-9` e `artisan-cave-west`/`artisan-cave-east` está presente no manifesto;
    - nenhuma dupla de footprints se sobrepõe (exceto tolerância explícita se algum pátio se tocar nas bordas externas).

- [x] **1.2 Implementar manifesto central de construções e estender `MapData`**
  - **Alterar** `src/logic/types.ts`:
    - adicionar os tipos `BuildingPalette`, `BuildingTexturesMeta` (`facadeUrl?`, `doorUrl?`, `signUrl?`), `BuildingKind` (`'reception-gate' | 'pokemon-center' | 'poke-mart' | 'battle-tower' | 'battle-dome' | 'battle-palace' | 'battle-arena' | 'battle-factory' | 'battle-pike' | 'battle-pyramid' | 'ranking-hall' | 'exchange-corner' | 'scotts-house' | 'lounge' | 'artisan-cave'`) e `BuildingPlacement` (`id`, `kind`, `variant?`, `x`, `y`, `w`, `h`, `doorX`, `doorY`, `baseY`, `palette`, `textures`, `glbUrl?`);
    - adicionar `buildings?: BuildingPlacement[]` em `MapData`.
  - **Criar** `src/logic/buildingManifest.ts`:
    - exportar `BATTLE_FRONTIER_BUILDINGS` com as pegadas medidas no `frontier.json` real (`128×72`), coordenadas exatas de porta (`warp`), retângulo de recorte de fachada/porta/placa e coordenada de amostra do piso base do terraço (`floorFillSample`).
  - **Alterar** `src/logic/frontierMap.ts`:
    - preservar e validar o campo opcional `buildings` ao carregar `frontier.json`.
  - **Como verificar:** `npx vitest run src/logic/buildingManifest.test.ts` passa.

- [x] **1.3 Testes unitários do extrator de texturas/paletas e limpeza de pegada (falhando)**
  - **Criar** `scripts/pokeemerald/extractBuildingTextures.test.ts`. Usando um grid/atlas sintético em memória (`RGBA`), testar que:
    - `extractDominantPalette(rgba, w, h)` classifica corretamente cores de telhado, parede, acabamento, destaque e sombra (ignorando pixels transparentes);
    - `cropRegionRgba(atlas, tileIds, gridW, rect)` recorta exatamente a região `(rx, ry, rw, rh)` em pixels `rw*16 × rh*16`;
    - `clearBuildingFootprint(ground, overhead, terrainHeights, gridW, spec, baseY)`:
      - substitui `ground` dentro do footprint pelo índice do tile de piso base (`floorFillSample`);
      - zera `overhead` dentro do footprint;
      - nivela `terrainHeights` dentro do footprint para `baseY` (sem alterar tiles fora do footprint e sem tocar em `blocked[]` nem `warps[]`);
      - respeita `clearGround: false` para entradas da Artisan Cave (que ficam embutidas no barranco natural).

- [x] **1.4 Implementar `extractBuildingTextures.ts` e integrar no `import-battle-frontier.ts`**
  - **Criar** `scripts/pokeemerald/extractBuildingTextures.ts`:
    - implementar `extractDominantPalette`, `cropRegionRgba`, `clearBuildingFootprint` e `extractAllBuildingAssets(opts)` que:
      - compõe e salva `public/sprites/pokeemerald/buildings/<id>-facade.png` e `<id>-door.png` (e `<id>-sign.png` quando houver placa/emblema) usando `encode` do `fast-png`;
      - extrai a paleta real de cada prédio a partir dos pixels compostos dos metatiles do `pokeemerald-expansion`;
      - calcula `baseY` a partir de `terrainHeights[(doorY + 1) * width + doorX]` (ou `terrainHeights[doorY * width + doorX]` para Artisan Cave B1F);
      - limpa a pegada no chão e nivela `terrainHeights` sob o prédio, preservando 100% `blocked[]` e `warps[]`;
      - detecta se existe `public/models/buildings/<id>.glb` no disco e, em caso positivo, preenche `glbUrl: '/models/buildings/<id>.glb'`;
      - devolve `buildings: BuildingPlacement[]`.
  - **Alterar** `scripts/import-battle-frontier.ts`:
    - chamar `extractAllBuildingAssets` após montar os atlases e calcular `terrainHeights` (mantendo `elevatedObjects: []`), gravar `buildings` no `frontier.json` e logar o total de prédios e texturas extraídas.
  - **Como verificar:** `npx vitest run scripts/pokeemerald/extractBuildingTextures.test.ts` passa e `npm run map:import` gera `public/sprites/pokeemerald/buildings/*.png` + `buildings` (24 entradas) no `frontier.json`.

- [x] **1.5 Criar sistema de materiais pixel-art híbridos + normal map Sobel para prédios**
  - **Criar** `src/world/buildings/types.ts`:
    - exportar `BuildingModelProps = { building: BuildingPlacement; normalStrength: number }`.
  - **Criar** `src/world/buildings/buildingMaterials.ts`:
    - implementar gerador determinístico de texturas pixel-art (`32×32` e `64×64` `CanvasTexture` com `NearestFilter`, `generateMipmaps = false`, `SRGBColorSpace` e `RepeatWrapping`) a partir de `BuildingPalette` para padrões arquitetônicos reutilizáveis:
      - `'plaster'` (reboco/pedra clara com juntas sutis),
      - `'stone-block'` (blocos de arenito/templo com argamassa),
      - `'shingles'` (telhas escamadas/cerâmicas para telhados inclinados e pagodes),
      - `'metal-ribbed'` (painéis metálicos nervurados para Dome e Factory),
      - `'scales'` (escamas de Seviper para Battle Pike),
      - `'wood-slat'` (ripas/vigas de madeira para Arena, Palace e Cottages),
      - `'rock-cliff'` (rocha escura para pórticos da Artisan Cave);
    - gerar `normalMap` via filtro Sobel (reutilizando a mesma função/convenção de `src/world/terrainTextures.ts`) para cada padrão;
    - criar loader com cache para recortes originais `loadBuildingCutoutTexture(url)` (`NearestFilter`, `SRGBColorSpace`, `RepeatWrapping = ClampToEdgeWrapping`);
    - criar helper `createEmissiveWindowMaterial(color, intensity)` com `toneMapped: false` para integração com `Bloom`.
  - **Como verificar:** `npm run build` e `npm run lint` passam sem erros.

- [x] **1.6 Criar `BuildingAnchor.tsx`, `registry.ts`, integração em `WorldObjects.tsx`, `Lights.tsx` e Leva**
  - **Criar** `src/world/buildings/BuildingAnchor.tsx`:
    - posicionar `<group position={[x + w / 2, baseY * terrainRelief, y + h / 2]} scale={[1, buildingScaleY, 1]}>`;
    - se `building.glbUrl` estiver definido, renderizar componente `GlbBuildingOverride` com `<Suspense>` + `useGLTF(building.glbUrl)` normalizando escala para o footprint `(w, h)` e ativando `castShadow`/`receiveShadow`; caso contrário, renderizar o componente procedural do registro;
    - incluir um placeholder volumétrico limpo (`FallbackBuildingBox`) usando a paleta real e o recorte `doorUrl` para prédios ainda não modelados nas fases seguintes.
  - **Criar** `src/world/buildings/registry.ts`:
    - mapear cada `BuildingKind` para seu componente React 3D dedicado (inicialmente apontando para `FallbackBuildingBox`, substituído um a um nas Fases 2–13).
  - **Alterar** `src/world/WorldObjects.tsx` e `src/scene/GameCanvas.tsx`:
    - renderizar `map.buildings` via `BuildingAnchor` quando `buildings3D` estiver ativo no Leva, passando `terrainRelief`, `normalStrength` e `buildingScaleY`.
  - **Alterar** `src/scene/Lights.tsx`:
    - ajustar `shadow-camera-far` (ex.: `60`), `shadow-bias={-0.0004}` e `shadow-normalBias={0.035}` para sombras limpas sem *acne* nos telhados altos.
  - **Alterar** `src/scene/constants.ts` e `src/debug/visualControls.ts`:
    - adicionar `buildings3D: true` e `buildingScaleY: 1.0` em `RELIEF_DEFAULTS` e na pasta `Relevo 3D` do Leva.
  - **Como verificar:** `npm test`, `npm run lint`, `npm run build`; abrir `http://localhost:4200` e confirmar que os 24 footprints aparecem limpos no solo com seus volumes placeholder perfeitamente assentados nos terraços (sem buracos `-1.10` nas portas) e toggle `buildings3D` funcionando no Leva.

---

## Fase 2 — Reception Gate (`feat/bldg-reception-gate`)

### Prompt Arquitetônico — Reception Gate

> **Conceito & Identidade em Pokémon Emerald:**
> O **Reception Gate** é o pórtico monumental de boas-vindas da Battle Frontier — a primeira construção que o jogador atravessa ao desembarcar do S.S. Tidal no cais sul antes de entrar na grande praça da ilha. Ele funciona como um arco/estação portuária nobre e simétrica, unindo arquitetura cívica de pedra clara a um telhado azul-ardósia elegante, bandeiras náuticas/da Frontier e pórticos com colunas nas entradas sul (cais) e norte (praça).
>
> **Coordenadas, Pegada & Terraço:**
> - **ID:** `reception-gate` (`kind: 'reception-gate'`)
> - **Portas (`warps`):** Sul `(26, 65)` e Norte `(26, 61)`
> - **Footprint:** `x=22, y=61, w=9, h=5` (com colunata frontal/traseira alinhada ao corredor central `x=26`)
> - **Terraço:** `baseY ≈ +0.04` (nível do cais/praça sul)
>
> **Silhueta & Volumes 3D:**
> - **Corpo principal (`w=9, d=4.2, h=2.1`):** bloco retangular largo em pedra/reboco creme-claro com rodapé de pedra cinza mais escuro (`h=0.35`) e pilastras verticais nos cantos e flanqueando o pórtico central.
> - **Telhado em quatro águas / trapezoidal truncado (`h=1.45`):** inclinado nos 4 lados com beiral saliente (`+0.25` cada lado), platibanda superior plana com corrimão/friso dourado e frontão triangular central sobre a entrada sul (`x=0`) destacando o eixo de chegada.
> - **Pórticos de entrada Sul e Norte:** marquise projetada (`w=2.8, d=0.55`) sustentada por 2 pares de colunas brancas cilíndricas/octogonais, com o recorte original da porta do `pokeemerald` encaixado no vão central em ambas as faces (`z = +h/2` e `z = -h/2`).
> - **Detalhes icônicos:** brasão/placa central da Battle Frontier no frontão frontal, duas pequenas bandeiras laterais azul/dourado flanqueando o pórtico sul e janelas retangulares emolduradas nas alas esquerda e direita.
> - **Altura total calibrada:** `~3.6` unidades (imponente na chegada sem tampar o caminho norte).
>
> **Texturas Originais & Paleta do `pokeemerald-expansion`:**
> - **Recorte direto do decomp:** porta dupla de entrada (`reception-gate-door.png`), frontão/placa central e molduras frontais (`reception-gate-facade.png`).
> - **Texturas pixel-art com paleta extraída:** paredes em `'plaster'` creme/pedra clara + rodapé cinza; telhado em `'shingles'` azul-ardósia/acinzentado com normal map Sobel.
>
> **Elementos Emissivos (`Bloom`):**
> - 4 janelas frontais (2 à esquerda, 2 à direita do pórtico) e 2 luminárias/arandelas nas colunas da entrada em branco-âmbar quente (`[2.2, 1.85, 1.1]`, `toneMapped={false}`).
>
> **Critério de Fidelidade Visual:**
> Ao spawnar em `(26, 63)` ou observar de `(26, 67)` olhando para o norte, o prédio deve ser imediatamente reconhecível como o portão de entrada portuário da Battle Frontier: simétrico, largo, telhado azul-ardósia nítido, pórtico acolhedor sobre `(26, 65)` e passagem visual coerente até `(26, 61)`.

- [x] **2.1 Implementar componente 3D `ReceptionGate3D.tsx` seguindo o Prompt Arquitetônico**
  - **Criar** `src/world/buildings/ReceptionGate3D.tsx`:
    - construir a geometria low-poly em `useMemo` (rodapé, corpo principal, 4 pilastras, telhado trapezoidal com beirais e frontão central, pórticos sul e norte com colunas, recorte original das portas e brasão, janelas emissivas e arandelas);
    - aplicar texturas híbridas de `buildingMaterials.ts` (`'plaster'`, `'shingles'`, `loadBuildingCutoutTexture`) com `castShadow` e `receiveShadow`.
  - **Alterar** `src/world/buildings/registry.ts`:
    - registrar `'reception-gate': ReceptionGate3D`.
  - **Como verificar:** `npm run lint` e `npm run build` passam.

- [x] **2.2 Verificar visualmente o Reception Gate no Chrome e calibrar proporções**
  - Abrir `http://localhost:4200`, teleportar via `window.__game.teleport(26, 67)` e `(26, 59)`, validar:
    - alinhamento exato das portas sul `(26, 65)` e norte `(26, 61)`;
    - silhueta do telhado, sombras no chão do cais, bloom suave das janelas e ausência de z-fighting;
    - ajustar eventuais medidas em `ReceptionGate3D.tsx` se necessário.

---

## Fase 3 — Pokémon Center (`feat/bldg-pokemon-center`)

### Prompt Arquitetônico — Pokémon Center

> **Conceito & Identidade em Pokémon Emerald:**
> O **Pokémon Center** de Hoenn (geração 3 / Emerald) é o marco universal de descanso e cura: acolhedor, limpo e instantaneamente reconhecível à distância pelo seu **telhado abobadado/curvo vermelho vibrante** coroado por um **emblema de Pokébola branco em relevo** na frente, sobre paredes brancas luminosas com vitrines amplas e porta automática de vidro.
>
> **Coordenadas, Pegada & Terraço:**
> - **ID:** `pokemon-center` (`kind: 'pokemon-center'`)
> - **Porta (`warp`):** `(59, 51)`
> - **Footprint:** `x=57, y=48, w=5, h=4` (centralizado na coluna `59`, leste da avenida principal)
> - **Terraço:** `baseY ≈ +0.04`
>
> **Silhueta & Volumes 3D:**
> - **Corpo principal (`w=4.7, d=3.6, h=1.65`):** paredes branco-pérola com rodapé cinza-azulado claro (`h=0.25`) e cantos ligeiramente chanfrados/pilastras brancas.
> - **Telhado abobadado curvo (`w=5.05, d=3.9, h=1.25`):** abóbada de berço (meio-cilindro achatado/extrudado ao longo do eixo X) em vermelho Pokémon Center saturado, com borda frontal/lateral em friso metálico cinza-claro e duas faixas brancas discretas acompanhando a curvatura.
> - **Emblema de Pokébola frontal:** medalhão branco circular/ovalado levemente saliente no centro da testa do telhado vermelho com faixa horizontal e círculo central em relevo (ou recorte original do emblema do decomp sobre placa branca).
> - **Entrada & vitrines:** porta automática central alinhada a `(59, 51)` usando o recorte original `pokemon-center-door.png` com pequena marquise translúcida/branca acima; janelas horizontais amplas nas laterais esquerda e direita da fachada frontal.
> - **Altura total calibrada:** `~2.95` unidades (compacto e clássico, permitindo ver claramente os Lounges ao norte).
>
> **Texturas Originais & Paleta do `pokeemerald-expansion`:**
> - **Recorte direto do decomp:** porta automática + placa/emblema frontal (`pokemon-center-door.png` e `pokemon-center-facade.png`).
> - **Texturas pixel-art com paleta extraída:** telhado em vermelho Emerald (`'metal-ribbed'` suave ou `'shingles'` liso com brilho sutil + normal map) e paredes em `'plaster'` branco-creme.
>
> **Elementos Emissivos (`Bloom`):**
> - Vitrines frontais (esquerda/direita) e faixa superior da porta em branco-azulado/quente convidativo (`[2.1, 2.2, 2.5]` na porta / `[2.3, 2.0, 1.5]` nas vitrines) + brilho sutil no centro do emblema Pokébola (`toneMapped={false}`).
>
> **Critério de Fidelidade Visual:**
> Visto de `(59, 53)`, o prédio deve parecer saído diretamente de um remake HD-2D de Pokémon Emerald: abóbada vermelha inconfundível, Pokébola nítida na testa do telhado, porta exatamente no tile `(59, 51)` e contraste harmonioso com o Poké Mart do outro lado da avenida.

- [x] **3.1 Implementar componente 3D `PokemonCenter3D.tsx` seguindo o Prompt Arquitetônico**
  - **Criar** `src/world/buildings/PokemonCenter3D.tsx`:
    - modelar abóbada curva (`ExtrudeGeometry` com perfil de arco suave ao longo de X), friso metálico de beiral, corpo principal com rodapé, medalhão de Pokébola em relevo na testa frontal, porta com recorte original do decomp, marquise e janelas emissivas.
  - **Alterar** `src/world/buildings/registry.ts`:
    - registrar `'pokemon-center': PokemonCenter3D`.
  - **Como verificar:** `npm run lint` e `npm run build` passam.

- [x] **3.2 Verificar visualmente o Pokémon Center no Chrome**
  - Teleportar via `window.__game.teleport(59, 53)` e `(59, 47)`, confirmar alinhamento da porta `(59, 51)`, curvatura do telhado vermelho, legibilidade da Pokébola e ausência de obstrução da calçada ao norte.

---

## Fase 4 — Poké Mart (`feat/bldg-poke-mart`)

### Prompt Arquitetônico — Poké Mart

> **Conceito & Identidade em Pokémon Emerald:**
> O **Poké Mart** faz par visual direto com o Pokémon Center do lado oeste da avenida central: mesma linguagem de loja moderna de Hoenn, porém com **telhado azul cobalto**, proporção levemente mais enxuta e a icônica **placa "MART"** em destaque sobre a entrada, acompanhada de vitrines iluminadas exibindo produtos.
>
> **Coordenadas, Pegada & Terraço:**
> - **ID:** `poke-mart` (`kind: 'poke-mart'`)
> - **Porta (`warp`):** `(51, 51)`
> - **Footprint:** `x=49, y=48, w=5, h=4` (oeste da avenida principal, simétrico ao Pokémon Center)
> - **Terraço:** `baseY ≈ +0.04`
>
> **Silhueta & Volumes 3D:**
> - **Corpo principal (`w=4.5, d=3.4, h=1.55`):** paredes branco-gelo com faixa horizontal azul-claro na base (`h=0.30`) e molduras limpas.
> - **Telhado curvo/chanfrado azul cobalto (`w=4.85, d=3.75, h=1.10`):** perfil levemente mais anguloso/trapezoidal-curvo que o Pokémon Center, com friso branco-prata no beiral.
> - **Placa "MART" em destaque:** totem/letreiro retangular azul-escuro com borda branca projetado acima do beiral frontal, mapeado com o recorte original da placa `MART` do `pokeemerald` (`poke-mart-sign.png`) com leve emissão para legibilidade.
> - **Entrada & vitrines:** porta automática alinhada a `(51, 51)` (`poke-mart-door.png`), toldo/marquise azul-branco sobre a entrada e 2 vitrines largas iluminadas na fachada sul.
> - **Altura total calibrada:** `~2.75` unidades.
>
> **Texturas Originais & Paleta do `pokeemerald-expansion`:**
> - **Recorte direto do decomp:** porta (`poke-mart-door.png`), placa `MART` (`poke-mart-sign.png`) e detalhes da fachada (`poke-mart-facade.png`).
> - **Texturas pixel-art com paleta extraída:** telhado em azul cobalto Emerald + paredes `'plaster'` branco-gelo com normal map Sobel.
>
> **Elementos Emissivos (`Bloom`):**
> - Vitrines comerciais em luz clara quente (`[2.2, 2.2, 1.9]`) e letreiro `MART` com brilho ciano-branco suave (`[1.3, 1.8, 2.5]`, `toneMapped={false}`).
>
> **Critério de Fidelidade Visual:**
> Visto de `(55, 54)` (meio da avenida entre Mart e Center), o duo azul/vermelho deve ter leitura imediata, escalas harmoniosas entre si e placas/emblemas nítidos em pixel art.

- [x] **4.1 Implementar componente 3D `PokeMart3D.tsx` seguindo o Prompt Arquitetônico**
  - **Criar** `src/world/buildings/PokeMart3D.tsx`:
    - construir corpo branco com faixa azul de rodapé, telhado curvo-chanfrado azul cobalto com beiral prata, letreiro frontal `MART` saliente com recorte original, toldo sobre `(51, 51)` e vitrines emissivas.
  - **Alterar** `src/world/buildings/registry.ts`:
    - registrar `'poke-mart': PokeMart3D`.
  - **Como verificar:** `npm run lint` e `npm run build` passam.

- [x] **4.2 Verificar visualmente o Poké Mart e o par Center + Mart no Chrome**
  - Teleportar via `window.__game.teleport(51, 53)` e `(55, 53)` para inspecionar o Mart isoladamente e o enquadramento conjunto com o Pokémon Center.

---

## Fase 5 — Battle Tower (`feat/bldg-battle-tower`)

### Prompt Arquitetônico — Battle Tower

> **Conceito & Identidade em Pokémon Emerald:**
> A **Battle Tower** é o **coração e marco monumental mais alto da Battle Frontier**, posicionada no grande terraço superior ao norte-centro da ilha. Sua arquitetura evoca uma cidadela/torre clássica grandiosa de torneios: **múltiplos níveis escalonados** em pedra marfim/branca com detalhes azuis reais e dourados, duas torres/contrafortes laterais imponentes que emolduram uma fachada central simétrica, pórtico de entrada nobre com colunas e um pináculo/coroa no topo que domina o horizonte da ilha.
>
> **Coordenadas, Pegada & Terraço:**
> - **ID:** `battle-tower` (`kind: 'battle-tower'`)
> - **Porta (`warp`):** `(72, 14)`
> - **Footprint:** `x=64, y=3, w=17, h=12` (o maior footprint vertical da ilha, centrado em `x=72.5`)
> - **Terraço:** `baseY ≈ +0.85` (terraço elevado acessível pelas escadas centrais)
>
> **Silhueta & Volumes 3D:**
> - **Base monumental / Pódio (`w=16.6, d=10.8, h=2.2`):** grande corpo horizontal em pedra marfim-claro com embasamento cinza-azulado (`h=0.45`), janelas arqueadas verticais em ritmo simétrico e alas laterais avançadas.
> - **Contrafortes / Torres gêmeas laterais (esquerda e direita, `w=3.2, d=4.2, h=4.6`):** posicionadas nos flancos (`x = ±6.4`), coroadas por telhados piramidais azuis-marinho com remate dourado, reproduzindo exatamente os dois blocos `#BB` laterais do `map.bin`.
> - **Corpo central escalonado em 3 níveis:**
>   - **Nível 2 (`w=9.8, d=7.6, h=2.3` acima da base):** fachada nobre com pilastras brancas, faixas azuis e fileira de janelas verticais iluminadas;
>   - **Nível 3 (`w=6.4, d=5.4, h=2.0` acima do nível 2):** torre superior afunilada com moldura dourada e grande emblema central da Battle Tower;
>   - **Coroa / Pináculo (`h=1.5`):** telhado escalonado azul-real com agulha/pináculo dourado no ápice.
> - **Pórtico frontal em `(72, 14)`:** grande arco/marquise central avançada sustentada por 4 colunas brancas grossas, escadinha/soleira alinhada à porta original `battle-tower-door.png` e estandartes azuis flanqueando a entrada.
> - **Altura total calibrada:** `~7.8` unidades (o edifício mais alto de toda a ilha; fica no limite norte `y=3`, onde não há caminho jogável atrás).
>
> **Texturas Originais & Paleta do `pokeemerald-expansion`:**
> - **Recorte direto do decomp:** portal frontal (`battle-tower-door.png`), fachada/brasão central (`battle-tower-facade.png`).
> - **Texturas pixel-art com paleta extraída:** paredes em `'plaster'`/`'stone-block'` marfim-claro; telhados e frisos em `'shingles'` azul-royal/marinho; detalhes em dourado-âmbar com normal map Sobel.
>
> **Elementos Emissivos (`Bloom`):**
> - Fileiras simétricas de janelas verticais nos níveis 1, 2 e 3 + luminárias do pórtico em dourado-branco quente (`[2.4, 2.0, 1.2]`) e destaque sutil no emblema/pináculo (`toneMapped={false}`).
>
> **Critério de Fidelidade Visual:**
> Ao subir as escadas do terraço norte e chegar em `(72, 17)`, a Battle Tower deve impor respeito imediato: silhueta em pirâmide escalonada de 3 andares com torres laterais azuis, proporção majestosa sem parecer "caixa lisa" e sombras nítidas projetadas sobre o terraço `+0.85`.

- [x] **5.1 Implementar componente 3D `BattleTower3D.tsx` seguindo o Prompt Arquitetônico**
  - **Criar** `src/world/buildings/BattleTower3D.tsx`:
    - modelar pódio/base, torres gêmeas laterais com telhados piramidais azuis, 2º e 3º níveis escalonados, pináculo/coroa dourada, pórtico de 4 colunas alinhado a `(72, 14)`, recorte original da entrada/brasão e janelas verticais emissivas.
  - **Alterar** `src/world/buildings/registry.ts`:
    - registrar `'battle-tower': BattleTower3D`.
  - **Como verificar:** `npm run lint` e `npm run build` passam.

- [x] **5.2 Verificar visualmente a Battle Tower no Chrome**
  - Teleportar via `window.__game.teleport(72, 17)` e `(72, 22)`, validar que a base assenta perfeitamente no terraço `+0.85` (zero buraco sob `(72, 14)`), que as sombras não têm *shadow acne* e que a torre domina o horizonte norte.

---

## Fase 6 — Battle Dome (`feat/bldg-battle-dome`)

### Prompt Arquitetônico — Battle Dome

> **Conceito & Identidade em Pokémon Emerald:**
> O **Battle Dome** é a grande arena esportiva/estádio de torneios eliminatórios (liderada pelo Frontier Brain Tucker). Fica no terraço superior noroeste da ilha e sua marca registrada é uma **enorme cúpula semiesférica metálica azul-prateada com nervuras radiais**, apoiada sobre um anel/tambor octogonal de concreto claro, com um pórtico frontal saliente estilo entrada de arena, letreiros luminosos e refletores que evocam um grande espetáculo de batalhas.
>
> **Coordenadas, Pegada & Terraço:**
> - **ID:** `battle-dome` (`kind: 'battle-dome'`)
> - **Porta (`warp`):** `(19, 17)`
> - **Footprint:** `x=13, y=7, w=13, h=11` (centralizado em `x=19.5`, com cúpula principal em `y=7..15` e pórtico frontal avançando até `y=17`)
> - **Terraço:** `baseY ≈ +0.85` (terraço elevado noroeste)
>
> **Silhueta & Volumes 3D:**
> - **Tambor / Base do estádio (`raio ≈ 5.8`, `h=1.75`, 16 segmentos):** cilindro/poliedro de 16 lados em pedra/concreto claro com anel inferior escuro (`h=0.35`), pilares perimetrais salientes a cada 45° e faixa azul-metálica no topo do tambor.
> - **Grande Cúpula Semiesférica (`raio ≈ 5.65`, `h=3.4` achatada `scaleY=0.62`, 16×10 segmentos):** cúpula metálica em azul-prateado/aço do Emerald, com **8 nervuras estruturais radiais** em relevo convergindo para uma **claraboia/anel circular no topo** (`raio ≈ 1.4`) levemente iluminado.
> - **Pórtico frontal de arena (`w=4.4, d=2.4, h=2.1`, avançando até `z = +h/2` em `(19, 17)`):** bloco retangular/trapezoidal projetado à frente do tambor com marquise curva azul, emblema/placa frontal original do `pokeemerald` (`battle-dome-facade.png`), porta central (`battle-dome-door.png`) e dois mastros/estandartes laterais flanqueando a entrada.
> - **Altura total calibrada:** `~5.2` unidades (imponente no terraço oeste, abaixo da Battle Tower).
>
> **Texturas Originais & Paleta do `pokeemerald-expansion`:**
> - **Recorte direto do decomp:** entrada principal e placa do estádio (`battle-dome-door.png` e `battle-dome-facade.png`).
> - **Texturas pixel-art com paleta extraída:** cúpula em `'metal-ribbed'` azul-prateado/aço com `metalness: 0.35, roughness: 0.45` + normal map Sobel; tambor em `'plaster'`/`'stone-block'` cinza-claro.
>
> **Elementos Emissivos (`Bloom`):**
> - Claraboia circular no ápice da cúpula em azul-branco (`[1.6, 2.2, 2.8]`), faixa de refletores/visor na marquise frontal e janelas do tambor (`toneMapped={false}`).
>
> **Critério de Fidelidade Visual:**
> Visto de `(19, 20)`, o Battle Dome deve ser inconfundivelmente um estádio coberto futurista-esportivo: cúpula azul-prateada com nervuras bem recortadas sob a luz direcional, tambor sólido assentado no terraço `+0.85` e entrada clara alinhada a `(19, 17)`.

- [x] **6.1 Implementar componente 3D `BattleDome3D.tsx` seguindo o Prompt Arquitetônico**
  - **Criar** `src/world/buildings/BattleDome3D.tsx`:
    - modelar tambor poligonal de 16 lados com contrafortes perimetrais, hemisfério achatado da cúpula (`sphereGeometry` com `phiLength = 2π, thetaLength = π/2`), 8 arcos de nervura estrutural, anel/claraboia emissiva no topo, pórtico frontal saliente com recorte original da entrada e estandartes laterais.
  - **Alterar** `src/world/buildings/registry.ts`:
    - registrar `'battle-dome': BattleDome3D`.
  - **Como verificar:** `npm run lint` e `npm run build` passam.

- [x] **6.2 Verificar visualmente o Battle Dome no Chrome**
  - Teleportar via `window.__game.teleport(19, 20)` e `(19, 18)`, validar assentamento no terraço `+0.85`, nervuras da cúpula, bloom da claraboia/marquise e alinhamento da porta `(19, 17)`.

---

## Fase 7 — Battle Palace (`feat/bldg-battle-palace`)

### Prompt Arquitetônico — Battle Palace

> **Conceito & Identidade em Pokémon Emerald:**
> O **Battle Palace** (liderado por Spenser) é um **templo/palácio oriental tradicional** cercado por jardins no sudeste da ilha, onde os Pokémon lutam por instinto e harmonia interior. Sua arquitetura remete a um santuário/pagode japonês nobre: **telhado em dois níveis com beirais amplos e pontas levemente arrebitadas**, telhas escuras/carmesim-vermelho profundo com ornamentos dourados na cumeeira, paredes claras estruturadas por vigas e colunas de madeira escura/vermelho-laca, e lanternas de pedra/papel iluminando a entrada cerimonial.
>
> **Coordenadas, Pegada & Terraço:**
> - **ID:** `battle-palace` (`kind: 'battle-palace'`)
> - **Porta (`warp`):** `(101, 56)`
> - **Footprint:** `x=96, y=50, w=11, h=7` (corpo amplo em `y=50..54` + pórtico cerimonial em `y=55..56` centrado em `x=101`)
> - **Terraço:** `baseY ≈ 0.00` (jardins sudeste da ilha)
>
> **Silhueta & Volumes 3D:**
> - **Base / Plataforma de pedra (`w=10.6, d=5.6, h=0.35`):** plataforma elevada de templo japonês com degraus frontais discretos em direção a `(101, 56)`.
> - **1º Pavimento (`w=9.8, d=4.8, h=1.85`):** paredes em estuque creme-claro quadriculadas por vigas e colunas vermelho-laca/madeira escura, com varanda estreita na frente.
> - **1º Telhado Pagode (`w=11.4, d=6.4, h=1.15`):** telhado em quatro águas amplo com abas inferiores salientes e cantos externos levemente arrebitados para cima, cumeeira e quinas com friso dourado/claro.
> - **2º Pavimento / Pavilhão superior (`w=6.2, d=3.4, h=1.35`):** recuado sobre o primeiro telhado, com treliças/janelas shoji iluminadas.
> - **2º Telhado Pagode (`w=7.8, d=4.6, h=1.20`):** cumeeira oriental pronunciada com remates dourados (*shachihoko*/ornamentos estilizados nas duas pontas da cumeeira).
> - **Pórtico frontal em `(101, 56)`:** entrada avançada (`w=3.4, d=1.6`) com telhadinho *karahafu* (arco frontal), 2 colunas vermelhas, porta original `battle-palace-door.png` e **2 lanternas orientais emissivas** flanqueando os degraus.
> - **Altura total calibrada:** `~5.4` unidades (majestoso e reconhecível de longe, com telhado em duas camadas bem recortado).
>
> **Texturas Originais & Paleta do `pokeemerald-expansion`:**
> - **Recorte direto do decomp:** porta cerimonial (`battle-palace-door.png`) e detalhes frontais/ornamentos (`battle-palace-facade.png`).
> - **Texturas pixel-art com paleta extraída:** telhados em `'shingles'` telha-oriental (tons extraídos do decomp — escuro/carmesim-telha) + paredes em `'plaster'` creme com vigas `'wood-slat'` + normal map Sobel.
>
> **Elementos Emissivos (`Bloom`):**
> - 2 lanternas orientais na entrada em âmbar quente (`[2.6, 1.8, 0.8]`) + janelas *shoji* do 1º e 2º pavimentos em brilho papel-arroz quente (`[2.1, 1.75, 1.0]`, `toneMapped={false}`).
>
> **Critério de Fidelidade Visual:**
> Visto de `(101, 59)`, o Battle Palace deve transmitir imediatamente a serenidade e grandiosidade de um santuário oriental: telhado duplo escalonado com beirais largos, colunas marcantes, lanternas brilhando com o Bloom e porta alinhada a `(101, 56)`.

- [x] **7.1 Implementar componente 3D `BattlePalace3D.tsx` seguindo o Prompt Arquitetônico**
  - **Criar** `src/world/buildings/BattlePalace3D.tsx`:
    - modelar plataforma de pedra, 1º pavimento com colunas, 1º telhado pagode com beirais arrebitados, 2º pavimento com janelas *shoji*, 2º telhado pagode com ornamentos de cumeeira, pórtico de entrada em `(101, 56)` com recorte original e par de lanternas emissivas.
  - **Alterar** `src/world/buildings/registry.ts`:
    - registrar `'battle-palace': BattlePalace3D`.
  - **Como verificar:** `npm run lint` e `npm run build` passam.

- [x] **7.2 Verificar visualmente o Battle Palace no Chrome**
  - Teleportar via `window.__game.teleport(101, 59)` e `(101, 49)`, validar silhueta do pagode duplo, brilho quente das lanternas/janelas, sombras no jardim e caminho norte desobstruído.

---

## Fase 8 — Battle Arena (`feat/bldg-battle-arena`)

### Prompt Arquitetônico — Battle Arena

> **Conceito & Identidade em Pokémon Emerald:**
> A **Battle Arena** (liderada por Greta) é um **dojo tradicional de artes marciais** onde combates são decididos em 3 turnos por Mente, Habilidade e Corpo. Diferente da opulência do Battle Palace, sua arquitetura é sóbria, robusta e marcial: **telhado estilo *irimoya* (duas águas com frontão triangular encimado por beirais largos)** em tons terrosos/telha cinza-marrom escura, estrutura de madeira espessa aparente, fachada branca contrastante e uma entrada ampla de dojo com **placa/brasão de madeira de artes marciais** sobre o portal.
>
> **Coordenadas, Pegada & Terraço:**
> - **ID:** `battle-arena` (`kind: 'battle-arena'`)
> - **Porta (`warp`):** `(95, 29)`
> - **Footprint:** `x=91, y=25, w=9, h=5` (dojo principal no pátio murado a leste)
> - **Terraço:** `baseY ≈ 0.00` (pátio em `-0.02`)
>
> **Silhueta & Volumes 3D:**
> - **Fundação de pedra (`w=8.8, d=4.8, h=0.35`):** base sólida em blocos cinza-pedra com degrau na entrada.
> - **Corpo do Dojo (`w=8.4, d=4.4, h=1.80`):** paredes branco-areia divididas por **vigas verticais e horizontais de madeira escura** em relevo, criando a grade clássica de dojo tradicional.
> - **Telhado *Irimoya* imponente (`w=9.8, d=5.6, h=1.85`):** grande telhado inclinado em duas águas largas (descendo para frente e para trás) com empenas triangulares de madeira nas laterais e uma **cumeeira espessa horizontal** destacada no topo.
> - **Frontão / Entrada de Dojo em `(95, 29)`:** beiral frontal ressaltado em triângulo (gable frontal sobre o centro da entrada) sustentado por duas vigas robustas, **placa de madeira/brasão do dojo** central (`battle-arena-facade.png`), porta deslizante ampla (`battle-arena-door.png`) e dois pequenos suportes/tochas ou lanternas baixas de madeira flanqueando a porta.
> - **Altura total calibrada:** `~4.0` unidades (sólido, largo e marcial, preservando visibilidade do pátio ao norte).
>
> **Texturas Originais & Paleta do `pokeemerald-expansion`:**
> - **Recorte direto do decomp:** porta de dojo (`battle-arena-door.png`) e placa/emblema frontal (`battle-arena-facade.png`).
> - **Texturas pixel-art com paleta extraída:** telhado em `'shingles'` escuro/terroso; vigas em `'wood-slat'` madeira escura; paredes em `'plaster'` branco-areia com normal map Sobel.
>
> **Elementos Emissivos (`Bloom`):**
> - Janelas treliçadas laterais do dojo e 2 lanternas de entrada em brilho âmbar quente (`[2.2, 1.65, 0.85]`, `toneMapped={false}`).
>
> **Critério de Fidelidade Visual:**
> Visto de `(95, 32)` dentro do pátio da Arena, o prédio deve transmitir imediatamente a estética de um dojo de lutadores — distinto do Battle Palace por ser mais compacto, robusto, com telhado *irimoya* largo de cumeeira marcante e vigas de madeira fortes.

- [x] **8.1 Implementar componente 3D `BattleArena3D.tsx` seguindo o Prompt Arquitetônico**
  - **Criar** `src/world/buildings/BattleArena3D.tsx`:
    - modelar fundação de pedra, paredes com grade de vigas de madeira em relevo, telhado *irimoya* em duas águas com cumeeira espessa, frontão triangular central sobre `(95, 29)`, porta original e placa do dojo, e janelas/lanternas emissivas.
  - **Alterar** `src/world/buildings/registry.ts`:
    - registrar `'battle-arena': BattleArena3D`.
  - **Como verificar:** `npm run lint` e `npm run build` passam.

- [x] **8.2 Verificar visualmente a Battle Arena no Chrome**
  - Teleportar via `window.__game.teleport(95, 32)` e `(95, 24)`, validar contraste claro em relação ao Battle Palace, alinhamento da porta `(95, 29)` e encaixe no pátio murado.

---

## Fase 9 — Battle Factory (`feat/bldg-battle-factory`)

### Prompt Arquitetônico — Battle Factory

> **Conceito & Identidade em Pokémon Emerald:**
> A **Battle Factory** (liderada por Noland) é um **complexo industrial/laboratório de alta tecnologia** no setor oeste da ilha, focado em aluguel e análise tática de Pokémon. Sua arquitetura rompe com os templos e casas tradicionais: são **blocos metálicos retangulares e chanfrados em cinza-aço e prata**, com faixas de sinalização verde-esmeralda/ciano, **tubulações externas, dutos de ventilação, chaminés/exaustores no telhado**, claraboia industrial e painéis/janelas de laboratório com brilho verde-ciano tecnológico.
>
> **Coordenadas, Pegada & Terraço:**
> - **ID:** `battle-factory` (`kind: 'battle-factory'`)
> - **Porta (`warp`):** `(11, 38)`
> - **Footprint:** `x=4, y=33, w=15, h=6` (complexo horizontal largo ocupando quase toda a ala oeste)
> - **Terraço:** `baseY ≈ +0.04`
>
> **Silhueta & Volumes 3D:**
> - **Nave principal horizontal (`w=14.4, d=5.2, h=2.35`):** grande bloco industrial em placas metálicas cinza-prateadas com chanfros/contrafortes metálicos verticais rhythmados ao longo da fachada e faixa de destaque verde/ciano correndo por toda a extensão.
> - **Módulo superior de laboratório (`w=8.2, d=3.6, h=1.25` sobre o teto central):** segundo volume retangular chanfrado com **claraboia inclinada / telhado dente-de-serra** e painel de ventilação.
> - **Detalhes industriais 3D:**
>   - 2 grandes **chaminés/exaustores cilíndricos** com anéis metálicos no lado esquerdo/direito do teto;
>   - **tubulações/dutos externos em L** conectando o módulo superior às laterais da nave principal;
>   - caixas de condensadores/antena curta de telemetria no teto.
> - **Baia de entrada central em `(11, 38)`:** pórtico metálico projetado (`w=3.6, d=0.9, h=2.1`) com revestimento escuro, recorte original da porta automática industrial (`battle-factory-door.png`), letreiro/visor luminoso acima (`battle-factory-facade.png`) e 2 faixas de piso/rampa de aço alinhadas ao acesso.
> - **Altura total calibrada:** `~4.4` unidades (incluindo chaminés/módulo superior), horizontal e pesadamente industrial.
>
> **Texturas Originais & Paleta do `pokeemerald-expansion`:**
> - **Recorte direto do decomp:** porta industrial (`battle-factory-door.png`) e detalhes frontais/painel (`battle-factory-facade.png`).
> - **Texturas pixel-art com paleta extraída:** casco em `'metal-ribbed'` cinza-prata/aço (`metalness: 0.4, roughness: 0.42`) + faixas verde/ciano do Emerald + normal map Sobel.
>
> **Elementos Emissivos (`Bloom`):**
> - Janelas horizontais de laboratório nas alas esquerda e direita, claraboia superior e visor sobre a entrada em ciano/verde-tecnológico (`[0.7, 2.4, 2.1]`, `toneMapped={false}`), além de 2 luzinhas de sinalização âmbar/verde nas chaminés.
>
> **Critério de Fidelidade Visual:**
> Visto de `(11, 41)`, a Battle Factory deve parecer uma instalação high-tech de pesquisa e manufatura Pokémon: larga (`15` tiles), metálica, rica em tubulações/dutos/chaminés legíveis na silhueta e com iluminação fria tecnológica contrastando com o resto da ilha.

- [x] **9.1 Implementar componente 3D `BattleFactory3D.tsx` seguindo o Prompt Arquitetônico**
  - **Criar** `src/world/buildings/BattleFactory3D.tsx`:
    - modelar nave metálica principal com contrafortes, faixa de cor, módulo superior com claraboia, 2 chaminés cilíndricas, tubulações externas em L, baia de entrada central em `(11, 38)` com recorte original e janelas/visores ciano-verde emissivos.
  - **Alterar** `src/world/buildings/registry.ts`:
    - registrar `'battle-factory': BattleFactory3D`.
  - **Como verificar:** `npm run lint` e `npm run build` passam.

- [x] **9.2 Verificar visualmente a Battle Factory no Chrome**
  - Teleportar via `window.__game.teleport(11, 41)` e `(11, 32)`, validar largura completa de `15` tiles, leitura dos tubos/chaminés, bloom ciano-verde e alinhamento exato da porta `(11, 38)`.

---

## Fase 10 — Battle Pike (`feat/bldg-battle-pike`)

### Prompt Arquitetônico — Battle Pike

> **Conceito & Identidade em Pokémon Emerald:**
> A **Battle Pike** (liderada por Pike Queen Lucy) é a **construção mais icônica, ousada e memorável de toda Hoenn**: o prédio inteiro é uma **cabeça gigante esculpida de Seviper** emergindo do solo! O jogador entra literalmente pela **boca aberta da serpente**, flanqueada por **duas presas amarelas pontiagudas** que descem até o chão; acima brilham **olhos vermelhos ferozes e inclinados**, marcas roxas/carmesim cruzam o focinho e o topo do crânio, e o corpo escamado negro-arroxeado avança para trás com volume orgânico low-poly.
>
> **Coordenadas, Pegada & Terraço:**
> - **ID:** `battle-pike` (`kind: 'battle-pike'`)
> - **Porta (`warp`):** `(42, 27)` *(boca aberta, com os 2 tiles de presas/mandíbula flanqueando em `(41, 28)` e `(43, 28)`)*
> - **Footprint:** `x=39, y=21, w=7, h=7` (centralizado em `x=42.5`, com presas/focinho avançando até a borda de `y=28`)
> - **Terraço:** `baseY ≈ 0.00` (praça oeste-central, `-0.02`)
>
> **Silhueta & Volumes 3D (Escultura Low-Poly de Seviper):**
> - **Pescoço / Corpo traseiro (`w=5.8, d=4.2, h=2.8`, parte norte do footprint):** volume cilíndrico/chanfrado inclinado de escamas negro-roxo profundo com **anéis/marcas hexagonais roxas e linhas amarelas** no dorso.
> - **Crânio / Cabeça principal (`w=6.4, d=4.8, h=3.2`):** forma esculpida angular/facetada (low-poly orgânico via `ExtrudeGeometry` ou conjunto de prismas chanfrados simétricos) afinando ligeiramente para o focinho frontal, com **arcada supraorbital pronunciada (sobrancelhas ferozes em V)** e **crista/marcas roxo-carmesim** na testa e bochechas.
> - **Mandíbula superior & Cavidade da Boca (`z = +h/2`, alinhada a `(42, 27)`):** arco de boca escura profunda (`w=2.4, h=1.8`) emoldurando o recorte original da entrada `battle-pike-door.png`, com interior escuro e língua/tapete carmesim sutil na soleira.
> - **Duas Presas Amarelas Gigantes (`x = ±1.15, z = +h/2 + 0.15`):** cones/pirâmides alongadas e levemente curvadas para dentro, em amarelo-dourado vívido com ponta afiada descendo dos cantos da mandíbula superior até quase tocar o piso, coincidindo exatamente com os tiles bloqueados `(41, 28)` e `(43, 28)`!
> - **Olhos Ferozes de Seviper (`x = ±1.65, y = 2.35, z = +1.9`):** fendas oculares anguladas em V (inclinadas para baixo em direção ao centro do focinho), em vermelho carmesim brilhante com pupila vertical escura fina.
> - **Escamas/cicatrizes características:** faixas angulares roxo-magenta nas bochechas e crista traseira em relevo.
> - **Altura total calibrada:** `~4.1` unidades (cabeça imponente e imediatamente legível em 3/4).
>
> **Texturas Originais & Paleta do `pokeemerald-expansion`:**
> - **Recorte direto do decomp:** entrada da boca (`battle-pike-door.png`) e detalhes frontais de referência (`battle-pike-facade.png`).
> - **Texturas pixel-art com paleta extraída:** corpo/crânio em `'scales'` negro-índigo/roxo escuro do Emerald + marcas roxo-magenta + presas em amarelo-marfim polido com normal map Sobel.
>
> **Elementos Emissivos (`Bloom`):**
> - **Olhos vermelhos da Seviper** em carmesim intenso (`[3.0, 0.35, 0.25]`, `toneMapped={false}`) para brilho marcante e ameaçador; leve brilho magenta nas marcas da testa (opcional/sutil `[1.2, 0.3, 1.4]`).
>
> **Critério de Fidelidade Visual:**
> Visto de `(42, 30)`, qualquer fã de Pokémon Emerald precisa reconhecer **em meio segundo** a cabeça gigante da Seviper: silhueta ameaçadora de serpente, presas amarelas enquadrando a boca-entrada em `(42, 27)` e olhos vermelhos acesos com Bloom.

- [x] **10.1 Implementar componente 3D `BattlePike3D.tsx` seguindo o Prompt Arquitetônico**
  - **Criar** `src/world/buildings/BattlePike3D.tsx`:
    - esculpir em geometria low-poly 3D (`ExtrudeGeometry` / prismas facetados simétricos) o corpo traseiro escamado, crânio angular da Seviper, sobrancelhas em V, marcas roxo-carmesim em relevo, cavidade da boca com recorte original da porta em `(42, 27)`, duas presas amarelas gigantes descendo para `(41, 28)`/`(43, 28)` e olhos vermelhos emissivos com pupila vertical.
  - **Alterar** `src/world/buildings/registry.ts`:
    - registrar `'battle-pike': BattlePike3D`.
  - **Como verificar:** `npm run lint` e `npm run build` passam.

- [x] **10.2 Verificar visualmente a Battle Pike no Chrome**
  - Teleportar via `window.__game.teleport(42, 30)`, `(38, 29)` e `(46, 29)` (vários ângulos em torno da cabeça), validar expressividade do rosto da Seviper, posição exata das presas sobre `(41, 28)`/`(43, 28)` e brilho vermelho dos olhos.

---

## Fase 11 — Battle Pyramid (`feat/bldg-battle-pyramid`)

### Prompt Arquitetônico — Battle Pyramid

> **Conceito & Identidade em Pokémon Emerald:**
> A **Battle Pyramid** (liderada por Pyramid King Brandon) coroa o extremo nordeste da ilha como uma **monumental pirâmide escalonada de arenito dourado** inspirada em zigurates/pirâmides antigas de expedição. Ela combina grandiosidade arqueológica com aura misteriosa: **5 níveis em degraus concêntricos** afunilando até um ápice dourado brilhante, frisos geométricos esculpidos em cada patamar, uma grande entrada recuada em pedra escura no eixo sul ladeada por **dois pilares/obeliscos com tochas acesas** que convidam à exploração do labirinto escuro interior.
>
> **Coordenadas, Pegada & Terraço:**
> - **ID:** `battle-pyramid` (`kind: 'battle-pyramid'`)
> - **Porta (`warp`):** `(114, 14)`
> - **Footprint:** `x=107, y=5, w=15, h=10` (base larga de 15×10 tiles no terraço nordeste)
> - **Terraço:** `baseY ≈ +0.83` (terraço elevado nordeste)
>
> **Silhueta & Volumes 3D:**
> - **5 Degraus Escalonados (Pirâmide / Zigurate):**
>   - Nível 1 (base): `w=14.6, d=9.6, h=1.05`
>   - Nível 2: `w=11.8, d=7.8, h=1.00`
>   - Nível 3: `w=9.0, d=6.0, h=0.95`
>   - Nível 4: `w=6.2, d=4.2, h=0.90`
>   - Nível 5: `w=3.6, d=2.5, h=0.80`
>   - **Ápice piramidal (`pyramidion`):** pirâmide de 4 lados (`w=2.4, h=1.35`) em ouro polido/arenito dourado coroando o topo.
> - **Frisos & Degraus frontais:** cornijas sutis em cada patamar + faixa central escalonada em arenito mais claro subindo a face sul do portal até o ápice (reproduzindo a textura geométrica da pirâmide do Emerald).
> - **Portal de entrada em `(114, 14)`:** portal monumental trapezoidal em pedra escura/dourada incrustado nos níveis 1 e 2 (`w=3.2, h=2.1`), com o recorte original `battle-pyramid-door.png` e lintel esculpido acima.
> - **Pilares / Obeliscos & Tochas:** dois pilares de arenito com ponta piramidal flanqueando a entrada (`x = ±2.1, z = +h/2 - 0.15`), encimados por **braseiros com chamas emissivas** em laranja-dourado quente.
> - **Altura total calibrada:** `~6.05` unidades (segundo marco mais alto da ilha, equilibrando o lado leste frente à Battle Tower e ao Battle Dome).
>
> **Texturas Originais & Paleta do `pokeemerald-expansion`:**
> - **Recorte direto do decomp:** portal de entrada (`battle-pyramid-door.png`) e detalhes frontais/hieróglifos (`battle-pyramid-facade.png`).
> - **Texturas pixel-art com paleta extraída:** degraus em `'stone-block'` arenito dourado/ocre do Emerald com juntas bem definidas + normal map Sobel acentuado para destacar os blocos sob o sol.
>
> **Elementos Emissivos (`Bloom`):**
> - Chamas dos 2 braseiros frontais em laranja-ouro vibrante (`[2.9, 1.55, 0.35]`), mais brilho dourado sutil no `pyramidion`/emblema superior (`[1.9, 1.6, 0.7]`, `toneMapped={false}`).
>
> **Critério de Fidelidade Visual:**
> Visto de `(114, 17)`, a Battle Pyramid deve impor presença arqueológica inconfundível: 5 degraus geométricos perfeitamente escalonados em arenito dourado, sombras dramáticas entre os patamares, tochas acesas na entrada `(114, 14)` e assentamento exato no terraço `+0.83`.

- [x] **11.1 Implementar componente 3D `BattlePyramid3D.tsx` seguindo o Prompt Arquitetônico**
  - **Criar** `src/world/buildings/BattlePyramid3D.tsx`:
    - modelar os 5 patamares escalonados com cornijas, `pyramidion` dourado no ápice, faixa central frontal escalonada, portal trapezoidal em `(114, 14)` com recorte original, 2 pilares/obeliscos flanqueando a entrada e braseiros com chamas emissivas.
  - **Alterar** `src/world/buildings/registry.ts`:
    - registrar `'battle-pyramid': BattlePyramid3D`.
  - **Como verificar:** `npm run lint` e `npm run build` passam.

- [x] **11.2 Verificar visualmente a Battle Pyramid no Chrome**
  - Teleportar via `window.__game.teleport(114, 17)` e `(114, 21)`, validar assentamento no terraço `+0.83`, definição dos 5 degraus com normal map, brilho quente das tochas e enquadramento junto à Battle Tower.

---

## Fase 12 — Ranking Hall & Exchange Service Corner (`feat/bldg-civic`)

### Prompt Arquitetônico A — Ranking Hall

> **Conceito & Identidade em Pokémon Emerald:**
> O **Ranking Hall** é o salão de recordes e hall da fama da Battle Frontier (localizado logo a leste da Battle Tower, a caminho da Battle Pyramid). Sua arquitetura é a de um **pavilhão cívico elegante e solene**: fachada simétrica em pedra clara com colunas discretas, **telhado inclinado em roxo-ameixa/vinho nobre com acabamento dourado**, placa/emblema de troféu ou coroa no frontão central e janelas altas iluminadas sugerindo galerias de recordes.
>
> **Coordenadas, Pegada & Terraço:**
> - **ID:** `ranking-hall` (`kind: 'ranking-hall'`)
> - **Porta (`warp`):** `(91, 12)`
> - **Footprint:** `x=87, y=9, w=8, h=4`
> - **Terraço:** `baseY ≈ 0.00`
>
> **Silhueta & Volumes 3D:**
> - **Corpo principal (`w=7.6, d=3.5, h=1.85`):** paredes em pedra marfim-claro com rodapé cinza e 4 pilastras frontais simétricas.
> - **Telhado em quatro águas com frontão central (`w=8.1, d=4.0, h=1.25`):** telhas em roxo/vinho (extraído do decomp) com cumeeira e frisos dourados; pequeno frontão triangular central destacando a entrada em `(91, 12)` com medalhão/troféu dourado.
> - **Entrada & janelas:** porta original `ranking-hall-door.png` em `(91, 12)` com 2 colunas baixas e 4 janelas verticais iluminadas (2 de cada lado).
> - **Altura total calibrada:** `~3.2` unidades.
>
> **Texturas & Emissivos:**
> - Recorte direto para porta/placa + `'plaster'` e `'shingles'` na paleta extraída; janelas emissivas em dourado suave (`[2.2, 1.9, 1.1]`, `toneMapped={false}`).

### Prompt Arquitetônico B — Exchange Service Corner

> **Conceito & Identidade em Pokémon Emerald:**
> O **Exchange Service Corner** é o pavilhão comercial onde os jogadores trocam **Battle Points (BP)** por decorações, itens raros e Move Tutors, situado no coração central da ilha (logo ao sul da Battle Tower). Ele tem clima de **mercado/bazar acolhedor e festivo**: telhado amplo em tons quentes/turquesa-âmbar (conforme a paleta real do decomp), **toldo listrado saliente** sobre a fachada frontal, vitrines cheias de luz quente exibindo prêmios e placa comercial destacada.
>
> **Coordenadas, Pegada & Terraço:**
> - **ID:** `exchange-corner` (`kind: 'exchange-corner'`)
> - **Porta (`warp`):** `(66, 28)`
> - **Footprint:** `x=63, y=25, w=7, h=4`
> - **Terraço:** `baseY ≈ 0.00`
>
> **Silhueta & Volumes 3D:**
> - **Corpo principal (`w=6.6, d=3.5, h=1.70`):** paredes creme-claro com detalhes em madeira/moldura colorida.
> - **Telhado duas águas amplo (`w=7.2, d=4.1, h=1.15`):** beiral largo projetado sobre a fachada sul, com placa frontal da loja centralizada acima da entrada.
> - **Toldo comercial saliente:** toldo inclinado em faixas alternadas cobrindo as vitrines esquerda e direita, flanqueando a entrada original `exchange-corner-door.png` em `(66, 28)`.
> - **Altura total calibrada:** `~2.95` unidades.
>
> **Texturas & Emissivos:**
> - Recorte direto para porta/placa + `'plaster'`/`'shingles'` na paleta real extraída do decomp; vitrines frontais amplas em luz quente convidativa (`[2.4, 2.0, 1.3]`, `toneMapped={false}`).

- [x] **12.1 Implementar `CivicBuildings3D.tsx` (`RankingHall3D` e `ExchangeCorner3D`)**
  - **Criar** `src/world/buildings/CivicBuildings3D.tsx`:
    - exportar `RankingHall3D` (pilastras, telhado quatro águas com frontão/medalhão, porta original em `(91, 12)` e 4 janelas emissivas) e `ExchangeCorner3D` (telhado duas águas, toldo listrado saliente, placa comercial, porta original em `(66, 28)` e vitrines emissivas).
  - **Alterar** `src/world/buildings/registry.ts`:
    - registrar `'ranking-hall': RankingHall3D` e `'exchange-corner': ExchangeCorner3D`.
  - **Como verificar:** `npm run lint` e `npm run build` passam.

- [x] **12.2 Verificar visualmente Ranking Hall e Exchange Service Corner no Chrome**
  - Teleportar via `window.__game.teleport(91, 14)` e `(66, 30)`, validar proporções, paletas distintas, alinhamento de portas e caminhos laterais/norte livres.

---

## Fase 13 — Scott's House, Lounges (1–9) & Entradas da Artisan Cave (`feat/bldg-lounges-caves`)

### Prompt Arquitetônico A — Scott's House

> **Conceito & Identidade em Pokémon Emerald:**
> A **Scott's House** é a casa particular do criador da Battle Frontier, empoleirada no alto terraço norte entre o Battle Dome e a Battle Tower. É um chalé costeiro elegante e acolhedor de Hoenn: telhado inclinado em duas águas em tom diferenciado (paleta real extraída), chaminé de tijolos/pedra na lateral do teto, janelas aquecidas e pequena varanda/soleira frontal.
>
> **Coordenadas, Pegada & Terraço:**
> - **ID:** `scotts-house` (`kind: 'scotts-house'`) | **Porta:** `(44, 5)` | **Footprint:** `x=41, y=3, w=6, h=3` | **Terraço:** `baseY ≈ +0.85`
> - **Altura calibrada:** `~2.65` unidades (proporção de chalé residencial no alto do terraço).

### Prompt Arquitetônico B — Battle Frontier Lounges (1 a 9)

> **Conceito & Identidade em Pokémon Emerald:**
> Os **9 Lounges / Casas da Battle Frontier** são residências costeiras e pavilhões de apoio onde treinadores descansam, trocam dicas, avaliam IVs e contratam Move Tutors. Eles seguem o estilo arquitetônico residencial de Hoenn com **três variações modulares de porte e cor de telhado** extraídas diretamente do `pokeemerald`:
> - **Casas compactas (`4×4` / `5×4`):** Lounge 1 `(60, 44)`, Lounge 3 `(121, 31)`, Lounge 4 `(53, 44)`, Lounge 6 `(61, 8, terraço +0.89)`, Lounge 7 `(5, 20)` — telhado duas águas acolhedor, chaminé pequena, 2 janelas frontais quentes e porta original.
> - **Casas largas (`7×4`):** Lounge 2 `(45, 44)`, Lounge 5 `(78, 51)`, Lounge 8 `(70, 51)` — corpo alongado, telhado duas águas largo com janela de mansarda/beiral ou frontão discreto, 3–4 janelas emissivas.
> - **Pavilhão amplo (`9×3`):** Lounge 9 `(77, 45)` — telhado baixo e comprido estilo pavilhão de registros/descanso, colunas na frente e vitrines quentes.
> - **Altura calibrada:** `~2.45` a `~2.75` unidades, preservando totalmente a visibilidade das ruas e praças ao norte de cada casa.

### Prompt Arquitetônico C — Entradas da Artisan Cave (West B1F & East 1F)

> **Conceito & Identidade em Pokémon Emerald:**
> As duas entradas da **Artisan Cave** (a caverna secreta de Smeargle sob a ilha) são **pórticos rochosos naturais escavados diretamente nos barrancos**: um arco de rocha irregular saliente da parede do penhasco com sombra profunda no vão da caverna, pedras empilhadas nas laterais e borda de vegetação/musgo sutil no topo.
>
> **Coordenadas, Pegada & Terraço:**
> - **Artisan Cave West B1F:** `id: 'artisan-cave-west'`, porta `(39, 55)`, footprint `x=38, y=54, w=3, h=2`, `baseY ≈ -0.24` (embutida no barranco que desce até a praia sul — **`clearGround: false`** para preservar o declive natural do barranco!).
> - **Artisan Cave East 1F:** `id: 'artisan-cave-east'`, porta `(84, 7)`, footprint `x=83, y=6, w=3, h=2`, `baseY ≈ 0.00` (embutida no paredão rochoso norte — **`clearGround: false`**).
> - **Silhueta 3D:** arco rochoso low-poly facetado (`w=2.8, d=1.4, h=2.1`) em `'rock-cliff'` com abertura escura profunda no centro (`z = +0.55`) alinhada ao `warp` e pedregulhos laterais integrando o pórtico ao solo do barranco.

- [x] **13.1 Implementar `LoungesAndCottages3D.tsx` (`ScottsHouse3D`, `LoungeCottage3D` e `ArtisanCaveEntrance3D`)**
  - **Criar** `src/world/buildings/LoungesAndCottages3D.tsx`:
    - exportar `ScottsHouse3D` (chalé com telhado duas águas, chaminé, janelas quentes e porta original em `(44, 5)`);
    - exportar `LoungeCottage3D` adaptando dinamicamente largura `w`, profundidade `h`, posição relativa da porta `doorX`, variações de telhado/chaminé/mansarda e a paleta individual extraída de cada um dos 9 Lounges;
    - exportar `ArtisanCaveEntrance3D` (arco rochoso facetado em `'rock-cliff'` com interior escuro profundo e pedregulhos laterais integrados ao barranco).
  - **Alterar** `src/world/buildings/registry.ts`:
    - registrar `'scotts-house': ScottsHouse3D`, `'lounge': LoungeCottage3D` e `'artisan-cave': ArtisanCaveEntrance3D` (zero prédios restantes no fallback!).
  - **Como verificar:** `npm run lint` e `npm run build` passam.

- [x] **13.2 Verificar visualmente Scott's House, Lounges (1–9) e Artisan Cave no Chrome**
  - Teleportar via `window.__game.teleport` para:
    - Scott's House `(44, 7)` (terraço `+0.85`);
    - Lounge 6 `(61, 10)` (terraço `+0.89`) e avenida dos Lounges `(53, 46)`, `(77, 47)`, `(78, 53)`, `(121, 33)`, `(5, 22)`;
    - Artisan Cave West `(39, 57)` (confirmando encaixe no barranco descendente até a praia) e East `(84, 9)`.

---

## Fase 14 — Testes de integridade, E2E no Chrome e documentação (`feat/bldg-e2e-docs`)

- [x] **14.1 Estender testes de integridade da Battle Frontier e registro 3D**
  - **Alterar** `src/logic/pokeemerald/frontierIntegrity.test.ts`:
    - validar que `frontier.json` contém `buildings` com todas as 24 construções registradas, nenhuma com `baseY <= -1.0` (garantindo que os buracos `-1.10` em portas foram eliminados), `palette` válida em todas e arquivos `public/sprites/pokeemerald/buildings/<id>-*.png` existentes no disco;
    - validar que os 25 `warps` originais permanecem 100% preservados após limpeza de pegadas.
  - **Criar** `src/world/buildings/registry.test.ts`:
    - garantir que todo `BuildingKind` presente em `BATTLE_FRONTIER_BUILDINGS` possui um componente dedicado registrado em `BUILDING_REGISTRY` (nenhum usando fallback).
  - **Como verificar:** `npm test` passa 100%.

- [x] **14.2 Estender suíte E2E Playwright para validar as construções 3D no Chrome**
  - **Alterar** `e2e/battle-frontier.spec.ts`:
    - validar que o mapa carregado expõe todas as construções 3D (`buildings.length >= 24`), renderiza sem `console.error` nem `pageerror` e sem 404 de texturas/modelos;
    - teleportar o jogador em frente a uma amostra representativa de construções em diferentes terraços (ex.: Reception Gate `(26, 66)`, Pokémon Center `(59, 53)`, Battle Tower `(72, 16)`, Battle Dome `(19, 19)`, Battle Pike `(42, 29)`, Battle Pyramid `(114, 16)`) verificando que o frame renderiza normalmente e que as paredes continuam bloqueando avanço sobre os prédios (`blocked` preservado);
    - manter a regressão `window.__game.battleSmoke('pkmn')` verde.
  - **Como verificar:** `npm run e2e` passa 100%.

- [x] **14.3 Atualizar documentação do projeto (`CLAUDE.md` e `AGENTS.md`)**
  - **Alterar** `CLAUDE.md` e `AGENTS.md`:
    - documentar `src/world/buildings/` (catálogo modular de construções 3D, `BuildingAnchor`, suporte a override `.glb` em `public/models/buildings/<id>.glb`, `buildingMaterials.ts` híbrido com texturas/paletas do `pokeemerald-expansion`) e `scripts/pokeemerald/extractBuildingTextures.ts`.
  - **Como verificar:** revisão dos arquivos + `npm run lint && npm test && npm run build`.

---

## Release (`release/003-3d-buildings`)

- [ ] **R.1 Merge de todas as branches de fase em `release/003-3d-buildings`**
  - Criar `release/003-3d-buildings` a partir da base consolidada e fazer merge `--no-ff` das 14 branches em ordem (`feat/bldg-foundation` até `feat/bldg-e2e-docs`).

- [ ] **R.2 Validação completa da suíte (import, lint, unit, build, E2E)**
  - Rodar `npm run map:import`, `npm run lint`, `npm test`, `npm run build` e `npm run e2e` sem falhas.

- [ ] **R.3 Tour visual completo no Chrome (`http://localhost:4200`)**
  - Subir o servidor na porta `4200` e inspecionar todas as 7 instalações icônicas + Reception Gate + Pokémon Center + Poké Mart + Ranking Hall + Exchange Service Corner + Scott's House + Lounges + Artisan Cave, confirmando:
    - fidelidade de cada construção ao seu Prompt Arquitetônico;
    - assentamento limpo nos terraços (`0.00`, `+0.83`, `+0.85`, `+0.89` e barranco `-0.24`);
    - zero erros no console, bloom seletivo limpo e ~60 fps no `r3f-perf`;
    - toggle `buildings3D` no Leva funcionando corretamente.

- [ ] **R.4 Abrir PR contra `main`**
  - Destacar no topo do PR as decisões tomadas (T1–T8), o resumo das 14 fases e qualquer alteração registrada abaixo.

---

## Registro de alterações

| Data | Fase / Task | Alteração | Motivo |
|---|---|---|---|
| 2026-12-03 | Fase 2 / 2.2 | Criado `src/world/buildings/buildingGeometries.ts` (`createHippedRoofGeometry`, `createGableRoofGeometry`, `createBarrelRoofGeometry`, `createChamferedBoxGeometry`). | Evitar cisalhamento (*shear*) de cilindros escalados não-uniformemente em telhados inclinados e padronizar UVs/normais limpos. |
| 2026-12-03 | Fases 2–13 | Ajustados footprints no `buildingManifest.ts` (`reception-gate`, `pokemon-center`, `poke-mart`, `ranking-hall`, `scotts-house`, `lounge-1/2/5/8/9`) e fidelidade de silhuetas após inspecionar os recortes reais de `public/sprites/pokeemerald/buildings/*-facade.png`. | Preservar 100% das árvores, bancos e canteiros vizinhos intactos e reproduzir fielmente os designs reais de Pokémon Emerald (ex.: Battle Tower de vidro e tijolos, Battle Dome branco nervurado, Battle Factory zigue-zague amarelo/aço, Battle Pike Seviper com presas/olhos e Lounge 9 como canteiro de flores). |
