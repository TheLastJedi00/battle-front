# Spec 004 — Cenário 3D da Battle Frontier: Árvores, Arbustos, Pedras, Canteiros, Bandeiras e Arcos

## Contexto e relação com as Specs 001, 002 e 003

- Na **Spec 001** construímos a base 3D/2.5D (câmera fixa 3/4 `FOV 30°`, pós-processamento, `Bloom`, DoF, névoa, partículas e motor `@pkmn/sim`).
- Na **Spec 002** importamos o mapa completo da Battle Frontier (`128×72` tiles de `pokeemerald-expansion`) com animações, elevação, ledges, Brendan/May, NPCs estáticos e relevo 3D real do solo (barrancos descendentes até o mar, escadas em degraus 3D e normal maps).
- Na **Spec 003** reconstruímos todas as **24 construções** da ilha em 3D volumétrico fiel aos sprites reais do Pokémon Emerald (com texturas híbridas do decomp, normal maps Sobel e `Bloom` seletivo).

Nesta **Spec 004**, completamos a tridimensionalização do ambiente externo da ilha aplicando a **mesma metodologia da Spec 003** — uma etapa dedicada por categoria com **prompt conceitual e visual detalhado salvo no `tasks.md`** — para substituir os elementos planos de cenário por modelos 3D volumétricos e vivos:

- **árvores e palmeiras** costeiras de Hoenn;
- **arbustos, sebes aparadas e vasos ornamentais**;
- **pequenas pedras, rochas costeiras e montes rochosos** (ex.: platô da Battle Pyramid);
- **canteiros de flores e jardineiras** (como os da praça da Battle Factory e avenidas);
- **bandeiras da Battle Frontier balançando ao vento** em tempo real;
- **arcos monumentais que passam por cima do personagem** (os **3 arcos de pedra da entrada norte** do Reception Gate com o emblema da Frontier e o **arco/portão do dojo da Battle Arena**).

## Decisões arquitetônicas

