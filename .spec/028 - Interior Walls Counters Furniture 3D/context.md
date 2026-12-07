# Spec 028 — Correção da Leitura de Paredes e Estrutura 3D dos Interiores (Paredes, Balcões e Móveis)

## Contexto e relação com as Specs 007–027

- As **Specs 007–027** entregaram os **47 interiores** da Battle Frontier (todas as 25 portas externas), com scripts, diálogos, áudio e props 3D por facility (`BattleTowerProps3D`, `BattleDomeProps3D`, …, `LoungeProps3D`).
- Todos os interiores usam o mesmo pipeline: `scripts/pokeemerald/extractInteriorMap.ts` → `public/maps/interiors/<slug>.json` → `parseInteriorMap` (`src/logic/interiorMap.ts`) → `Ground.tsx` (com `textureMode: 'original'`) + `OverheadLayer.tsx` + `InteriorScene.tsx`.
- **Esta spec corrige um erro estrutural comum aos 47 interiores e termina a parte 3D que ficou pendente nas Specs 007–027**: paredes de fundo, balcões e móveis.

## Problema

### 1. Paredes de fundo interpretadas como piso

- O decoder do `map.bin` (`parseMapBin`) está **correto**: os bits de metatile, colisão e elevação extraídos batem com o arquivo original (verificado em `BattleFrontier_BattlePalaceLobby` e `BattleFrontier_BattleDomeBattleRoom`).
- O erro está na **interpretação**: todo metatile é desenhado como um quad plano no chão (`buildAtlasLayerGeometry`, `y = 0`). No GBA, as primeiras linhas de cada sala são a **arte da parede de fundo** vista em 3/4. No nosso 3D elas ficam **deitadas no piso**, e a parede procedural de `InteriorScene.tsx` fica em `z = 0`, atrás delas.
- Consequências visíveis:
  - A sala parece ter de 1 a 5 linhas de "piso" com desenho de parede.
  - Props manuais foram posicionados em cima dessa arte. Por exemplo, as estantes de `LoungeProps3D` ficam em `z = 1.2`, dentro das linhas de parede.
  - A camada `overhead` das paredes (topo, molduras) flutua a `y = 0.04` sobre o piso.
- Detectar parede só pela colisão **não basta**. Dados levantados dos 47 mapas:

| Situação | Exemplos |
|---|---|
| Linhas superiores 100% bloqueadas (caso simples) | Lounges 1/3/4/6/7/8/9 (3 linhas), Pike (3), Pyramid Lobby (3), Arena (3), Dome Lobby (5), Artisan Cave 1F (5), Tower Lobby (2), Mart (2), Pokémon Center (2) |
| Parede **sem colisão** (sala de cutscene) | `battle-dome-battle-room` (nenhum tile bloqueado), `battle-tower-elevator`, `battle-pyramid-floor` |
| Linha 0 livre, mas inalcançável | `battle-palace-lobby`, `battle-palace-corridor`, `battle-factory-pre-battle-room` |
| Paredes internas no meio da sala | `battle-factory-lobby`, `battle-palace-lobby`, `battle-pike-lobby` |

### 2. Balcões incompletos e duplicados

- Só **7 dos 47 mapas** têm tiles `MB_COUNTER` (`0x80`):

| Mapa | Tiles `MB_COUNTER` | Balcão 3D hoje |
|---|---:|---|
| `battle-tower-lobby` | 19 | `CounterBlock` próprio em `BattleTowerProps3D` |
| `exchange-service-corner` | 15 | Cópia própria em `ExchangeProps3D` |
| `battle-factory-lobby` | 12 | **Nenhum** |
| `reception-gate` | 8 | Cópia própria em `ReceptionGateProps3D` |
| `pokemon-center-2f` | 8 | Caixas fixas em `PokemonCenterProps3D` |
| `poke-mart` | 3 | L fixo em coordenadas manuais em `PokeMartProps3D` |
| `pokemon-center-1f` | 1 | Balcão fixo em `PokemonCenterProps3D` |

- Há **4 implementações diferentes** de balcão a partir de `MB_COUNTER`, mais 3 fixas em coordenadas, todas com cores sólidas e sem a arte original.
- As **mesas de recepção sem `MB_COUNTER`** (lobbies de Pike, Arena, Palace, Pyramid, Dome e outros) continuam desenhadas no chão.

### 3. Móveis bloqueados desenhados no chão

- Mesas, estantes, PCs, máquinas, vasos e demais objetos bloqueados dos 47 interiores são só arte plana no piso. Os props 3D manuais das Specs 007–027 cobrem uma pequena parte e, em vários casos, ficam sobrepostos à arte plana original.

## Decisões confirmadas com o usuário

