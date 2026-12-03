# Spec 003 — Construções 3D da Battle Frontier (com texturas originais do Emerald)

## Contexto e relação com as Specs 001 e 002

- Na **Spec 001** construímos a base 3D/2.5D (câmera fixa 3/4, pós-processamento, Bloom, DoF, névoa, partículas e motor `@pkmn/sim`).
- Na **Spec 002** importamos o mapa completo da Battle Frontier (`128×72` tiles costurados de `BattleFrontier_OutsideWest` + `BattleFrontier_OutsideEast`) do `pokeemerald-expansion`, com animações de tiles, elevação, ledges, Brendan/May, NPCs estáticos e (no `fix.md`) relevo 3D real do solo com barrancos descendentes até o mar, escadas em degraus 3D e normal maps.

Nesta **Spec 003**, substituímos as construções planas do mapa por **modelos 3D volumétricos construídos especificamente para cada prédio da Battle Frontier**, reaproveitando diretamente as **texturas e paletas originais extraídas do `pokeemerald-expansion`**.

Diferente de uma conversão genérica, a spec dedica **uma etapa/fase exclusiva para cada construção**, aprofundando o **conceito arquitetônico** de cada instalação e registrando um **prompt descritivo detalhado em cada task** para manter o máximo de fidelidade estética ao Pokémon Emerald (em estilo HD-2D / Nintendo DS low-poly).

## Decisões tomadas

| # | Decisão | Motivo |
|---|---------|--------|
| 1 | Cada construção principal da Battle Frontier terá **uma fase própria** no `tasks.md`, contendo uma **ficha/prompt arquitetônico** (conceito, silhueta, volumes, texturas originais do `pokeemerald`, elementos emissivos e critério visual). | Pedido do usuário: focar no conceito de cada construção e salvar em formato de prompt nas tasks para garantir máxima fidelidade. |
| 2 | As construções 3D serão montadas em **geometria volumétrica low-poly no Three.js/R3F** (paredes, telhados inclinados, cúpulas, pirâmide em degraus, torres, pilares, placas), **mapeando diretamente recortes de textura e paletas reais do `pokeemerald-expansion`** (`NearestFilter`, sem mipmaps + normal map Sobel). | Mantém 100% de coesão visual com o pixel art original do Emerald, com volume 3D real, sombras corretas e iluminação direcional — sem depender obrigatoriamente de Blender para começar. |
| 3 | A arquitetura já inclui **suporte opcional a override via `.glb`** (`public/models/buildings/<id>.glb` com `useGLTF` do drei). Se um arquivo `.glb` existir para uma construção, ele substitui automaticamente a versão procedural. | Permite que qualquer construção modelada depois no Blockbench/Blender ou baixada entre sem alterar a cena nem o mapa. |
| 4 | O importador (`scripts/import-battle-frontier.ts`) limpa os tiles horizontais de telhado/parede sob cada construção 3D (preenchendo a pegada com o piso base do respectivo terraço) mantendo **100% intactas a colisão (`blocked`) e as portas (`warps`)** do `map.bin`. | Evita "prédio duplicado deitado no chão" atrás da construção 3D e garante que a porta física coincida exatamente com o tile de `warp`. |
| 5 | As construções são ancoradas na altura 3D real do seu terraço (`getEffectiveTileHeight` no tile em frente à porta), acompanhando o relevo criado no fix da Spec 002 (ex.: Battle Tower e Battle Dome assentam no terraço `+0.85`). | Garante integração física perfeita entre o solo 3D, escadas, barrancos e edificações. |
| 6 | **Texturização híbrida (Q1):** portas, letreiros, emblemas e detalhes frontais usam **recortes diretos dos metatiles originais do `pokeemerald-expansion`**, enquanto paredes laterais/traseiras e telhados 3D (curvos, inclinados, cúpulas, degraus) usam **texturas pixel-art limpas sintetizadas com a paleta exata extraída de cada prédio do decomp** + normal map Sobel. | Evita artefatos de perspectiva 2D esticada sobre geometria 3D, mantendo fidelidade absoluta às cores, portas e emblemas originais do Pokémon Emerald. |
| 7 | **Escopo focado nas construções (Q2):** árvores e palmeiras 3D ficam para a Spec 004. | Mantém a Spec 003 dedicada 100% à qualidade arquitetônica das edificações da Battle Frontier. |
| 8 | **Construções opacas com altura calibrada (Q3):** sem shader de transparência nesta spec; a altura de cada prédio é calibrada para a câmera 3/4 (`FOV 30°`) sem obstruir os caminhos ao norte. | Mantém o pipeline de materiais simples e consistente com o shadow map. |

## Objetivo