| # | Decisão | Motivo |
|---|---------|--------|
| 1 | Cada categoria de prop/cenário terá **uma fase dedicada** no `tasks.md`, contendo um **prompt conceitual e visual detalhado** (referência real do `pokeemerald-expansion`, silhueta 3D, paleta/textura, animação e critério de fidelidade). | Mantém exatamente o padrão de fidelidade e foco adotado na Spec 003. |
| 2 | **Detecção automática por `metatileId` real** no `scripts/import-battle-frontier.ts`: o importador identifica cada árvore, palmeira, arbusto, pedra, canteiro, bandeira e arco diretamente pelos IDs de metatile do `pokeemerald-expansion`, gera `props: PropPlacement[]` no `frontier.json`, limpa o tile achatado (e o `overhead` correspondente) substituindo pelo piso base do entorno e **preserva 100% intactas as colisões (`blocked[]`) e elevações (`elevation[]`)**. | Evita listar centenas de coordenadas manualmente, garante cobertura total dos `128×72` tiles e impede "árvores/bandeiras duplicadas" pintadas no chão abaixo do modelo 3D. |
| 3 | **Instancing (`InstancedMesh`) para props numerosos** (árvores, palmeiras, arbustos, pedras, flores/canteiros e bandeiras) + **componentes 3D dedicados para os arcos** (os 3 arcos da entrada norte e o arco da Battle Arena). | Mantém draw calls baixas e ~60–120 fps estáveis mesmo com centenas de elementos 3D espalhados pela ilha. |
| 4 | **Texturização híbrida fiel ao Emerald (`NearestFilter` + normal map Sobel):** reutiliza o sistema `buildingMaterials.ts` / `propMaterials.ts` com texturas pixel-art geradas a partir das cores reais extraídas do `pokeemerald-expansion` e recortes diretos onde houver emblemas/estampas (ex.: bandeiras da Frontier e emblema triplo dos arcos). | Mantém unidade estética absoluta entre terreno (Spec 002), prédios (Spec 003) e cenário (Spec 004). |
| 5 | **Bandeiras animadas por vento em tempo real:** tecido subdividido em malha 3D preso ao mastro (`u = 0` fixo, `u = 1` livre) com deslocamento senoidal progressivo (`onBeforeCompile` ou `ShaderMaterial` / atualização leve), fase variada por coordenada `(x, z)` e controle `windStrength` no Leva. | Dá movimento orgânico e vivo às avenidas e ao cais sem todas as bandeiras balançarem em uníssono mecânico. |
| 6 | **Arcos elevados com passagem real por baixo do personagem:** pilares laterais ancorados exatamente nos tiles `blocked` e viga/arco superior elevado acima da altura do sprite do jogador (`y ≈ 2.1–3.8`), permitindo atravessar livremente sob os 3 arcos da entrada (`x=24..28`, `y=48..60`) e sob o portão da Battle Arena (`x=92..98`, `y=36..38`), com projeção real de sombra no chão. | Reproduz fielmente a sensação de profundidade HD-2D ao caminhar sob os pórticos da ilha. |
| 7 | **Ancoragem no relevo 3D real (`terrainHeights`):** cada prop assenta exatamente na altura 3D do seu tile (`y = baseY * terrainRelief`), acompanhando terraços `+0.85` (Battle Dome, Battle Tower, Battle Pyramid, Scott's House) e nível principal `0.00`/`+0.04`. | Zero props flutuando ou afundados em desníveis. |
| 8 | **Suporte opcional a override `.glb`** (`public/models/props/<kind>.glb`) e toggles no Leva (`props3D`, `windStrength`) na pasta `Relevo 3D`. | Permite inspeção rápida e substituição futura por modelos Blockbench/Blender sem refatorar a cena. |
| 9 | **Brisa sutil na vegetação (Q1):** além das bandeiras balançando ao vento, folhas das palmeiras/árvores e flores recebem uma oscilação suave e orgânica controlada pelo mesmo `windStrength` do Leva. | Dá vida e atmosfera costeira à ilha inteira mantendo movimento leve e elegante. |
| 10 | **Mobiliário urbano incluído (Q2):** além dos 6 grupos principais, a spec inclui **placas informativas (`signposts`) e bancos de praça em 3D** em etapa dedicada. | Elimina os últimos elementos planos isolados das praças, deixando toda a Battle Frontier coerente em 3D. |
| 11 | **Arcos 100% opacos com vão calibrado (Q3):** sem shader de transparência nos arcos; a altura livre sob a viga (`y ≥ 2.2`) é calibrada para a câmera 3/4 (`FOV 30°`), mantendo sombras nítidas e pipeline simples. | Coerente com a Decisão 8 da Spec 003 e zero artefatos de ordenação alfa. |

## Objetivo

Transformar todos os elementos ambientais externos da Battle Frontier em objetos 3D volumétricos com sombras coerentes, animação de vento e passagem sob arcos:

- **Árvores e palmeiras** com volume real, troncos, copas em camadas e sombras recortadas no gramado/praça;
- **Arbustos, sebes e vasos** emoldurando avenidas, entradas de instalações e jardins;
- **Pedras, rochas costeiras e montes rochosos** integrados ao terreno (inclusive o platô arenoso da Battle Pyramid);
- **Canteiros de flores e jardineiras** com bordas 3D e flora volumétrica colorida;
- **Bandeiras da Battle Frontier** tremulando ao vento ao longo do cais, praças e muralhas;
- **Arcos monumentais** (os **3 arcos de pedra da entrada norte** e o **arco/portão do dojo da Battle Arena**) passando fisicamente por cima do personagem;
- Manter **~60+ fps** no `r3f-perf` e **zero erros de console / regressões de colisão**.

## Catálogo conceitual (1 etapa dedicada por categoria)

Cada etapa abaixo ganhará um **prompt conceitual/visual completo** no `tasks.md`:

| Etapa | Categoria | Ocorrências principais no mapa | Conceito visual 3D (resumo) |
|---|---|---|---|
| 1 | **Base 3D de Props, Detector por Metatile & Sistema de Vento** | Infraestrutura (`scripts/` + `src/world/props/`) | Detector de props por `metatileId` no `import-battle-frontier.ts` com limpeza limpa de `ground`/`overhead`, tipos `PropPlacement` em `MapData`, cache de materiais pixel-art + Sobel, shader/hook de vento e controles `props3D` / `windStrength` no Leva. |
| 2 | **Árvores & Palmeiras 3D** | Margens da ilha, praças, Poké Mart, Scott's House, Lounges, Battle Dome | Dois arquétipos icônicos de Hoenn: **Palmeira tropical da Frontier** (tronco segmentado levemente inclinado, anéis de casca e coroa de frondes arqueadas em leque verde-esmeralda) e **Árvore redonda/pinheiro de Hoenn** (tronco marrom robusto + copa volumétrica em 2–3 camadas facetadas de folhagem). |
| 3 | **Arbustos, Sebes Aparadas & Vasos** | Avenidas da Battle Pike, Battle Arena, Reception Gate, Pokémon Center, Lounges | **Sebes aparadas modulares** (blocos arredondados de folhagem densa que formam cercas-vivas contínuas), **arbustos ornamentais redondos** (praça da Battle Tower) e **vasos/floreiras de madeira escura** com duas mudas verdes arredondadas flanqueando entradas. |
| 4 | **Pequenas Pedras, Rochas & Montes Desérticos** | Platô da Battle Pyramid, arredores da Battle Arena, Scott's House e trilhas | **Pequenas pedras e rochas costeiras** facetadas em marrom-cinza com normal map de rocha + os **4 grandes montes/pedregulhos arenosos** em frente à Battle Pyramid, perfeitamente integrados ao solo 3D. |
| 5 | **Canteiros de Flores & Jardineiras** | Praça da Battle Factory (2 grandes canteiros retangulares), jardins do Battle Palace, calçadas e gramados | **Grandes canteiros elevados de pedra-pêssego com faixa carmesim** (iguais ao Lounge 9, preenchidos por flora 3D volumétrica), **jardineiras baixas de madeira** e **grupos de flores 3D coloridas** (vermelho/coral/amarelo com centro brilhante e folhinhas em cruz). |
| 6 | **Bandeiras Balançando ao Vento** | Cais/Reception Gate, avenida principal (Mart/Center), muralhas da praça e acessos | Mastro escuro com base metálica e ponteira esférica dourada + **tecido da bandeira amarela/branca com o emblema azul da Battle Frontier** recortado do decomp, deformado por onda senoidal de vento em tempo real (com variação de fase e amplitude ajustável no Leva). |
| 7 | **Arcos Monumentais & Portões Passáveis** | **3 arcos da entrada norte** (`x=23..29`, `y=48..60`) + **Arco de entrada da Battle Arena** (`x=91..99`, `y=36..38`) | **Arcos da Entrada Norte (3×):** dois pedestais de pedra escalonada azul-cinza nos lados bloqueados sustentando um grande arco semicircular de blocos claros elevado sobre o jogador, coroado na pedra-chave pelo **emblema triplo azul-e-branco da Battle Frontier**. **Arco da Battle Arena:** portão tradicional japonês de dojo com pilares de madeira dourada laterais e amplo telhado *irimoya* ardósia escuro passando alto por cima do corredor de entrada. |
| 8 | **Placas Informativas & Bancos de Praça 3D** | Entradas das 7 instalações, praças centrais, arredores dos Lounges e avenida principal | **Placas informativas metálicas/madeira** da Battle Frontier (com recorte/ilustração frontal e haste em 3D) + **bancos de praça** (assento branco/pedra ou madeira com apoios laterais) ancorados sobre o piso limpo. |
| 9 | **Integridade, E2E no Chrome & Documentação** | Testes + `CLAUDE.md` / `AGENTS.md` | Testes unitários do detector/manifesto de props, integridade do `frontier.json` e E2E Playwright validando caminhar **por baixo** dos arcos da entrada e do arco da Battle Arena, colisões preservadas nas árvores/pedras/pilares/bancos/placas e zero erros de console. |

## Escopo

### Incluído na Spec 004

- [ ] Detector automático de props por `metatileId` do `pokeemerald-expansion` no `npm run map:import` com limpeza limpa da pegada no chão/overhead (preservando `blocked[]`, `elevation[]` e `warps[]`).
- [ ] Sistema modular de props 3D em `src/world/props/` com `InstancedMesh` para performance e suporte a materiais pixel-art + normal map Sobel + vento em tempo real.
- [ ] Modelagem 3D dedicada (com prompt conceitual/visual no `tasks.md`) de: árvores & palmeiras (com brisa sutil nas folhas), arbustos/sebes/vasos, pequenas pedras & montes rochosos, canteiros de flores & jardineiras (com brisa sutil), bandeiras balançando ao vento, arcos passáveis (3 arcos da entrada norte + arco da Battle Arena) e placas informativas + bancos de praça.
- [ ] Controles `props3D` e `windStrength` no painel Leva (`Relevo 3D`).
- [ ] Testes unitários (TDD) + testes E2E no Chrome validando passagem sob os arcos, colisões preservadas e ~60+ fps.

### Fora da Spec 004

- Interiores de prédios, diálogos de NPCs e transições de `warp`.
- Sistema climático dinâmico (chuva/ciclo dia-noite) — o vento nesta spec é uma brisa constante e suave configurável no Leva.
- Física de colisão de partículas/folhas soltas caindo das árvores.

## Impacto na arquitetura

```text
src/logic/
  propCatalog.ts                 # tipos e mapeamento puro metatileId -> PropKind/variante + arcos declarativos
  propCatalog.test.ts            # testes TDD de detecção e limpeza de props
scripts/pokeemerald/
  extractProps.ts                # escaneia o grid costurado, extrai props + texturas de bandeira/emblema e limpa tiles
  extractProps.test.ts           # testes TDD do extrator de props
src/world/props/
  types.ts                       # tipos de renderização de props 3D
  propMaterials.ts               # texturas pixel-art + Sobel + material de bandeira com shader de vento
  WorldProps.tsx                 # orquestrador que renderiza todos os grupos instanciados + arcos
  TreesAndPalms3D.tsx            # InstancedMesh de palmeiras tropicais e árvores de Hoenn
  BushesAndHedges3D.tsx          # InstancedMesh de sebes aparadas, arbustos e vasos ornamentais
  RocksAndBoulders3D.tsx         # InstancedMesh de pequenas pedras, rochas costeiras e montes da Pyramid
  FlowerBeds3D.tsx               # InstancedMesh de canteiros elevados, jardineiras e tufos florais 3D
  WavingFlags3D.tsx              # mastros + bandeiras animadas ao vento com textura original da Frontier
  EntranceArches3D.tsx           # os 3 arcos monumentais da entrada norte + arco/portão da Battle Arena
  UrbanFurniture3D.tsx           # placas informativas (signposts) e bancos de praça em 3D
```

## Requisitos visuais e de performance

| Aspecto | Abordagem técnica |
|---|---|
| Fidelidade visual | Mesma linguagem pixel-art HD-2D da Spec 003 (`NearestFilter`, sem mipmaps, normal map Sobel) usando as cores e estampas reais do `pokeemerald-expansion`. |
| Passagem sob arcos | Vão livre mínimo de `~2.1` unidades sob a viga/arco para que o personagem (`height ≈ 1.4`) caminhe visualmente por baixo sem z-fighting e receba sombra projetada do arco. |
| Animação de vento | Bandeiras com malha subdividida (`6×3` segmentos) onde a amplitude cresce de `0` no mastro até `1` na ponta livre, usando fase `x * 0.7 + z * 0.5` para movimento natural e orgânico. |
| Performance | Uso rigoroso de `InstancedMesh` para todos os props repetidos (árvores, arbustos, pedras, flores, mastros), mantendo draw calls baixas e ~60+ fps no `r3f-perf`. |
| Colisões intactas | Nenhuma árvore, pedra, sebe ou pilar de arco perde sua flag `blocked`; nenhum corredor sob os arcos se torna bloqueado. |

## Questões em aberto

Nenhuma — todas as decisões (Q1–Q3) foram alinhadas com o usuário. Próximo passo: gerar o `tasks.md` com uma fase dedicada e prompt visual/arquitetônico detalhado para cada categoria de prop.