| Tema | Decisão |
|---|---|
| Paredes de fundo | **Fachada vertical com a textura GBA original**: cada coluna de tiles de parede vira um plano vertical em pé na borda com o piso, usando o atlas do mapa. |
| Balcões | **`MB_COUNTER` + mesas de recepção sem `MB_COUNTER`**, declaradas em manifesto por mapa e validadas por teste. |
| Móveis | **Todos os móveis bloqueados** dos 47 interiores viram 3D. |

## Solução

### Visão geral

1. **Classificação estrutural das células (pura e testável):** cada célula de cada interior passa a ter um tipo:

| Tipo (`InteriorCellKind`) | Significado | Renderização |
|---|---|---|
| `floor` | Piso andável ou decorativo | Quad plano (como hoje) |
| `wall` | Arte de parede de fundo ou parede interna | Fachada vertical com atlas original |
| `counter` | Balcão (`MB_COUNTER` ou mesa de recepção do manifesto) | Bloco 3D unificado com atlas original |
| `furniture` | Móvel/objeto bloqueado | Bloco 3D extrudado com atlas original |
| `void` | Fora da sala (tile preto/vazio) | Não renderizado (fundo escuro da cena) |

2. **Manifesto por mapa** cobre o que a heurística não consegue deduzir, como paredes sem colisão, mesas de recepção, altura e tipo de móvel, e exceções.
3. **O extrator grava a estrutura no JSON** do interior. O runtime só lê o resultado, sem heurística em tempo de execução.
4. **Renderização 3D genérica** para os 47 mapas: um único conjunto de componentes (`InteriorWalls3D`, `InteriorCounters3D`, `InteriorFurniture3D`) substitui as implementações duplicadas.
5. **A lógica de jogo não muda**: `blocked`, `elevation`, `behaviors`, `MB_COUNTER`, warps, NPCs e scripts continuam idênticos. A spec altera **apenas a renderização** e o JSON ganha um campo novo.

### Regras de classificação (`src/logic/interiorStructure.ts`)

A ordem de prioridade é `void` → `counter` → `wall` → `furniture` → `floor`.

1. **`void`:** células cujo slot de atlas `ground` é `0` (vazio) ou cujos pixels são totalmente pretos ou transparentes. O extrator calcula isso a partir dos pixels do atlas e repassa como `voidSlots`.
2. **`counter`:**
   - Todo tile com behavior `MB_COUNTER`.
   - Mais as células listadas em `receptionDesks` no manifesto.
3. **`wall`:**
   - Para cada coluna `x`, varrendo de cima para baixo (ignorando `void`), toda célula **bloqueada ou inalcançável** antes da primeira célula `floor` alcançável é parede de fundo.
   - "Alcançável" vem de um flood-fill a partir de warps, spawn e posições de NPC, respeitando `blocked`.
   - **Paredes internas:** uma sequência vertical de células bloqueadas cuja célula imediatamente ao sul é piso alcançável, e cuja célula do topo encosta em outra `wall` ou em `void`, também é `wall`.
   - O manifesto pode forçar `wallRows` (linhas inteiras) ou `wallCells` (células específicas). Isso é obrigatório para as salas sem colisão (`battle-dome-battle-room`, `battle-tower-elevator`, `battle-pyramid-floor` e outras identificadas pelo teste de integridade).
4. **`furniture`:** células bloqueadas restantes, agrupadas por componente conexo (4-vizinhança) em `InteriorFurniture` com `id`, `cells`, bounding box, `kind` e `height`. `kind` e `height` vêm do manifesto, com padrão `kind: 'generic'` e `height: 0.75`.
5. **`floor`:** todas as demais células.

### Manifesto (`scripts/pokeemerald/interiorStructureManifest.ts`)

- Uma entrada por slug para **os 47 interiores**, mesmo que vazia (`{}`), para que o teste garanta cobertura total.
- Campos opcionais por mapa:

| Campo | Tipo | Uso |
|---|---|---|
| `noBackWall` | `boolean` | Mapa aberto sem parede de fundo (ex.: `artisan-cave-b1f`) |
| `wallRows` | `number[]` | Força linhas inteiras como parede (salas sem colisão) |
| `wallCells` | `TilePos[]` | Força células específicas como parede |
| `floorCells` | `TilePos[]` | Exceções: força `floor` (ex.: tapete bloqueado por script) |
| `receptionDesks` | `TilePos[]` | Mesas de recepção sem `MB_COUNTER` → `counter` |
| `furniture` | `{ at: TilePos; kind: FurnitureKind; height?: number }[]` | Tipo e altura do componente que contém `at` |

- `FurnitureKind`: `'table' | 'shelf' | 'machine' | 'pc' | 'plant' | 'statue' | 'pillar' | 'generic'`, com alturas padrão de 0.6, 1.6, 1.2, 1.0, 0.9, 1.4, 2.4 e 0.75 tiles.