Reconstruir em 3D volumétrico todas as edificações da ilha externa da Battle Frontier com máxima fidelidade ao conceito original de Pokémon Emerald, aproveitando as texturas e paletas do `pokeemerald-expansion`:

- volume 3D real com projeção de sombras recortadas e coerentes na `DirectionalLight`;
- texturas pixel-art originais do decomp (telhados, fachadas, portas, placas, emblemas) com normal maps reagindo à luz;
- materiais emissivos seletivos (`toneMapped={false}`) apenas em janelas, letreiros, olhos da Seviper (Battle Pike), tochas/lanternas (Pyramid/Palace) e visores (Factory) para brilhar com o `Bloom`;
- manter ~60 fps em toda a ilha (`128×72` tiles).

## Catálogo conceitual das construções (1 etapa dedicada por construção)

Cada item abaixo vira uma etapa dedicada no `tasks.md` com seu **prompt arquitetônico completo**:

| Etapa | Construção | Região / Porta (`warp`) | Conceito arquitetônico (resumo) |
|-------|------------|-------------------------|----------------------------------|
| 1 | **Base 3D & Extrator de Texturas** | Infraestrutura | Extrator de amostras/atlas de textura por prédio do `pokeemerald-expansion`, limpeza limpa da pegada no chão, componente `BuildingAnchor`, registro de prédios + suporte a override `.glb` e toggle no Leva. |
| 2 | **Reception Gate** | West `(26, 61)` / `(26, 65)` | Portal de recepção monumental que liga o cais do S.S. Tidal à praça principal: corpo largo de pedra clara, telhado azul/cinza inclinado, pórtico de entrada com colunas, bandeiras da Frontier e janelas iluminadas. |
| 3 | **Pokémon Center** | East `(59, 51)` | Ícone clássico de Hoenn: telhado abobadado/curvo vermelho vibrante com emblema de Pokébola em relevo no topo frontal, paredes brancas chanfradas, porta automática de vidro e janelas laterais acolhedoras com bloom. |
| 4 | **Poké Mart** | West `(51, 51)` | Loja clássica de Hoenn: telhado curvo azul cobalto com placa "MART" destacada na fachada, paredes claras com faixa azul, vitrines luminosas e toldo sobre a entrada. |
| 5 | **Battle Tower** | East `(72, 14)` *(terraço superior)* | Marco central e prédio mais alto da ilha: torre escalonada de múltiplos andares em pedra clara/marfim e detalhes azuis/dourados, base imponente com escadaria/colunas na entrada, janelas verticais iluminadas e pináculo superior com emblema. |
| 6 | **Battle Dome** | West `(19, 17)` *(terraço superior)* | Arena de torneios estilo estádio esportivo: grande cúpula semiesférica metálica azul-prateada com nervuras/gomas estruturais sobre base octogonal/cilíndrica, marquise frontal saliente, refletores/janelas emissivas e estandartes. |
| 7 | **Battle Palace** | East `(101, 56)` | Templo/palácio oriental tradicional (inspirado em santuário japonês): telhado pagode em dois níveis com beirais curvos arrebitados, acabamento carmesim/escuro e detalhes dourados, colunas de madeira, lanternas luminosas flanqueando a entrada. |
| 8 | **Battle Arena** | East `(95, 29)` | Dojo de artes marciais clássico: telhado em duas águas sobreposto (estilo *irimoya*) em tons terrosos/telha escura, vigas de madeira aparentes, placas/estandartes de combate e entrada ampla de dojo com brasão central. |
| 9 | **Battle Factory** | West `(11, 38)` | Laboratório industrial futurista de aluguel de Pokémon: blocos metálicos angulares em cinza/prata com faixas verdes/ciano, tubulações e dutos laterais, chaminé/exaustor no teto, claraboia e janelas de laboratório brilhantes. |
| 10 | **Battle Pike** | West `(42, 27)` | A arquitetura mais icônica e excêntrica de Hoenn: **cabeça gigante de Seviper** esculpida em low-poly 3D — crânio negro/roxo escamado, presas amarelas formando os pilares da entrada ("boca aberta"), olhos vermelhos ferozes com bloom emissivo e marcas roxas/carmesim. |
| 11 | **Battle Pyramid** | East `(114, 14)` | Pirâmide monumental escalonada em arenito dourado: 4–5 níveis em degraus afunilando até o ápice com brilho dourado, frisos geométricos, portal recuado ladeado por dois pilares/obeliscos e tochas com brilho quente. |
| 12 | **Ranking Hall & Exchange Service Corner** | East `(91, 12)` e `(66, 28)` | Dois pavilhões cívicos da Frontier: **Ranking Hall** (salão de recordes elegante com telhado roxo/dourado e fachada simétrica de troféus) e **Exchange Service Corner** (pavilhão comercial acolhedor com toldo/telhado turquesa-âmbar e balcões/vitrines). |
| 13 | **Scott's House, Lounges (1–9) & Entradas da Artisan Cave** | West `(44, 5)` + Lounges + `(39, 55)` / `(84, 7)` | Casas costeiras modulares de Hoenn (telhado duas águas com variações de cor para Scott's House e os 9 Lounges, chaminé, janelas aquecidas) + pórticos rochosos 3D integrados aos barrancos nas duas entradas da Artisan Cave. |

