# Spec 001 — MVP: exploração do hub

## Decisões tomadas

| # | Decisão | Motivo |
|---|---------|--------|
| 1 | O jogo é um **complexo de batalhas original** do gênero "battle facility". Não é uma reconstrução da Battle Frontier de Pokémon Emerald. | Não vou reconstruir um jogo existente nem usar os personagens, os sprites ou o mapa dele. As mecânicas do gênero continuam válidas. |
| 2 | O decomp `pokeemerald` e os sprites do jogo foram removidos. | Mesmo motivo da decisão 1. Os assets precisam ser próprios ou de licença livre. |
| 3 | O MVP é **só exploração**: o jogador anda pelo mapa do hub. Batalhas ficam para uma spec futura. | Resposta do usuário: "primeiro passear no mapa". |
| 4 | O alvo é **web desktop**, com teclado. | Resposta do usuário. |
| 5 | Os tiles e sprites têm **32×32 px**. | Resposta do usuário. |
| 6 | A câmera é **fixa**: perspectiva top-down 3/4 com ângulo e distância constantes, seguindo o jogador sem rotacionar. | Resposta do usuário. É a convenção de RPGs 2D, aplicada a uma cena 3D. |
| 7 | O MVP não tem backend. O front sobe na porta **4200**. | Não há nada a persistir no servidor nesta fase. |
| 8 | A pergunta sobre o elenco final de criaturas continua em aberto (Q1), mas **`@pkmn/sim`** e **`@pkmn/protocol`** entram no MVP isolados atrás de um adaptador. | O usuário pediu a lógica de batalhas já integrada com `@pkmn/sim`. O simulador suporta mods com dex própria, então o motor entra agora sem travar a decisão sobre criaturas (Q1) na spec de UI de batalhas. |
| 9 | O MVP já prepara o terreno das batalhas com uma **porta de motor de batalha** (`BattleEngine`) e uma **porta de dados de criaturas** (`CreatureDex`), independentes de qualquer biblioteca. Um motor falso determinístico (`fake`) e o adaptador real com `@pkmn/sim` (`pkmn`) satisfazem a mesma porta e rodam num Web Worker via `comlink`. | Pedido do usuário: deixar a spec 001 pronta para as batalhas com `@pkmn/sim`. Qualquer motor futuro ou mod customizado entra como adaptador que passa na mesma suíte de contrato, sem mexer em UI, stores ou worker. |

## Objetivo

Ter um mapa de hub original que o jogador possa percorrer. Personagens, construções e árvores são sprites 2D de 32 px colocados numa cena 3D, o que dá profundidade ao visual com:

- sombras projetadas em perspectiva;
- brilho (bloom);
- desfoque (profundidade de campo);
- névoa;
- partículas.

## Escopo

### Incluído no MVP

- [ ] Cena 3D do hub, com câmera fixa que segue o jogador (decisão 6).
- [ ] Mapa em grid de 32 px, montado no Tiled e carregado a partir de JSON.
- [ ] Movimentação em grid, nas 4 direções (setas/WASD), com animação de caminhada em 4 direções.
- [ ] Colisão com construções, árvores e bordas do mapa.
- [ ] Sprites como planos verticais virados para a câmera que projetam e recebem sombra.
- [ ] Pós-processamento: bloom, profundidade de campo, névoa e partículas ambientes.
- [ ] Painel de ajuste visual em modo dev.
- [ ] Base de batalhas sem UI: portas `BattleEngine` e `CreatureDex`, suíte de contrato, motor falso (`fake`), adaptador real com `@pkmn/sim` + `@pkmn/protocol` (`pkmn`), registro de motores e execução em Web Worker (decisões 8 e 9).

### Fora do MVP

- Batalhas jogáveis (tela, menus, animações, seleção de times), treinadores e instalações.
- Sprites de criaturas em batalha e definição final da dex/mod customizado (Q1).
- Interiores de prédios e transições de mapa.
- NPCs com diálogo.
- Áudio, save, backend e suporte a mobile/touch.

## Requisitos visuais

| Efeito | Abordagem técnica |
|--------|-------------------|
| Pixel art nítida | Texturas com `NearestFilter`, sem mipmaps. Escala de 1 tile = 1 unidade de mundo. |
| Câmera fixa | `PerspectiveCamera` com FOV baixo (~30°) e offset constante em relação ao jogador. Opcionalmente, o movimento da câmera é suavizado com lerp. |
| Sombras de sprites | Plano vertical por sprite com `alphaTest` e `customDepthMaterial`, para que a sombra respeite a transparência. Uma `DirectionalLight` com shadow map faz a projeção. |
| Profundidade | Os sprites são planos verticais em pé no chão, virados para a câmera. Como a câmera não gira, não há billboard. O depth test ordena quem aparece na frente. |
| Brilho | `Bloom` seletivo: só materiais emissivos (janelas, postes) ultrapassam o limiar. |
| Blur | `DepthOfField` com foco no jogador e desfoque suave nas bordas do mapa. |
| Névoa | `THREE.FogExp2`, com cor ajustada à iluminação da cena. |
| Partículas | `InstancedMesh`/`Points` com shader próprio (poeira, folhas). O `Sparkles` do drei serve para protótipos. |