### Formato do JSON (`InteriorMapJson.structure`)

```ts
type InteriorStructure = {
  cellKinds: InteriorCellKind[]        // width*height, ordem row-major
  wallHeights: number[]                // por coluna: altura (em tiles) da fachada de fundo
  counters: { cells: TilePos[]; height: number }[]
  furniture: InteriorFurniture[]
  floorFillSlot: number                // slot do atlas do piso dominante usado sob paredes, balcões e móveis
}
```

- O campo é **opcional** no tipo, para manter compatibilidade com assets antigos em cache. `parseInteriorMap` o copia para `MapData.structure`. Sem ele, a renderização segue o comportamento atual (fallback).
- `version` continua `1`.

### Renderização (`src/world/interiors/`)

| Peça | Comportamento |
|---|---|
| **Piso** (`Ground.tsx`, ramo interior) | Células `wall`, `counter` e `furniture` são desenhadas no plano com `floorFillSlot`, sem a arte duplicada. Células `void` não geram quad. |
| **`InteriorWalls3D.tsx`** | Para cada coluna, as `wallHeights[x]` células de parede viram um quad **vertical** em `z = linha de borda`, com UVs do atlas `ground` empilhados: a linha mais ao sul fica na base e a do topo no alto. A camada `overhead` dessas células é composta num segundo quad colado à frente (`+0.01`). Paredes internas seguem a mesma regra na sua própria borda sul. O topo recebe uma tampa escura. |
| **`InteriorCounters3D.tsx`** | Um único componente para os 47 mapas. Agrupa as células `counter` em segmentos contínuos e gera blocos de altura ~0.9 tile, com a **face superior e a face frontal texturizadas com o atlas original** e acabamento por facility via `palette` (substitui as cores fixas atuais). |
| **`InteriorFurniture3D.tsx`** | Cada `InteriorFurniture` vira um bloco extrudado com `height` do manifesto. A face superior usa o atlas das células do componente; a face frontal usa as linhas inferiores do componente, esticadas na altura; as laterais usam cor média do atlas. A arte `overhead` acima do móvel é aplicada na face frontal. |
| **`InteriorScene.tsx`** | A parede procedural norte recua para trás da fachada (`z = -wallThickness`) e tem altura `max(wallHeights) + margem`. Paredes laterais continuam como hoje. Monta os três componentes novos para qualquer mapa com `structure`. |
| **Props por facility (Specs 007–027)** | Auditoria dos 15 arquivos `*Props3D.tsx`: remover balcões duplicados e props que ficam sobre células `wall` ou `furniture` (ex.: estantes de `LoungeProps3D`, `CounterBlock` de `BattleTowerProps3D`, L fixo do `PokeMartProps3D`). Mantêm-se só iluminação, banners, partículas e peças sem equivalente no mapa original. |

### Geometria e performance

- Toda a geometria nova é construída por funções puras em `src/world/interiors/interiorStructureGeometry.ts`, testáveis sem WebGL, e mesclada num único `BufferGeometry` por tipo (paredes, balcões, móveis) e por mapa. São no máximo 3 draw calls extras.
- Mesmo atlas e mesmo `useAnimatedAtlasTexture` do piso: tiles animados continuam animando nas fachadas. Textura com `NearestFilter`, pixels nítidos.
- Meta: manter ~60 fps no maior interior (`artisan-cave-b1f`, `46×54`) e no `ranking-hall` (`53×15`).

## Escopo

### Incluído na Spec 028

- [ ] Classificador puro `classifyInteriorStructure` (`src/logic/interiorStructure.ts`), com testes TDD cobrindo as 4 situações de parede listadas, `MB_COUNTER`, mesas de recepção, componentes de móveis e `void`.
- [ ] Manifesto `interiorStructureManifest.ts` com entrada para os **47** interiores.
- [ ] Extrator (`extractInteriorMap.ts`) calculando `voidSlots` e gravando `structure` em todos os JSONs. Tipos em `types.ts` e cópia em `parseInteriorMap`.
- [ ] Piso interior sem arte duplicada (`Ground.tsx`) e fachadas verticais de parede (`InteriorWalls3D.tsx`) para os 47 mapas.
- [ ] Balcões 3D unificados (`InteriorCounters3D.tsx`) substituindo as implementações de Tower, Dome, Exchange, Reception Gate, Mart e Pokémon Center, e adicionando os da Factory Lobby e as mesas de recepção.
- [ ] Móveis 3D extrudados (`InteriorFurniture3D.tsx`) para todos os móveis bloqueados.
- [ ] Auditoria e limpeza dos 15 `*Props3D.tsx` das Specs 007–027.
- [ ] Teste de integridade em `src/logic/frontierIntegrity.test.ts` sobre os 47 JSONs gerados:
  - Todo mapa tem `structure`, `cellKinds.length === width*height`, e pelo menos uma coluna com `wallHeights > 0` (exceto mapas marcados no manifesto como sem parede, ex.: `artisan-cave-b1f`).
  - Nenhuma célula alcançável (`blocked === false` e alcançável pelo flood-fill) é `wall`, `counter`, `furniture` ou `void`, exceto as forçadas pelo manifesto em salas de cutscene.
  - Todo `MB_COUNTER` é `counter`.
  - `blocked`, `elevation` e `behaviors` são idênticos antes e depois da spec (lógica intacta).
