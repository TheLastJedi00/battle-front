# Spec 004 — Cenário 3D da Battle Frontier: tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** cada fase tem sua branch `feat/<fase>`. Cada fase sai da anterior; a Fase 1 sai da branch consolidada com a Spec 003 (`main` após merge da `release/003-3d-buildings`, ou diretamente de `release/003-3d-buildings` enquanto aberta).
- **Commits:** um commit por task, no formato `<tipo>(<escopo>): <descrição>`, com tipo `feat`, `test`, `chore` ou `docs`. Exemplo: `feat(props): bandeiras da Battle Frontier balançando ao vento`.
- **Checkbox:** marcar `[x]` logo depois de concluir a task, no mesmo commit.
- **TDD:** o catálogo/detector puro de props por `metatileId` (`src/logic/propCatalog.ts`) e o extrator/limpador de tiles (`scripts/pokeemerald/extractProps.ts`) têm testes unitários escritos e commitados **antes** da implementação, em tasks separadas.
- **Fidelidade visual por prompt:** cada fase de prop (Fases 2 a 8) contém um bloco **Prompt Visual / Arquitetônico** detalhado — com referência real do `pokeemerald-expansion`, IDs de metatile medidos, silhueta 3D, paleta/textura, animação de vento e critério de fidelidade — que deve ser seguido integralmente na execução.
- **Alterações:** qualquer desvio desta lista vai para o [Registro de alterações](#registro-de-alterações), para a fase afetada e para o PR.
- **Coordenadas e escala:**
  - 1 metatile do GBA = `16×16 px` = `1.0` unidade de mundo;
  - o centro do tile `(tx, ty)` está em `(tx + 0.5, baseY * terrainRelief, ty + 0.5)`;
  - arcos passáveis elevam a face inferior da travessa/telhado para `y ≥ 2.2` acima do piso, garantindo que Brendan/May (`h ≈ 1.4`) caminhem fisicamente **por baixo** sem sobreposição e com sombra projetada.

## Decisões tomadas nas tasks

| # | Decisão | Motivo |
|---|---------|--------|
| T1 | Detecção híbrida em `src/logic/propCatalog.ts` (TypeScript puro): combina mapeamento direto por `metatileId` real do `pokeemerald-expansion` (árvores, palmeiras, sebes, vasos, pedras, montes `2×2` da Pyramid, canteiros `2×4` da Factory, flores `0x004`, bandeiras `0x39e/0x39f/0x59e/0x59f`, placas `0x003/0x26b`, bancos `0x005/0x006`) + especificações declarativas exatas para os **3 arcos monumentais da entrada norte** (`x=23..29, y=48..60`) e o **arco/portão da Battle Arena** (`x=91..99, y=36..38`). | Cobre automaticamente todas as centenas de props espalhados nos `128×72` tiles sem drift manual, enquanto dá precisão arquitetônica cirúrgica aos 4 arcos passáveis. |
| T2 | Limpeza segura no importador (`scripts/pokeemerald/extractProps.ts`): para cada prop detectado (e cada arco), substitui o tile de `ground` pelo vizinho caminhável mais próximo do mesmo terraço e zera `overhead` dos tiles pertencentes ao prop/arco — **preservando 100% intactos `blocked[]`, `elevation[]`, `behaviors[]` e `warps[]`** — e ignora qualquer célula que já pertença ao footprint de um prédio da Spec 003. | Remove totalmente o sprite achatado no chão (inclusive os arcos desenhados no `overhead`!) sem alterar a física do jogo nem interferir nos prédios 3D. |
| T3 | Extração de recortes reais de estampa do `pokeemerald-expansion`: salva `public/sprites/pokeemerald/props/frontier-flag.png` (bandeira amarela/azul da Frontier) e `frontier-sign.png` (placa informativa) durante o `npm run map:import` para uso direto nas malhas 3D. | Mantém fidelidade absoluta às estampas originais do Pokémon Emerald. |
| T4 | `InstancedMesh` para todas as categorias numerosas (palmeiras, árvores, sebes, arbustos, vasos, pedras, montes, flores, mastros, placas e bancos) com matrizes pré-computadas em `useMemo`. | Mantém draw calls baixíssimas e ~60–120+ fps mesmo com centenas de elementos 3D na ilha inteira. |
| T5 | Animação de vento em tempo real (`useFrame` + `onBeforeCompile` ou shader dedicado) nas **bandeiras** (malha subdividida `6×3` fixa no mastro `u = 0` e livre na ponta `u = 1`, fase `x * 0.7 + z * 0.5`) e **brisa sutil nas folhas** das palmeiras/árvores e flores (Decisão 9 / Q1), todas escaladas por `windStrength` no Leva (`0.0..2.0`, default `1.0`). | Movimento orgânico, contínuo e performático em GPU/instancing sem custo de reconstrução de geometria. |
| T6 | Os **4 arcos passáveis** (3 arcos da entrada norte + arco do dojo da Battle Arena) são 100% opacos (Decisão 11 / Q3) com vão livre `≥ 2.2` unidades, `castShadow` e `receiveShadow`, e limpeza de `overhead` no corredor para que o antigo sprite 2D do arco não sobreponha o personagem nem o modelo 3D. | Permite caminhar fisicamente sob os arcos vendo Brendan/May atravessar o portal sob sombra real. |
| T7 | Controles no Leva (`Relevo 3D` em `src/debug/visualControls.ts`): adicionar `props3D: true` e `windStrength: 1.0` (`0..2`, step `0.1`). | Facilita inspecionar antes/depois e calibrar a intensidade da brisa ao vivo. |
| T8 | Cada fase de prop é validada visualmente no Chrome (`http://localhost:4200`) usando `window.__game.teleport` nas regiões mais ricas daquela categoria antes de avançar para a próxima fase. | Garante coerência visual imediata com o terreno (Spec 002) e os prédios (Spec 003). |

---

## Fase 1 — Base 3D de Props, Detector por Metatile & Sistema de Vento (`feat/prop-foundation`)

- [x] **1.1 Testes unitários do catálogo e detector de props por `metatileId` (falhando)**
  - **Criar** `src/logic/propCatalog.test.ts`. Usando grids sintéticos de `metatileId` + `collision`, testar que:
    - `detectMapProps(cells, width, height, buildingRects)` detecta corretamente:
      - **palmeira** (`0x016` base com `0x0c6` / `0x00e` acima) sem gerar duplicata de sebe no `0x0c6` pertencente ao tronco da palmeira;
      - **árvore Hoenn `2×2`** (`0x1e6/0x1e7` base + `0x1fc/0x1fd` acima) como 1 única instância centrada;
      - **sebe aparada** (`0x0c6` isolado sem tronco `0x016` abaixo), **arbusto redondo** (`0x402`) e **vaso de madeira** (`0x007`);
      - **pedra costeira `1×1`** (`0x0e0`) e **monte rochoso `2×2` da Battle Pyramid** (`0x0a3/0x0a4` + `0x0ab/0x0ac`) como 1 única instância `2×2`;
      - **flor `1×1`** (`0x004`) e **canteiro elevado retangular** (bloco `0x208/0x20a/0x210/0x212/0x218/0x21a` agrupado em 1 canteiro `(x, y, w, h)`);
      - **bandeira** (`0x39e/0x39f/0x59e/0x59f`);
      - **placa informativa** (`0x003`, `0x26b`) e **banco de praça** (`0x005`, `0x006`);
      - **arcos passáveis** declarados (`ENTRANCE_ARCH_SPECS`: os 3 arcos norte do Reception Gate e o arco do dojo da Battle Arena);
    - ignora células que estejam dentro de `buildingRects` (footprints da Spec 003);
    - retorna `clearTiles` contendo exatamente os tiles de base + copa/overhead que devem ser limpos no chão.

- [x] **1.2 Implementar `src/logic/propCatalog.ts` e estender `MapData` / `frontierMap.ts`**
  - **Alterar** `src/logic/types.ts`:
    - adicionar `PropKind` (`'palm-tree' | 'round-tree' | 'hedge' | 'round-bush' | 'potted-shrub' | 'small-rock' | 'rock-mound' | 'flower-patch' | 'flower-planter' | 'flag' | 'signpost' | 'bench' | 'entrance-arch' | 'arena-arch'`), `PropPlacement` (`id`, `kind`, `variant?`, `x`, `y`, `w`, `h`, `baseY`, `rotation?`, `textureUrl?`);
    - adicionar `props?: PropPlacement[]` em `MapData`.
  - **Criar** `src/logic/propCatalog.ts`:
    - exportar `ENTRANCE_ARCH_SPECS` (3 arcos da entrada norte em `y=60, 55, 50` + arco do dojo da Battle Arena em `x=91..99, y=36..38`) e `detectMapProps(cells, width, height, buildingRects)` com toda a lógica de agrupamento multi-tile (`2×2` árvores/montes, `2×4` canteiros, `1×3` palmeiras) e deduplicação.
  - **Alterar** `src/logic/frontierMap.ts`:
    - preservar `props` ao carregar `frontier.json`.
  - **Como verificar:** `npx vitest run src/logic/propCatalog.test.ts` passa.

- [x] **1.3 Testes unitários do extrator e limpador de props (`extractProps.test.ts`, falhando)**
  - **Criar** `scripts/pokeemerald/extractProps.test.ts`. Testar que:
    - `clearPropTiles(ground, overhead, terrainHeights, terrainKinds, blocked, gridW, gridH, clearTiles, fallbackBaseY)` substitui `ground` de cada tile do prop pelo tile caminhável vizinho mais próximo (do mesmo terraço), zera `overhead` e nivela eventuais buracos `-1.10`, **sem jamais alterar `blocked[]`**;
    - para arcos passáveis (`entrance-arch`, `arena-arch`), zera `overhead` sobre todo o vão caminhável e substitui os tiles de pilares no `ground` pelo pavimento adjacente, preservando os tiles do corredor 100% livres (`blocked === false`) e os pilares bloqueados (`blocked === true`).

- [x] **1.4 Implementar `scripts/pokeemerald/extractProps.ts` e integrar em `scripts/import-battle-frontier.ts`**
  - **Criar** `scripts/pokeemerald/extractProps.ts`:
    - chamar `detectMapProps`, calcular `baseY` de cada prop a partir de `terrainHeights` (usando vizinho caminhável quando o tile do prop tiver `<= -1.0`), recortar e salvar `public/sprites/pokeemerald/props/frontier-flag.png` e `frontier-sign.png` diretamente dos metatiles reais do `pokeemerald-expansion`, executar `clearPropTiles` para remover os sprites 2D achatados e devolver `props: PropPlacement[]`.
  - **Alterar** `scripts/import-battle-frontier.ts`:
    - executar `extractAllFrontierProps` logo após `extractAllBuildingAssets`, gravar `props` no `frontier.json` e logar o total por categoria no console.
  - **Como verificar:** `npx vitest run scripts/pokeemerald/extractProps.test.ts` passa e `npm run map:import` gera `props` no `frontier.json` + PNGs em `public/sprites/pokeemerald/props/`.

- [x] **1.5 Criar sistema de materiais pixel-art, vento (`propMaterials.ts`), `WorldProps.tsx` e controles no Leva**
  - **Criar** `src/world/props/types.ts`:
    - exportar `PropGroupProps = { props: PropPlacement[]; terrainRelief: number; normalStrength: number; windStrength: number }`.
  - **Criar** `src/world/props/propMaterials.ts`:
    - gerar texturas pixel-art `32×32` (`NearestFilter`, sem mipmaps) + normal map Sobel reutilizando a convenção de `buildingMaterials.ts` para folhagem tropical, casca de palmeira/tronco, sebe aparada, pedra costeira/desértica, madeira de jardineira e pedra azul-cinza dos arcos;
    - criar helper `applyWindSwayShader(material, uniforms, { mode: 'flag' | 'foliage', amplitude })` usando `onBeforeCompile` para animar suavemente bandeiras (onda progressiva ao longo de `uv.x`) e copas/flores (brisa leve proporcional à altura local `position.y`) em GPU!
  - **Criar** `src/world/props/WorldProps.tsx`:
    - orquestrador que agrupa `map.props` por `PropKind` e delega a cada componente dedicado (inicialmente vazios/stubs preenchidos nas Fases 2–8), atualizando o uniforme `uTime` e `uWindStrength` em um único `useFrame` compartilhado!
  - **Alterar** `src/scene/constants.ts`, `src/debug/visualControls.ts` e `src/world/WorldObjects.tsx`:
    - adicionar `props3D: true` e `windStrength: 1.0` (`0..2`, step `0.1`) em `RELIEF_DEFAULTS` e na pasta `Relevo 3D` do Leva;
    - renderizar `<WorldProps>` em `WorldObjects.tsx` quando `props3D` estiver ativo.
  - **Como verificar:** `npm run lint`, `npm test` e `npm run build` passam 100%.

---

## Fase 2 — Árvores & Palmeiras 3D (`feat/prop-trees`)

### Prompt Visual & Arquitetônico — Árvores & Palmeiras 3D

> **Conceito & Identidade em Pokémon Emerald:**
> A Battle Frontier é uma ilha tropical no sul de Hoenn: suas praças, avenidas e bordas costeiras são emolduradas por **duas silhuetas icônicas de árvores**:
> 1. **Palmeira Tropical Costeira (`palm-tree`, metatiles `0x016` base / `0x0c6` meio / `0x00e` topo):** esguia, vibrante e praiana — tronco marrom-avermelhado segmentado com anéis de casca e leve curvatura, coroado por um **buquê de 6 frondes arqueadas em leque verde-esmeralda/lima** (lembrando o topo estrelado das palmeiras vistas ao lado do Poké Mart e Lounge 8) que balançam suavemente na brisa do mar.
> 2. **Árvore Redonda / Pinheiro de Hoenn (`round-tree`, metatiles `0x1e6/0x1e7` + `0x1fc/0x1fd` e árvores de borda):** frondosa e acolhedora — tronco marrom firme com base larga e **copa volumétrica em 2–3 camadas sobrepostas facetadas** em verde-esmeralda médio com topos iluminados verde-claro (como a árvore ao lado da Scott's House e nos parques da ilha).
>
> **Geometria 3D & Instancing:**
> - **Palmeira (`h ≈ 2.85` unidades, footprint `1×1`):**
>   - `InstancedMesh` de troncos: cilindro segmentado levemente afunilado (`rBottom=0.19, rTop=0.12, h=2.15`) com textura de casca anelada + normal map Sobel;
>   - `InstancedMesh` de coroa de frondes: geometria mesclada de **6 folhas arqueadas em estrela** (`y=2.0..2.85`, raio `~1.05`) + pequena camada superior de 4 brotos inclinados, com `applyWindSwayShader(..., { mode: 'foliage', amplitude: 0.08 })` e `castShadow`/`receiveShadow`.
> - **Árvore Redonda de Hoenn (`h ≈ 2.95` unidades, footprint `2×2`):**
>   - `InstancedMesh` de troncos robustos (`rBottom=0.32, rTop=0.24, h=1.05`) + raízes discretas;
>   - `InstancedMesh` de copas em **3 camadas cônicas/octogonais arredondadas empilhadas** (`r=1.08`, `r=0.92`, `r=0.62`), com textura pixel-art de folhagem em escamas de folha do Emerald (`#469e54` / `#7ed468` / `#2c6e3b`) + normal map Sobel + brisa sutil (`amplitude: 0.05`).
> - **Variação orgânica determinística:** leve rotação Y e escala `0.94..1.08` derivada de `hash(x, y)` para eliminar repetição robótica sem sair do footprint.
>
> **Critério de Fidelidade Visual:**
> Ao observar o Poké Mart `(51, 53)`, os Lounges `(68, 52)` e a Scott's House `(43, 7)`, as palmeiras e árvores devem ter volume 3D nítido, sombras recortadas sobre a praça e balanço bem suave na brisa — sem nunca invadir portas ou caminhos caminháveis.

- [x] **2.1 Implementar `TreesAndPalms3D.tsx` com `InstancedMesh` e brisa sutil**
  - **Criar** `src/world/props/TreesAndPalms3D.tsx`:
    - construir geometrias mescladas low-poly de palmeira (tronco + leque de frondes) e árvore de Hoenn (tronco + copa em 3 camadas) em `useMemo`;
    - renderizar via `InstancedMesh` com `castShadow`/`receiveShadow`, variação orgânica determinística de rotação/escala e shader de brisa suave nas copas.
  - **Alterar** `src/world/props/WorldProps.tsx`:
    - conectar `TreesAndPalms3D` para `palm-tree` e `round-tree`.
  - **Como verificar:** `npm run lint` e `npm run build` passam.

- [x] **2.2 Verificar visualmente árvores e palmeiras no Chrome**
  - Teleportar via `window.__game.teleport` para Poké Mart `(51, 53)`, Lounge 8 `(68, 52)` e Scott's House `(43, 7)`, validar sombras, proporção, ausência de sprite duplicado no chão e balanço suave das folhas.

---

## Fase 3 — Arbustos, Sebes Aparadas & Vasos (`feat/prop-bushes`)

### Prompt Visual & Arquitetônico — Arbustos, Sebes Aparadas & Vasos

> **Conceito & Identidade em Pokémon Emerald:**
> A jardinagem formal da Battle Frontier usa **três tipos distintos de vegetação baixa** que estruturam as avenidas e entradas:
> 1. **Sebes Aparadas em Fileira (`hedge`, metatile `0x0c6` sem tronco `0x016` abaixo):** cercas-vivas densas em verde-folha vibrante que correm em linha reta ao longo da entrada do Reception Gate, da avenida da Battle Pike e das laterais da Battle Arena — em 3D, blocos arredondados/chanfrados (`0.96×0.96×1.05`) com textura de folhagem pixel-art que se conectam visualmente de forma contínua em fileiras.
> 2. **Arbustos Ornamentais Redondos (`round-bush`, metatile `0x402`):** moitas esféricas/facetadas bem aparadas (`r ≈ 0.44, h ≈ 0.72`) espalhadas nos canteiros em frente à Battle Tower e praças secundárias, com topo iluminado verde-lima e sombra profunda na base.
> 3. **Vasos / Floreiras de Madeira com 2 Arbustinhos (`potted-shrub`, metatile `0x007`):** caixas retangulares baixas de madeira escura marrom (`0.88×0.36×0.66`) com moldura superior e **dois pequenos arbustos arredondados verde-esmeralda** lado a lado — marca registrada flanqueando o Pokémon Center, os Lounges e a Scott's House!
>
> **Geometria 3D & Instancing:**
> - `InstancedMesh` dedicado para cada um dos 3 subtipos, todos com `castShadow`/`receiveShadow`, textura pixel-art de folhagem + normal map Sobel e leve brisa nas folhas.
> - **Altura calibrada (`0.72..1.08`):** baixos o suficiente para manter total legibilidade dos caminhos e dos personagens atrás deles.
>
> **Critério de Fidelidade Visual:**
> Ao visitar a Battle Pike `(42, 30)`, o Pokémon Center `(59, 53)` e a Battle Tower `(72, 18)`, as fileiras de sebes, os vasos de madeira com 2 arbustinhos e as moitas redondas devem parecer jardinagem 3D impecável de parque temático HD-2D.

- [x] **3.1 Implementar `BushesAndHedges3D.tsx` com `InstancedMesh`**
  - **Criar** `src/world/props/BushesAndHedges3D.tsx`:
    - implementar `InstancedMesh` para sebes contínuas (`hedge`), arbustos redondos (`round-bush`) e floreiras de madeira escura com 2 arbustinhos (`potted-shrub`), com texturas pixel-art + normal map Sobel e brisa leve.
  - **Alterar** `src/world/props/WorldProps.tsx`:
    - conectar `BushesAndHedges3D`.
  - **Como verificar:** `npm run lint` e `npm run build` passam.

- [x] **3.2 Verificar visualmente arbustos, sebes e vasos no Chrome**
  - Teleportar para Battle Pike `(42, 30)`, Pokémon Center `(59, 53)` e Battle Tower `(72, 18)`, validando alinhamento exato sobre os tiles bloqueados e continuidade das sebes.

---

## Fase 4 — Pequenas Pedras, Rochas & Montes Desérticos (`feat/prop-rocks`)

### Prompt Visual & Arquitetônico — Pequenas Pedras, Rochas & Montes Desérticos

> **Conceito & Identidade em Pokémon Emerald:**
> A geologia da ilha aparece em **dois portes característicos**:
> 1. **Pequenas Pedras & Rochas Costeiras (`small-rock`, metatile `0x0e0`):** pedregulhos irregulares marrom-acinzentados (`~0.85×0.65×0.80`) encontrados junto à Scott's House, nos arredores da Battle Arena e em trilhas rochosas — modelados em poliedros facetados assimétricos (pedra principal + 1–2 lascas menores na base) com textura `'rock-cliff'` e normal map Sobel acentuado.
> 2. **Montes Rochosos Desérticos `2×2` da Battle Pyramid (`rock-mound`, metatiles `0x0a3/0x0a4` + `0x0ab/0x0ac`):** os **4 grandes montes de pedra/arenito** que emolduram a entrada arenosa da Battle Pyramid no platô `+0.83` (e ocorrências similares perto da Battle Arena) — cúpulas rochosas largas e estratificadas (`~1.85×1.15×1.75`) em tons marrom-terracota e topo bege-arenoso, ancoradas firmemente no solo sem flutuar.
>
> **Geometria 3D & Instancing:**
> - `InstancedMesh` para `small-rock` (poliedro low-poly facetado com variação determinística de rotação Y e escala `0.88..1.12`) e `InstancedMesh` para `rock-mound` (base rochosa estratificada + topo arenoso mais claro, `2×2` tiles).
> - Todas com `castShadow`/`receiveShadow` e `roughness: 0.92` para aparência mineral autêntica.
>
> **Critério de Fidelidade Visual:**
> No platô da Battle Pyramid `(114, 18)`, os 4 grandes montes rochosos devem dar volume dramático ao corredor de entrada arenoso, enquanto as pedras menores ao lado da Scott's House `(43, 7)` e Battle Arena `(92, 33)` complementam os barrancos com naturalidade.

- [x] **4.1 Implementar `RocksAndBoulders3D.tsx` com `InstancedMesh`**
  - **Criar** `src/world/props/RocksAndBoulders3D.tsx`:
    - modelar geometrias facetadas low-poly de `small-rock` (`1×1`) e `rock-mound` (`2×2` estratificado com topo claro) e renderizar via `InstancedMesh` com textura mineral pixel-art + normal map Sobel.
  - **Alterar** `src/world/props/WorldProps.tsx`:
    - conectar `RocksAndBoulders3D`.
  - **Como verificar:** `npm run lint` e `npm run build` passam.

- [x] **4.2 Verificar visualmente pedras e montes rochosos no Chrome**
  - Teleportar para Battle Pyramid `(114, 18)`, Scott's House `(43, 7)` e Battle Arena `(92, 34)`, validando encaixe no solo 3D, sombras e ausência de z-fighting.

---

## Fase 5 — Canteiros de Flores & Jardineiras (`feat/prop-flowers`)

### Prompt Visual & Arquitetônico — Canteiros de Flores & Jardineiras

> **Conceito & Identidade em Pokémon Emerald:**
> As flores trazem a explosão de cor tropical característica de Hoenn em **dois formatos**:
> 1. **Grandes Canteiros Elevados de Pedra-Pêssego (`flower-planter`, ex.: os 2 grandes canteiros `2×4` na praça da Battle Factory e canteiros de praça similares):** moldura chanfrada 3D em **pedra pêssego com faixa lateral carmesim** (`h ≈ 0.36`, harmonizando 100% com a estética do Lounge 9 e dos pavilhões da Battle Frontier!), leito interno de terra/folhagem verde e **dezenas de flores 3D vermelhas, corais e amarelas** brotando acima da borda e balançando levemente na brisa!
> 2. **Tufos / Jardineiras de Flores de Chão (`flower-patch`, metatile `0x004`):** agrupamentos de **3 a 4 flores 3D em relevo** (folhas verdes em cruz na base + hastes curtas + pétalas rosa-coral/vermelho com miolo amarelo-claro brilhante, `h ≈ 0.28..0.38`) decorando os jardins do Battle Palace, calçadas do Pokémon Center, praça da entrada e gramados — **mantendo o tile 100% caminhável** quando `blocked === false`!
>
> **Geometria 3D & Instancing:**
> - **Canteiros elevados (`flower-planter`):** bordas perimetrais chanfradas (`w × h`) + leito interno verde + instâncias densas de cabeças de flores 3D preenchendo o interior com brisa suave.
> - **Tufos de flores (`flower-patch`):** `InstancedMesh` de tufos florais (base foliar + pétalas coloridas em 3 variantes cromáticas do Emerald: coral-rosa, vermelho-vivo e amarelo-sol) com `applyWindSwayShader(..., { mode: 'foliage', amplitude: 0.05 })`.
>
> **Critério de Fidelidade Visual:**
> Na praça da Battle Factory `(11, 41)`, nos jardins do Battle Palace `(101, 59)` e nas laterais da entrada `(26, 57)`, os canteiros devem saltar em 3D com bordas nítidas e flores volumosas coloridas balançando suavemente ao vento.

- [x] **5.1 Implementar `FlowerBeds3D.tsx` (canteiros elevados + tufos florais 3D)**
  - **Criar** `src/world/props/FlowerBeds3D.tsx`:
    - renderizar os canteiros elevados retangulares (`flower-planter`) com moldura pêssego/carmesim + preenchimento floral 3D, e os tufos florais (`flower-patch`) via `InstancedMesh` com brisa sutil.
  - **Alterar** `src/world/props/WorldProps.tsx`:
    - conectar `FlowerBeds3D`.
  - **Como verificar:** `npm run lint` e `npm run build` passam.

- [x] **5.2 Verificar visualmente canteiros e flores no Chrome**
  - Teleportar para Battle Factory `(11, 41)`, Battle Palace `(101, 59)` e Reception Gate `(26, 57)`, confirmando volume dos canteiros, cores vibrantes e que o jogador caminha normalmente sobre flores caminháveis.

---

## Fase 6 — Bandeiras Balançando ao Vento (`feat/prop-flags`)

### Prompt Visual & Arquitetônico — Bandeiras Balançando ao Vento

> **Conceito & Identidade em Pokémon Emerald:**
> Ao longo do cais do Reception Gate, da avenida central em frente ao Poké Mart e Pokémon Center, e das muralhas das praças, fileiras de **bandeiras oficiais da Battle Frontier** marcam o ritmo festivo de torneio da ilha:
> - **Mastro metálico esguio escuro (`h ≈ 1.75`, `r ≈ 0.045`)** fincado em uma pequena base circular de pedra/metal e coroado por uma **esfera dourada brilhante no topo**.
> - **Tecido da bandeira (`w ≈ 0.95, h ≈ 0.62`, `doubleSided`)** preso ao topo do mastro na borda esquerda (`u = 0`) e esvoaçando livremente para a direita (`u = 1`), mapeado com a **estampa real da bandeira amarela/branca com o emblema azul da Battle Frontier** extraída do `pokeemerald-expansion` (`frontier-flag.png`, `NearestFilter`).
>
> **Animação Real de Vento em 3D:**
> - Geometria de pano subdividida (`PlaneGeometry(0.95, 0.62, 8, 4)`) transladada para que `x = 0` coincida exatamente com o mastro!
> - **Vertex shader de vento (`onBeforeCompile` ou `ShaderMaterial` com iluminação Lambert/Standard):**
>   - `pin = clamp(localX / flagW, 0.0, 1.0)` (zero movimento no mastro, amplitude máxima na ponta livre);
>   - onda viajante `sin(uTime * 4.2 - localX * 5.5 + aPhase) * 0.16 * uWindStrength * pin` em `z` + leve drapeado vertical `cos(uTime * 3.1 - localX * 4.0 + aPhase) * 0.04 * uWindStrength * pin` em `y`;
>   - `aPhase` único por bandeira (`x * 0.73 + z * 0.51`) para que toda uma fileira de bandeiras forme uma **onda de vento orgânica atravessando a avenida**!
>
> **Critério de Fidelidade Visual:**
> Olhando a avenida do Poké Mart / Pokémon Center `(55, 53)` e a entrada norte `(26, 57)`, as bandeiras devem tremular continuamente com fluidez, exibindo o emblema da Battle Frontier legível e respondendo imediatamente ao slider `windStrength` no Leva.

- [x] **6.1 Implementar `WavingFlags3D.tsx` com mastros instanciados e pano animado por vento**
  - **Criar** `src/world/props/WavingFlags3D.tsx`:
    - renderizar bases, mastros e ponteiras douradas via `InstancedMesh` (`castShadow`);
    - renderizar os tecidos subdivididos (`8×4`) com `DoubleSide`, textura original `frontier-flag.png` (`NearestFilter`), atributo/fase por bandeira e shader de ondulação de vento acoplado a `uTime` e `windStrength`.
  - **Alterar** `src/world/props/WorldProps.tsx`:
    - conectar `WavingFlags3D`.
  - **Como verificar:** `npm run lint` e `npm run build` passam.

- [x] **6.2 Verificar visualmente as bandeiras balançando ao vento no Chrome**
  - Teleportar para `(55, 53)` e `(26, 57)`, confirmar movimento suave e defasado entre bandeiras vizinhas, legibilidade do emblema e resposta do slider `windStrength` (incluindo `0` = parado e `2` = vento forte).

---

## Fase 7 — Arcos Monumentais & Portões Passáveis (`feat/prop-arches`)

### Prompt Arquitetônico A — Os 3 Arcos Monumentais da Entrada Norte (Reception Gate)

> **Conceito & Identidade em Pokémon Emerald:**
> Logo ao sair pela porta norte do Reception Gate (`y=61`), o jogador percorre uma **alameda cerimonial enquadrada por 3 grandes arcos de pedra em sequência** (`y=60`, `y=55`, `y=50`) que anunciam a chegada à Battle Frontier. Cada arco **passa fisicamente por cima do personagem**, criando uma entrada cinematográfica inesquecível!
>
> **Coordenadas, Pegada & Vão Livre:**
> - **Arco 1 (Sul):** pilares bloqueados em `(24, 60)` e `(28, 60)`, vão livre sob o arco em `x=25..27` (`baseY ≈ 0.04`).
> - **Arco 2 (Meio):** pilares bloqueados em `(24, 55)` e `(28, 55)`, vão livre sob o arco em `x=25..27` (`baseY ≈ 0.04`).
> - **Arco 3 (Norte):** pilares bloqueados em `(24, 50)` e `(28, 50)`, vão livre sob o arco em `x=25..27` (`baseY ≈ 0.04`).
> - **Vão livre vertical:** `y = 0` até `y = 2.35` no centro do arco (Brendan/May `h ≈ 1.4` passam com folga total por baixo!).
>
> **Silhueta & Volumes 3D (fiel ao sprite real capturado em `entrance-arches.png`):**
> - **Dois Pedestais Escalonados de Pedra Azul-Cinza (`x = ±2.0`, `w=1.1, d=1.1, h=1.45`):** base larga em pedra cinza-azulada clara (`#b8c6db` / `#7d8ea8`) com moldura escura intermediária e capitel escalonado sustentando a nascença do arco.
> - **Arco Semicircular Esculpido em Blocos de Pedra (`raio ≈ 2.0`, `espessura ≈ 0.65`, `profundidade ≈ 0.85`, 9 aduelas/blocos facetados):** curva elegante em pedra clara azul-gelo com frisos de junta entre blocos (`'stone-block'` + normal map Sobel), subindo de `y=1.35` nas laterais até `y=3.35` no fecho central.
> - **Pedra-Chave com Emblema Triplo da Battle Frontier (`x=0, y=3.15, z=+0.45`):** medalhão esculpido em 3D com os **3 anéis azuis-e-brancos da Battle Frontier** brilhando sutilmente na face sul (voltada para quem entra na ilha!) e na face norte!
> - **Sombras:** `castShadow` e `receiveShadow` ativos — projetando o arco recortado diretamente sobre o pavimento branco e sobre o jogador quando ele atravessa por baixo!

### Prompt Arquitetônico B — Arco / Portão de Entrada do Dojo da Battle Arena

> **Conceito & Identidade em Pokémon Emerald:**
> Antes de pisar no pátio de madeira da Battle Arena (`(95, 29)`), o desafiante atravessa um **imponente portão tradicional japonês de dojo (estilo *kabukimon* / *torii* coberto)** em `x=91..99, y=36..38` que **passa fisicamente por cima do personagem**, em perfeita harmonia arquitetônica com o telhado ardósia e a madeira dourada da Battle Arena 3D (Spec 003)!
>
> **Coordenadas, Pegada & Vão Livre:**
> - **Pilares laterais bloqueados:** esquerda em `x=91, y=37..38`, direita em `x=99, y=37..38` (ou `x=92` e `x=98` alinhados exatamente às colunas da cerca do dojo).
> - **Corredor livre sob o portão:** `x=93..97, y=36..38` (`baseY ≈ 0.00`), vão livre vertical `≥ 2.3` unidades.
>
> **Silhueta & Volumes 3D:**
> - **Dois pares de Pilares Grossos de Madeira Dourada (`#d4a154`)** assentados sobre sapatas de pedra cinza nas laterais bloqueadas, conectados por vigas transversais altas (*nuki* e *kasagi*) em madeira dourada com suportes (*dougong*) escuros.
> - **Amplo Telhado *Irimoya* em Telhas Ardósia Escuras (`#4b536b`, `w=9.4, d=2.8, h=1.45`):** exatamente o mesmo material `'metal-ribbed'` ardósia da `BattleArena3D.tsx` (com cumeeira escura espessa e remates dourados nas pontas), suspenso a `y = 2.35..3.85` sobre o corredor!
> - **Placa / Brasão central do Dojo** pendurado sob o beiral central acima da passagem (`y ≈ 2.25`).
>
> **Critério de Fidelidade Visual:**
> Ao caminhar de `(26, 61)` até `(26, 47)` (passando sob os **3 arcos** da entrada norte) e de `(95, 40)` até `(95, 32)` (passando sob o **arco da Battle Arena**), o jogador deve desaparecer brevemente sob a travessa alta e reaparecer do outro lado sem colisão indevida, com sombra real projetada no chão e zero resto de sprite 2D no `overhead`.

- [x] **7.1 Implementar `EntranceArches3D.tsx` (3 arcos da entrada norte + arco da Battle Arena)**
  - **Criar** `src/world/props/EntranceArches3D.tsx`:
    - implementar `FrontierStoneArch3D` (pedestais escalonados, arco segmentado em aduelas de pedra clara com normal map Sobel, emblema triplo azul-e-branco da Frontier na pedra-chave, vão livre `≥ 2.35`);
    - implementar `BattleArenaGateArch3D` (pilares de madeira dourada sobre bases de pedra, vigas altas, telhado *irimoya* ardósia com remates dourados e brasão do dojo suspenso acima do corredor livre `≥ 2.3`);
    - renderizar cada arco ancorado em seu `baseY * terrainRelief` com `castShadow`/`receiveShadow`.
  - **Alterar** `src/world/props/WorldProps.tsx`:
    - conectar `EntranceArches3D` para `entrance-arch` e `arena-arch`.
  - **Como verificar:** `npm run lint` e `npm run build` passam.

- [x] **7.2 Verificar visualmente os 3 arcos da entrada e o arco da Battle Arena no Chrome (passando por baixo)**
  - Teleportar para `(26, 60)` e caminhar com `ArrowUp` passando fisicamente **por baixo dos 3 arcos** até `(26, 48)`;
  - Teleportar para `(95, 39)` e caminhar com `ArrowUp` passando fisicamente **por baixo do arco da Battle Arena** até `(95, 33)`;
  - validar altura do vão, sombras sobre o piso/personagem, colisão preservada nos pilares laterais e zero artefatos do `overhead` antigo.

---

## Fase 8 — Placas Informativas (`signposts`) & Bancos de Praça 3D (`feat/prop-urban`)

### Prompt Visual & Arquitetônico — Placas Informativas & Bancos de Praça 3D

> **Conceito & Identidade em Pokémon Emerald:**
> Complementando as praças e avenidas da Battle Frontier (Decisão 10 / Q2), dois pequenos elementos urbanos dão o acabamento final de parque:
> 1. **Placas Informativas da Battle Frontier (`signpost`, metatiles `0x003` e `0x26b`):** pequenas placas metálicas/esmalte azul-e-branco sobre um pedestal cinza-escuro (`w=0.72, h=0.95, d=0.22`) em frente a cada uma das 7 instalações (Battle Tower, Dome, Palace, Arena, Factory, Pike, Pyramid) e encruzilhadas — moldura metálica chanfrada + painel frontal mapeado com o recorte real `frontier-sign.png` do `pokeemerald-expansion`!
> 2. **Bancos de Praça (`bench`, metatiles `0x005` e `0x006`):** bancos limpos de pedra/madeira branca-cinza (`w=0.92, d=0.56, h=0.48`, com encosto sutil ou assento plano de praça e 2 apoios laterais escuros) distribuídos próximos aos Lounges, Pokémon Center e Scott's House.
>
> **Geometria 3D & Instancing:**
> - `InstancedMesh` para pedestais/molduras de placas + faces frontais com `frontier-sign.png`, e `InstancedMesh` para bancos de praça (`castShadow`/`receiveShadow`).
>
> **Critério de Fidelidade Visual:**
> As placas na entrada de cada instalação (Battle Tower `(69, 17)`, Battle Pike `(45, 30)`, Battle Arena `(92, 34)`) e os bancos junto ao Lounge 1 `(58, 43..44)` devem ter presença 3D nítida e proporcional ao sprite de Brendan/May.

- [x] **8.1 Implementar `UrbanFurniture3D.tsx` (placas informativas e bancos de praça)**
  - **Criar** `src/world/props/UrbanFurniture3D.tsx`:
    - implementar `InstancedMesh` de placas informativas (`signpost` com recorte `frontier-sign.png`) e bancos de praça (`bench`), ancorados no relevo 3D real.
  - **Alterar** `src/world/props/WorldProps.tsx`:
    - conectar `UrbanFurniture3D` para `signpost` e `bench`.
  - **Como verificar:** `npm run lint` e `npm run build` passam.

- [x] **8.2 Verificar visualmente placas informativas e bancos no Chrome**
  - Teleportar para Battle Tower `(70, 18)`, Battle Arena `(93, 34)` e Lounge 1 `(59, 45)`, validar legibilidade das placas, proporção dos bancos e zero sobreposição com o chão antigo.

---

## Fase 9 — Testes de integridade, E2E no Chrome e documentação (`feat/prop-e2e-docs`)

- [x] **9.1 Estender testes de integridade do mapa importado com os props 3D**
  - **Alterar** `src/logic/frontierIntegrity.test.ts`:
    - validar que `frontier.json` contém `props` populado com todas as categorias (`palm-tree`, `round-tree`, `hedge`, `potted-shrub`, `small-rock`, `rock-mound`, `flower-patch`, `flower-planter`, `flag`, `entrance-arch` = 3, `arena-arch` = 1, `signpost`, `bench`);
    - validar que os corredores sob os 3 arcos da entrada norte (`x=25..27, y=48..60`) e sob o arco da Battle Arena (`x=93..97, y=36..38`) permanecem caminháveis (`blocked === false`) e com `overhead === 0` (sem sprite 2D sobrando);
    - validar que `public/sprites/pokeemerald/props/frontier-flag.png` e `frontier-sign.png` existem no disco.
  - **Como verificar:** `npm test` passa 100%.

- [x] **9.2 Estender suíte E2E Playwright validando props 3D e passagem sob os arcos no Chrome**
  - **Alterar** `e2e/battle-frontier.spec.ts`:
    - validar que `map.props` está carregado com arcos (`entrance-arch` e `arena-arch`), bandeiras, árvores, pedras, canteiros e placas, sem `404` em `/sprites/pokeemerald/props/` e sem erros de console;
    - testar caminhada real **por baixo de um dos 3 arcos da entrada norte** (ex.: teleportar para `(26, 60)` e andar com `ArrowUp` atravessando sob o arco em `y=56..59`) confirmando que o jogador avança sem bloqueio;
    - testar caminhada real **por baixo do arco da Battle Arena** (ex.: teleportar para `(95, 39)` e andar com `ArrowUp` atravessando `y=38..36`) confirmando passagem livre;
    - confirmar que a colisão contra uma árvore/palmeira ou pilar de arco continua bloqueada (`blocked` preservado) e que `battleSmoke('pkmn')` segue verde.
  - **Como verificar:** `npm run e2e` passa 100%.

- [x] **9.3 Atualizar documentação do projeto (`CLAUDE.md` e `AGENTS.md`)**
  - **Alterar** `CLAUDE.md` e `AGENTS.md`:
    - documentar `src/logic/propCatalog.ts`, `scripts/pokeemerald/extractProps.ts` e `src/world/props/` (props 3D instanciados, bandeiras/folhagem animadas por shader de vento, 3 arcos da entrada + arco da Battle Arena passáveis por cima do personagem, placas e bancos).
  - **Como verificar:** `npm run lint`, `npm test` e `npm run build` passam 100%.

---

## Release (`release/004-3d-props`)

- [x] **R.1 Merge de todas as branches de fase em `release/004-3d-props`**
  - Criar `release/004-3d-props` a partir de `release/003-3d-buildings` (ou `main`) e fazer merge `--no-ff` das 9 branches em ordem (`feat/prop-foundation` até `feat/prop-e2e-docs`).

- [x] **R.2 Validação completa da suíte (import, lint, unit, build, E2E)**
  - Rodar `npm run map:import`, `npm run lint`, `npm test`, `npm run build` e `npm run e2e` sem falhas.

- [x] **R.3 Tour visual completo no Chrome (`http://localhost:4200`)**
  - Inspecionar todas as categorias na ilha:
    - passar por baixo dos **3 arcos da entrada norte** e do **arco da Battle Arena**;
    - observar **bandeiras balançando ao vento** na avenida do Mart/Center e no cais (testando `windStrength` e `props3D` no Leva);
    - validar **árvores/palmeiras**, **sebes/arbustos/vasos**, **pedras/montes da Pyramid**, **canteiros da Factory/Palace** e **placas/bancos**, confirmando ~60+ fps e zero erros de console.

- [ ] **R.4 Abrir PR contra `main`**
  - Destacar no topo do PR as decisões tomadas (T1–T8), o resumo das 9 fases e qualquer alteração registrada abaixo.

---

## Registro de alterações

| Data | Fase / Task | Alteração | Motivo |
|---|---|---|---|
| 2026-12-03 | Fase 1 / 1.5 | Exportado `sharedWindUniforms` em nível de módulo em `src/world/props/propMaterials.ts` (padrão igual ao `playerVisual.ts`). | Compatibilidade estrita com `react-hooks/immutability` do React 19 sem alocar novos uniforms por render. |
| 2026-12-03 | Fase 2 / 2.1 | Criado utilitário `src/world/props/propGeometries.ts` (`mergePropGeometries`). | Mesclar sub-partes low-poly (troncos, frondes de palmeira, copas em 3 camadas, arbustos, pedras, mastros, placas e bancos) em geometrias únicas para `InstancedMesh`. |
| 2026-12-03 | Fases 4 e 6 | Aprimorado `findCleanFloorIndex` em `scripts/pokeemerald/extractProps.ts` com votação majoritária de vizinhos e correção de `TERRAIN_KIND_ID.plaza === 2`. | Garantir que bandeiras, palmeiras e arcos sobre a praça branca recebam exatamente o piso branco da praça (sem manchas de grama). |