## Dependências

### Runtime

| Pacote | Uso |
|--------|-----|
| `react`, `react-dom` | UI e composição da cena |
| `vite` | Dev server e build (`server.port: 4200`) |
| `three` | Renderização, luzes, sombras e névoa |
| `@react-three/fiber` | Three.js declarativo integrado ao React |
| `@react-three/drei` | `PerspectiveCamera`, `KeyboardControls`, `Sparkles` |
| `@react-three/postprocessing` + `postprocessing` | Bloom, DepthOfField, Vignette e ToneMapping |
| `zustand` | Estado do jogador (posição no grid, direção) e do mapa |
| `comlink` | Expõe o motor de batalha dentro de um Web Worker (decisão 9) |
| `@pkmn/sim` | Simulador determinístico de batalhas compatível com browser e Web Worker (decisões 8 e 9) |
| `@pkmn/protocol` | Parser tipado do protocolo de eventos emitido pelo `@pkmn/sim` |

### Desenvolvimento

| Pacote | Uso |
|--------|-----|
| `typescript` | Tipagem do formato do mapa e da lógica de grid |
| `vitest` + `@testing-library/react` + `jsdom` | Testes unitários (colisão, movimento em grid, parse do mapa) |
| `@playwright/test` | E2E no Chrome: carregar o mapa, andar e colidir |
| `eslint` + `typescript-eslint` + `eslint-plugin-react-hooks` + `prettier` | Padronização |
| `leva` | Ajuste em tempo real de luz, névoa, bloom e DoF |
| `r3f-perf` | Monitora FPS e draw calls |

### Ferramentas

- **Tiled**: edição do mapa do hub. Exporta JSON com as camadas `ground`, `objects` e `collision`.
- **Aseprite** ou **LibreSprite**: criação dos sprites de 32 px.

### Pendentes (spec de batalhas)

Pacotes auxiliares para a UI e IA de batalhas: `@pkmn/dex` ou `@pkmn/data` (catálogo leve na main thread, se necessário), `@smogon/calc` (cálculo de dano para IA de treinadores) e eventual mod customizado de dex no `@pkmn/sim`, conforme a decisão sobre as criaturas (Q1).

## Assets

- Todos os sprites são originais ou têm licença livre (CC0/CC-BY), com crédito em `ASSETS.md`.
- Conjunto mínimo do MVP:
  - tileset de chão (grama, caminho, piso);
  - 3 a 4 construções;
  - 2 tipos de árvore;
  - personagem do jogador com 4 direções × 3 frames de caminhada.
- Até a arte final ficar pronta, usar placeholders CC0.

## Arquitetura proposta

```
src/
  scene/    # Canvas, câmera fixa, luzes, pós-processamento, névoa, partículas
  world/    # carregamento do mapa Tiled, tiles, objetos em planos verticais
  player/   # input, movimento em grid, animação de sprite
  logic/    # colisão e regras de grid (puras, testadas com vitest)
  state/    # stores zustand
  battle/   # portas BattleEngine/CreatureDex, contrato, motor falso, adaptador @pkmn/sim, registro, worker
public/
  maps/     # hub.json (Tiled)
  sprites/  # PNGs 32px
```

As regras de movimento e colisão ficam em `logic/`, como funções puras independentes do Three.js. Assim dá para testá-las antes de escrever a camada visual.

O núcleo de `battle/` (`types.ts`, `ports.ts`, `contract/`, `fake/`) não importa nada de `three`, React nem de bibliotecas de batalha. Os imports de `@pkmn/sim` e `@pkmn/protocol` ficam confinados em `src/battle/adapters/pkmn/` e nunca vazam tipos para fora dessa pasta. O resto do jogo só conhece as interfaces `BattleEngine` e `CreatureDex`; o motor concreto é escolhido por `VITE_BATTLE_ENGINE` no registro.

## Questões em aberto

1. **Q1: elenco de criaturas (bloqueia a spec de UI de batalhas).** O formato e as mecânicas do motor `@pkmn/sim` já estão definidos como **`gen9customgame`** (mecânicas modernas: divisão físico/especial por golpe, tabela de tipos e prioridades atuais). Para a spec de batalhas jogáveis, resta definir apenas o recorte de elenco/mod customizado e os sprites de batalha.
2. **Q5: layout do hub.** Por padrão, o mapa tem 40×30 tiles, 4 construções e cerca de 25 árvores (decisão T1 do `tasks.md`). Pode ser alterado.