- [ ] E2E `e2e/interior-structure-3d.spec.ts` no Chrome, visitando um mapa representativo de cada facility e validando, via hook de debug `window.__interiorStructure`, as contagens de paredes, balcões e móveis renderizados, mais os E2E existentes (`e2e/*.spec.ts`) sem regressão.
- [ ] Atualização de `CLAUDE.md` (arquitetura de interiores).

### Fora da Spec 028

- Alterar colisão, elevação, behaviors, scripts, diálogos, NPCs ou warps de qualquer interior.
- Modelos 3D esculpidos à mão por móvel: os móveis são blocos extrudados com a arte original. Modelos dedicados ficam para specs futuras, se desejado.
- Interiores fora da Battle Frontier.
- Mudanças no mapa externo (`frontier.json`) e no terreno externo.

## Impacto na arquitetura

```text
src/logic/
  types.ts                          # InteriorCellKind, InteriorFurniture, FurnitureKind, InteriorStructure; MapData.structure?; InteriorMapJson.structure?
  interiorStructure.ts              # classifyInteriorStructure (void → counter → wall → furniture → floor), flood-fill de alcance, agrupamento de componentes
  interiorStructure.test.ts         # TDD do classificador
  interiorMap.ts                    # parseInteriorMap copia structure
  interiorMap.test.ts               # cobre cópia/ausência de structure
  frontierIntegrity.test.ts         # integridade estrutural dos 47 interiores
scripts/pokeemerald/
  interiorStructureManifest.ts      # overrides por slug (47 entradas)
  interiorStructureManifest.test.ts # cobertura 47/47 e coordenadas dentro dos limites
  buildAtlas.ts                     # exporta detecção de slots void a partir dos pixels
  extractInteriorMap.ts             # chama classifyInteriorStructure e grava structure no JSON
src/world/
  Ground.tsx                        # ramo interior: substitui wall/counter/furniture por floorFillSlot e omite void
src/world/interiors/
  interiorStructureGeometry.ts      # builders puros: fachadas, blocos de balcão, blocos de móveis (UVs do atlas)
  interiorStructureGeometry.test.ts # TDD dos builders (contagem de vértices, UVs, posições)
  InteriorWalls3D.tsx               # fachadas verticais ground + overhead
  InteriorCounters3D.tsx            # balcões unificados com paleta por facility
  InteriorFurniture3D.tsx           # móveis extrudados
  InteriorScene.tsx                 # recua parede procedural, monta os 3 componentes, expõe window.__interiorStructure em DEV/E2E
  *Props3D.tsx (15 arquivos)        # remoção de balcões duplicados e props sobrepostos
e2e/
  interior-structure-3d.spec.ts     # validação visual/estrutural no Chrome
```

## Requisitos de fidelidade, UX e performance

| Aspecto | Abordagem técnica |
|---|---|
| Fidelidade visual | Paredes, balcões e móveis usam **exatamente** os tiles do atlas extraído do `pokeemerald-expansion`. Nada de cor sólida onde existe arte original. |
| Lógica intacta | A classificação só afeta a renderização. O teste de integridade compara `blocked`, `elevation` e `behaviors` com os valores do `map.bin`. |
| Escalabilidade | Um classificador, um manifesto e três componentes servem os 47 mapas. Um interior novo precisa só de uma entrada no manifesto. |
| Interação por balcão | `MB_COUNTER` continua funcionando como na Spec 007. O balcão 3D não pode cobrir o sprite da recepcionista (altura ≤ 0.9 tile). |
| Câmera 3/4 | As fachadas ficam no fundo (norte) e as paredes internas não podem esconder o jogador. Paredes internas com mais de 1 tile de altura ao sul de uma célula alcançável usam altura reduzida e são validadas no E2E. |
| Performance | No máximo 3 geometrias mescladas extras por mapa, ~60 fps nos maiores interiores. |

## Questões em aberto

Nenhuma. As três decisões de escopo (fachada vertical GBA, balcões `MB_COUNTER` + mesas de recepção, todos os móveis bloqueados) foram confirmadas pelo usuário. Próximo passo: enviar **`Task`** para gerar o `tasks.md` da Spec 028.