## Escopo

### Incluído na Spec 003

- [ ] Extração automática de texturas originais por prédio (paredes, telhados, portas, janelas, placas/emblemas) diretamente dos metatiles do `pokeemerald-expansion` no `npm run map:import`.
- [ ] Limpeza precisa da pegada horizontal no `frontier.json` para cada construção 3D registrada (preenchendo o solo sob o prédio com o piso base correto do terraço e preservando `blocked` + `warps`).
- [ ] Infraestrutura 3D em `src/world/buildings/` (`BuildingAnchor`, registro modular, loader opcional `.glb` via `useGLTF`, materiais pixel-art com `NearestFilter` + normal map Sobel + emissivos para `Bloom`, e toggle de comparação no Leva).
- [ ] Modelagem 3D dedicada, etapa por etapa, de todas as construções listadas no catálogo conceitual acima, com prompt detalhado por construção no `tasks.md`.
- [ ] Testes unitários do extrator de texturas/pegadas e registro de prédios + testes E2E no Chrome validando renderização sem erros de console e colisões preservadas nas portas das 7 instalações.

### Fora da Spec 003

- Interiores das construções e transições de cena ao entrar nas portas (`warps`) — ficam para spec futura.
- Modelagem 3D de árvores/palmeiras/estátuas soltas fora das construções (salvo decisão na Q2 abaixo).
- Animações complexas de portas automáticas abrindo ao aproximar o jogador (nesta spec as portas são fechadas/emissivas estáticas).

## Impacto na arquitetura

```text
scripts/pokeemerald/
  extractBuildingTextures.ts   # extrai texturas/paletas originais por prédio e limpa a pegada no chão
src/world/buildings/
  types.ts                     # tipos de BuildingSpec, BuildingTextureSet, BuildingId
  buildingMaterials.ts         # cache de materiais pixel-art (NearestFilter + normalMap Sobel + emissivo)
  BuildingAnchor.tsx           # posicionamento no footprint + altura 3D do terraço + override opcional .glb
  registry.ts                  # mapeia id -> componente 3D dedicado
  ReceptionGate3D.tsx
  PokemonCenter3D.tsx
  PokeMart3D.tsx
  BattleTower3D.tsx
  BattleDome3D.tsx
  BattlePalace3D.tsx
  BattleArena3D.tsx
  BattleFactory3D.tsx
  BattlePike3D.tsx
  BattlePyramid3D.tsx
  CivicBuildings3D.tsx
  LoungesAndCottages3D.tsx
public/
  sprites/pokeemerald/buildings/  # texturas originais recortadas por prédio (geradas por map:import, gitignored)
  models/buildings/               # pasta opcional para overrides .glb (Blockbench/Blender)
```

## Requisitos visuais e de performance

| Aspecto | Abordagem técnica |
|---------|-------------------|
| Fidelidade de textura | Reaproveitamento direto dos tiles/paletas originais de cada prédio do `pokeemerald-expansion` com `NearestFilter` e sem mipmaps, complementado por normal map Sobel e sombreamento direcional. |
| Proporção e escala | Base ancorada exatamente no footprint real `(x, y, w, h)` da `map.bin`; altura calibrada para câmera 3/4 (`FOV 30°`) sem tampar o caminho ao norte quando o jogador passa atrás. |
| Sombras | Todas as malhas 3D usam `castShadow` e `receiveShadow`; ajustar `shadow-camera-far` e `shadow-bias` em `Lights.tsx` para evitar *shadow acne* em telhados altos (Battle Tower / Pyramid). |
| Bloom seletivo | Apenas janelas, letreiros, olhos da Battle Pike e lanternas/tochas usam material emissivo (`toneMapped={false}`, cor > 1.0). |
| Performance | Geometrias low-poly compartilhadas/memoizadas (`useMemo` com `dispose` no unmount), mantendo ~60 fps no `r3f-perf`. |

## Questões em aberto

Nenhuma — todas as decisões (Q1–Q3) foram alinhadas com o usuário. Próximo passo: gerar o `tasks.md` com uma fase dedicada e prompt arquitetônico detalhado para cada construção.
