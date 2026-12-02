# Spec 001 — MVP: tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** cada fase tem sua branch `feat/<fase>`. Como as fases dependem umas das outras, cada uma sai da anterior. A Fase 1 sai da `main`.
- **Commits:** um commit por task, no formato `<tipo>(<escopo>): <descrição>`, com tipo `feat`, `test`, `chore` ou `docs`. Exemplo: `test(logic): parser de mapa Tiled`.
- **Checkbox:** marcar `[x]` logo depois de concluir a task, no mesmo commit.
- **TDD:** a lógica pura de `src/logic/` e dos stores tem os testes escritos e commitados **antes** da implementação, em tasks separadas.
- **Alterações:** qualquer desvio desta lista vai para o [Registro de alterações](#registro-de-alterações), para a fase afetada e para o PR.
- **Coordenadas:**
  - 1 tile = 32 px = 1 unidade de mundo;
  - o tile `(x, y)` do mapa corresponde a `(x + 0.5, 0, y + 0.5)` no mundo;
  - `+y` do mapa vira `+z` do mundo, ou seja, "para baixo" na tela.

## Decisões tomadas nas tasks

| # | Decisão | Motivo |
|---|---------|--------|
| T1 | O hub tem **40×30 tiles**, **4 construções** e cerca de 25 árvores. | Q5 ficou sem resposta. Esses são os valores padrão e só alteram o script da task 2.6. |
| T2 | O mapa é gerado por um script Node no formato JSON do Tiled. | Com o mapa em formato Tiled, ele pode ser aberto e editado depois no Tiled sem mudar o parser. |
| T3 | Os sprites são **planos verticais virados para a câmera**, sem `Billboard`. | A câmera fixa nunca gira, então o billboard só custaria processamento. |
| T4 | Os placeholders são texturas geradas em `<canvas>`, guardadas num registro de assets. | Não depende de PNG para começar. Quando um PNG final aparecer em `public/sprites/`, ele substitui o placeholder pelo registro, sem mexer nos componentes. |
| T5 | A posição visual do jogador fica num `Vector3` compartilhado, fora do React. | A câmera e o DoF leem esse vetor a cada frame sem re-render. |
| T6 | Em modo DEV o estado do jogo fica exposto em `window.__game`. | Os testes E2E precisam ler a posição do jogador. |
| T7 | Ainda não há remote no GitHub. | Para abrir o PR na fase Release é preciso configurar um remote. Isso será perguntado. |
| T8 | A porta `BattleEngine` é toda assíncrona e devolve listas de `BattleEvent`, sem callbacks. | Funciona igual no thread principal e via `comlink` no worker, sem `Comlink.proxy`, e facilita o teste de determinismo. |
| T9 | Cada adaptador prova que funciona passando na suíte `describeEngineContract`. | Trocar de motor vira trocar um adaptador e uma linha do registro; o resto do jogo não muda. |
| T10 | O motor real de batalhas usa **`@pkmn/sim` + `@pkmn/protocol`** (isolados em `src/battle/adapters/pkmn/` e rodando no Web Worker). | `pokemon-showdown` depende de APIs Node.js e quebra no Vite; `@pkmn/engine` (WASM) hoje cobre só Gen 1–2 com menos flexibilidade de mods. `@pkmn/sim` é universal, tipado em TS, determinístico e compatível com browser/worker; `@pkmn/protocol` evita parsing manual frágil de strings. |
| T11 | `InvalidChoiceError` define `this.name = 'InvalidChoiceError'` e a verificação aceita `instanceof` ou `err.name === 'InvalidChoiceError'`. | Erros serializados via `postMessage` pelo `comlink` perdem o protótipo da classe ao cruzar a fronteira do Web Worker. |

---

## Fase 1 — Setup (`feat/setup`)

- [x] **1.1 Inicializar o git**
  - **Criar** `.gitignore` com:
    - `node_modules/`, `dist/`;
    - `test-results/`, `playwright-report/`;
    - `.env*`, `*.local`.
  - **Como:**
    - rodar `git init -b main`;
    - commitar `RULES.md`, `CLAUDE.md`, `AGENTS.md`, `.spec/` e `.gitignore` na `main` com a mensagem `chore: specs e regras iniciais`;
    - criar a branch `feat/setup`.

- [x] **1.2 Criar o projeto Vite + React + TypeScript, escrito à mão porque a pasta não está vazia**
  - **Criar** `package.json`:
    - `"type": "module"`;
    - scripts:
      - `dev: "vite"`
      - `build: "tsc -b && vite build"`
      - `preview: "vite preview"`
      - `test: "vitest run --passWithNoTests"`
      - `test:watch: "vitest"`
      - `e2e: "playwright test"`
      - `lint: "eslint ."`
      - `format: "prettier --write ."`
      - `map:generate: "node scripts/generate-hub-map.mjs"`
  - **Criar** `index.html` com `<div id="root">` e `<script type="module" src="/src/main.tsx">`.
  - **Criar** `vite.config.ts`:
    - plugin `@vitejs/plugin-react`;
    - `server: { port: 4200, strictPort: true }`;
    - bloco `test` do vitest: `environment: 'jsdom'`, `include: ['src/**/*.test.{ts,tsx}']`, `setupFiles: ['src/test/setup.ts']`.
  - **Criar** `tsconfig.json` com `strict: true`, `jsx: react-jsx`, `moduleResolution: bundler`, `types: ["vite/client", "vitest/globals"]`.
  - **Criar** `src/main.tsx`: monta `<App />` em `StrictMode`.
  - **Criar** `src/App.tsx`: por enquanto, só um `<div>` com o texto "Hub".
  - **Criar** `src/index.css`:
    - `html, body, #root { margin: 0; width: 100%; height: 100%; background: #000; }`;
    - `canvas { image-rendering: pixelated; }`.
  - **Como:** rodar `npm i -D vite @vitejs/plugin-react typescript @types/react @types/react-dom` e depois `npm i react react-dom`.

- [x] **1.3 Instalar as dependências de runtime**
  - **Alterar** `package.json`. Rodar `npm i three @react-three/fiber @react-three/drei @react-three/postprocessing postprocessing zustand` e `npm i -D @types/three`.
  - O `@react-three/fiber` v9 exige React 19. Confirmar que o `react` instalado é a v19.

- [x] **1.4 Configurar as ferramentas de desenvolvimento**
  - **Alterar** `package.json`. Rodar `npm i -D vitest jsdom @testing-library/react @testing-library/jest-dom eslint @eslint/js typescript-eslint eslint-plugin-react-hooks prettier @playwright/test leva r3f-perf` e `npx playwright install chromium`.
  - **Criar** `src/test/setup.ts` com `import '@testing-library/jest-dom/vitest'`.
  - **Criar** `eslint.config.js` em formato flat:
    - `js.configs.recommended`;
    - `tseslint.configs.recommended`;
    - plugin `react-hooks` com as regras `recommended`;
    - `ignores: ['dist', 'playwright-report', 'test-results']`.
  - **Criar** `.prettierrc` com `{ "singleQuote": true, "semi": false, "printWidth": 100 }`.
  - **Criar** `playwright.config.ts`:
    - `testDir: 'e2e'`;
    - `use.baseURL: 'http://localhost:4200'`;
    - `projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }]`;
    - `webServer: { command: 'npm run dev', port: 4200, reuseExistingServer: true }`.
  - **Como verificar:** `npm run lint` e `npm test` rodam sem erro. Até aqui o `test` usa `--passWithNoTests`; esse flag sai na Fase 2.

- [x] **1.5 Criar a estrutura de pastas e o Canvas base**
  - **Criar** as pastas `src/scene/`, `src/world/`, `src/player/`, `src/logic/`, `src/state/`, `src/battle/`, `src/debug/`, `scripts/`, `e2e/`, `public/maps/` e `public/sprites/`, cada uma com um `.gitkeep` enquanto estiver vazia.
  - **Criar** `src/scene/GameCanvas.tsx`: `<Canvas shadows gl={{ antialias: false }} dpr={[1, 2]}>` com uma `<mesh>` de teste.
  - **Alterar** `src/App.tsx`: renderizar `<GameCanvas />` em tela cheia.
  - **Como verificar:** `npm run dev` abre em `localhost:4200` e mostra a mesh.

- [x] **1.6 Documentar os comandos**
  - **Alterar** `CLAUDE.md` e `AGENTS.md`: na seção "Project state", trocar o aviso de que não há código pelos comandos reais:
    - `npm run dev`, `npm test`;
    - um teste só: `npx vitest run src/logic/grid.test.ts` ou `-t "<nome>"`;
    - `npm run e2e`, `npm run lint`, `npm run map:generate`.

---

## Fase 2 — Lógica de grid com TDD (`feat/grid-logic`)

- [x] **2.1 Tipos do domínio**
  - **Criar** `src/logic/types.ts`:
    - `type Direction = 'up' | 'down' | 'left' | 'right'`
    - `type TilePos = { x: number; y: number }`
    - `type MapObjectKind = 'building' | 'tree'`
    - `type MapObject = { id: number; kind: MapObjectKind; variant: string; x: number; y: number; w: number; h: number }`. As medidas são em tiles, com `x, y` no canto superior esquerdo da área ocupada.
    - `type MapData = { width: number; height: number; ground: number[]; blocked: boolean[]; objects: MapObject[]; spawn: TilePos }`. Os arrays têm tamanho `width * height`, e o índice é `y * width + x`.
    - `type PlayerGridState = { pos: TilePos; facing: Direction }`

- [x] **2.2 Testes do parser Tiled (falhando)**
  - **Criar** `src/logic/tiledMap.test.ts` com fixtures inline: um mapa 4×3 em formato Tiled JSON, com as camadas `ground`, `collision` e `objects`. Testar que:
    - `width` e `height` vêm do JSON;
    - `ground` é a cópia de `layers[ground].data`;
    - todo tile com valor diferente de 0 em `collision` fica `blocked = true`;
    - objetos `building` e `tree` convertem px em tiles (`x / 32`, `y / 32`, `width / 32`, `height / 32`) e bloqueiam toda a área que ocupam;
    - o objeto `spawn` define `spawn` e não entra em `objects`;
    - o tipo do objeto é lido de `type` ou, se não existir, de `class`, para cobrir as duas variantes do Tiled 1.9+;
    - `variant` vem de `name`;
    - lança erro quando falta uma camada, quando `tilewidth !== 32` ou quando não há `spawn`.
  - **Alterar** `package.json`: remover `--passWithNoTests`, se existir.

- [x] **2.3 Implementar o parser**
  - **Criar** `src/logic/tiledMap.ts`:
    - exportar `TILE_SIZE = 32`;
    - exportar os tipos `TiledMapJson`, um subconjunto do formato do Tiled (`width`, `height`, `tilewidth`, `tileheight`, `layers[]` com `type`, `name`, `data?` e `objects?`);
    - exportar `parseTiledMap(json: TiledMapJson): MapData`.
  - **Como:**
    1. Localizar as camadas pelo `name`.
    2. Montar `blocked` a partir de `collision`.
    3. Percorrer `objects`, convertendo px em tiles com `Math.round`, e marcar a área ocupada.
  - **Como verificar:** os testes da 2.2 passam.

- [x] **2.4 Testes de grid e movimento (falhando)**
  - **Criar** `src/logic/grid.test.ts`. Testar:
    - `DIRECTION_VECTORS`: `up = {0,-1}`, `down = {0,1}`, `left = {-1,0}`, `right = {1,0}`;
    - `isInside(map, pos)`;
    - `isBlocked(map, pos)` retorna `true` fora do mapa e em tiles bloqueados;
    - `tryMove(map, state, dir)`:
      - com o destino livre, retorna `{ moved: true, state: { pos: destino, facing: dir } }`;
      - com o destino bloqueado ou fora do mapa, retorna `{ moved: false, state: { pos: original, facing: dir } }`, ou seja, vira sem andar;
      - não modifica o `state` recebido.

- [x] **2.5 Implementar grid e movimento**
  - **Criar** `src/logic/grid.ts` com `DIRECTION_VECTORS`, `isInside`, `isBlocked` e `tryMove`, todas funções puras e sem import de `three`.
  - **Como verificar:** os testes da 2.4 passam.

- [x] **2.6 Gerar o mapa do hub**
  - **Criar** `scripts/generate-hub-map.mjs`, em Node puro e sem dependências, que escreve `public/maps/hub.json` em formato Tiled JSON (`orientation: 'orthogonal'`, `infinite: false`, `tilewidth` e `tileheight` 32, 40×30):
    - **Tileset `ground`:** `firstgid: 1`, com `1` = grama, `2` = caminho e `3` = piso de praça. Fica em `image: '../sprites/ground.png'`, que é opcional (ver 3.1).
    - **Camada `ground`:** grama em todo o mapa; caminhos em cruz com 2 tiles de largura (`x` de 19 a 20 e `y` de 14 a 15); praça de piso de 6×6 no centro.
    - **Camada `collision`:** borda de 1 tile com valor `1`.
    - **Camada `objects`:**
      - 4 `building` (`name` = `facility-a` a `facility-d`) de 4×3 tiles, um em cada quadrante, com a porta virada para o caminho;
      - cerca de 25 `tree` (`name` = `pine` ou `oak`) de 1×1, ao longo da borda e em grupos;
      - um `spawn` em `(20, 26)`.
    - As posições são fixas, sem aleatoriedade, para o arquivo ser determinístico.
  - **Criar** `public/maps/hub.json` rodando `npm run map:generate`.
  - **Criar** `src/logic/hubMap.test.ts`. Ele lê `public/maps/hub.json` com `fs` e testa que:
    - o `parseTiledMap` não lança erro;
    - o `spawn` não está bloqueado;
    - existe um caminho livre do `spawn` até um tile adjacente a cada construção (BFS dentro do teste).

---

## Fase 3 — Cena e mundo (`feat/scene`)

- [x] **3.1 Registro de assets e placeholders**
  - **Criar** `src/world/assets.ts`:
    - `SPRITES`: registro `Record<SpriteKey, { url?: string; widthTiles: number; heightTiles: number; frames?: { cols: number; rows: number } }>`, com as chaves `ground-1`, `ground-2`, `ground-3`, `building-facility-a` a `building-facility-d`, `tree-pine`, `tree-oak` e `player`. O `player` tem `frames: { cols: 3, rows: 4 }`.
    - `loadSpriteTexture(key): THREE.Texture`, que:
      - usa um `TextureLoader` quando há `url` e, sem `url`, cai em `createPlaceholder(key)`;
      - sempre aplica `magFilter` e `minFilter = NearestFilter`, `generateMipmaps = false` e `colorSpace = SRGBColorSpace`;
      - guarda as texturas num cache `Map`.
  - **Criar** `src/world/placeholders.ts`: `createPlaceholder(key): THREE.CanvasTexture`, que desenha num canvas de `widthTiles * 32 × heightTiles * 32`:
    - **ground:** cor sólida com ruído de pixels;
    - **building:** retângulo com telhado, porta e janelas;
    - **tree:** tronco e copa em círculo, com fundo transparente;
    - **player:** sheet de 96×128, com 3 frames por 4 direções nas linhas down, left, right e up. Corpo simples, com um indicador da direção e as pernas deslocadas nos frames 1 e 2.

- [x] **3.2 Helpers de coordenadas, com teste antes**
  - **Criar** `src/logic/coords.test.ts`, testando:
    - `tileToWorld({x: 0, y: 0})` = `[0.5, 0, 0.5]`;
    - `footprintAnchor(obj)` = `[obj.x + obj.w / 2, 0, obj.y + obj.h]`, que é a base frontal da área do objeto.
  - **Criar** `src/logic/coords.ts` com essas duas funções, retornando tuplas `[number, number, number]` sem `three`.

- [x] **3.3 Store e carregamento do mapa**
  - **Criar** `src/state/mapStore.ts`, um zustand com:
    - `{ map: MapData | null; status: 'idle' | 'loading' | 'ready' | 'error'; error?: string; load(url): Promise<void> }`;
    - `load`, que faz `fetch` e `parseTiledMap` e atualiza o `status`.
  - **Criar** `src/state/mapStore.test.ts`, com `fetch` mockado via `vi.stubGlobal`, testando os casos de sucesso e de erro. Escrever antes da implementação.
  - **Alterar** `src/App.tsx`:
    - chamar `useMapStore.getState().load('/maps/hub.json')` no `useEffect`;
    - mostrar "Carregando…" ou a mensagem de erro fora do Canvas;
    - renderizar `<GameCanvas />` só com `status === 'ready'`.

- [x] **3.4 Constantes, luzes e câmera fixa**
  - **Criar** `src/scene/constants.ts`:
    - `CAMERA_FOV = 30`;
    - `CAMERA_OFFSET = [0, 14, 12]`;
    - `CAMERA_DAMPING = 6`;
    - `STEP_DURATION_MS = 180`;
    - `FOG_COLOR = '#1d2433'`, `FOG_DENSITY = 0.03`.
  - **Criar** `src/player/playerVisual.ts`: `export const playerVisual = new THREE.Vector3()`. É a posição visual compartilhada (decisão T5).
  - **Criar** `src/scene/CameraRig.tsx`:
    - `<PerspectiveCamera makeDefault fov={CAMERA_FOV} />` do drei;
    - no `useFrame`, aproximar a câmera de `playerVisual + CAMERA_OFFSET` com `THREE.MathUtils.damp`, sem rotação manual, e chamar `lookAt(playerVisual)`.
  - **Criar** `src/scene/Lights.tsx`:
    - `ambientLight` com `intensity` 0.35;
    - `hemisphereLight` (céu `#9fb4ff`, chão `#3a2f25`, 0.4);
    - `directionalLight` com:
      - `castShadow` e `position` relativa ao centro do mapa `(-12, 20, 10)`;
      - `shadow-mapSize` 2048 e `shadow-bias` -0.0005;
      - câmera de sombra ortográfica cobrindo o mapa inteiro (`left/right/top/bottom` = ±25);
      - `target` no centro do mapa, adicionado à cena.
  - **Alterar** `src/scene/GameCanvas.tsx`: remover a mesh de teste e renderizar `<Lights />` e `<CameraRig />`.

- [x] **3.5 Chão**
  - **Criar** `src/world/Ground.tsx`. Para cada id de tile presente em `map.ground`:
    - criar um `InstancedMesh` de `PlaneGeometry(1, 1)`, rotacionado -90° em X;
    - usar `meshStandardMaterial` com a textura `ground-<id>` e `receiveShadow`;
    - posicionar as matrizes com `tileToWorld`.

    São 1200 tiles no total, em no máximo 3 draw calls.
  - **Alterar** `GameCanvas.tsx`: renderizar `<Ground map={map} />`.

- [x] **3.6 Componente de sprite com sombra**
  - **Criar** `src/world/SpriteObject.tsx`:
    - **props:** `texture`, `widthTiles`, `heightTiles`, `position: [x, y, z]`;
    - **geometria:** `PlaneGeometry(w, h)` com `translate(0, h / 2, 0)`, para que a origem fique na base;
    - **plano:** vertical, virado para `+z`, ou seja, para a câmera (decisão T3);
    - **material:** `meshStandardMaterial` com `map`, `alphaTest = 0.5` e `transparent = false`;
    - **sombra:** `castShadow`, `receiveShadow` e `customDepthMaterial = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map: texture, alphaTest: 0.5 })`, criado com `useMemo`. Com isso a sombra respeita o recorte do sprite.

- [x] **3.7 Construções e árvores**
  - **Criar** `src/world/WorldObjects.tsx`. Para cada objeto de `map.objects`, renderizar um `<SpriteObject>` com:
    - `texture = loadSpriteTexture(`${kind}-${variant}`)`;
    - `position = footprintAnchor(obj)`;
    - altura de 4 tiles para `building` e 2 tiles para `tree`.
  - **Alterar** `GameCanvas.tsx`: renderizar `<WorldObjects map={map} />`.
  - **Como verificar:** no navegador, as construções e as árvores aparecem com a sombra recortada no chão.

---

## Fase 4 — Jogador (`feat/player`)

- [x] **4.1 Testes do store do jogador (falhando)**
  - **Criar** `src/state/playerStore.test.ts`, com um mapa fixture pequeno. Testar que:
    - `init(spawn)` define `grid.pos = spawn`, `facing = 'down'` e `moving = false`;
    - com o caminho livre, `step(map, 'right')` define `from` (posição anterior), atualiza `grid.pos`, põe `moving = true` e retorna `true`;
    - com o destino bloqueado, `step` só altera `facing` e retorna `false`;
    - `step` é ignorado enquanto `moving === true`;
    - `finishStep()` põe `moving = false`.

- [x] **4.2 Implementar o store do jogador**
  - **Criar** `src/state/playerStore.ts`, um zustand com:
    - `{ grid: PlayerGridState; from: TilePos; moving: boolean; init(spawn); step(map, dir): boolean; finishStep() }`;
    - `step` usando `tryMove` de `logic/grid`.
  - **Como verificar:** os testes da 4.1 passam.

- [x] **4.3 Frames de animação, com teste antes**
  - **Criar** `src/logic/spriteFrames.test.ts`. Testar que:
    - a linha do sheet vem da direção (`down` 0, `left` 1, `right` 2, `up` 3);
    - parado, a coluna é 0;
    - andando, a coluna segue a sequência `[0, 1, 0, 2]` a 8 fps, conforme o tempo `t`.
  - **Criar** `src/logic/spriteFrames.ts`: `frameFor(facing, moving, tSeconds): { col: number; row: number }`.

- [x] **4.4 Controles de teclado**
  - **Criar** `src/player/controls.ts`, com o mapa de teclas no formato do `KeyboardControls` do drei:
    - `up`: `['ArrowUp', 'KeyW']`
    - `down`: `['ArrowDown', 'KeyS']`
    - `left`: `['ArrowLeft', 'KeyA']`
    - `right`: `['ArrowRight', 'KeyD']`
  - **Alterar** `src/scene/GameCanvas.tsx`: envolver o `<Canvas>` com `<KeyboardControls map={controlsMap}>`.

- [x] **4.5 Componente do jogador**
  - **Criar** `src/player/Player.tsx`:
    - **Textura:** `loadSpriteTexture('player').clone()`, com `repeat = (1/3, 1/4)`.
    - **Inicialização:** no mount, chamar `usePlayerStore.getState().init(map.spawn)` e definir `playerVisual.set(...tileToWorld(map.spawn))` para evitar lerp da câmera a partir de `(0, 0, 0)` no primeiro frame.
    - **Movimento, no `useFrame`:**
      1. Ler as teclas com `useKeyboardControls()[1]()`.
      2. Se o jogador está parado e alguma direção está pressionada, chamar `step` e guardar o momento de início. A prioridade é a última tecla pressionada; se não houver, a ordem é up > down > left > right.
      3. Interpolar a posição visual de `tileToWorld(from)` até `tileToWorld(grid.pos)` em `STEP_DURATION_MS`.
      4. Ao chegar, chamar `finishStep()`. Se a tecla continuar pressionada, o próximo `step` acontece no mesmo frame, para o movimento ficar contínuo.
      5. Copiar a posição para `playerVisual`.
    - **Frame do sprite:** aplicar `frameFor` em `texture.offset`: `x = col / 3`, `y = 1 - (row + 1) / 4`.
    - **Renderização:** um `<SpriteObject>` de 1×1 tile.
  - **Alterar** `GameCanvas.tsx`: renderizar `<Player map={map} />`.
  - **Como verificar:** o jogador anda em grid, anima, vira sem andar quando bloqueado, e a câmera segue.

- [x] **4.6 Estado exposto para depuração e E2E**
  - **Criar** `src/debug/exposeGameState.ts`. Quando `import.meta.env.DEV`, define `window.__game = { player: () => usePlayerStore.getState(), map: () => useMapStore.getState().map }`.
  - **Criar** `src/global.d.ts`, com a declaração de tipo de `window.__game`.
  - **Alterar** `src/main.tsx`: chamar `exposeGameState()`.

---

## Fase 5 — Efeitos visuais (`feat/visual-fx`)

- [x] **5.1 Painel de ajuste visual**
  - **Criar** `src/debug/visualControls.ts`: hook `useVisualControls()` com `useControls` do leva, organizado em pastas.

    | Pasta | Campos |
    |-------|--------|
    | Luz | `sunIntensity`, `ambient`, `sunPosition` |
    | Névoa | `fogColor`, `fogDensity` |
    | Bloom | `threshold`, `intensity` |
    | DoF | `focalLength`, `bokehScale` |
    | Partículas | `count` e `speed` |

    Os valores padrão vêm de `scene/constants.ts`.
  - **Alterar** `src/App.tsx`: adicionar `<Leva hidden={!import.meta.env.DEV} />`.
  - **Alterar** `src/scene/Lights.tsx`: ler a intensidade e a posição do hook.
  - **Alterar** `src/scene/GameCanvas.tsx`: incluir `{import.meta.env.DEV && <Perf position="top-left" />}` dentro do Canvas.

- [x] **5.2 Névoa**
  - **Alterar** `src/scene/GameCanvas.tsx`: adicionar `<color attach="background" args={[fogColor]} />` e `<fogExp2 attach="fog" args={[fogColor, fogDensity]} />`, com os valores de `useVisualControls`.

- [x] **5.3 Janelas emissivas**
  - **Alterar** `src/world/SpriteObject.tsx`: aceitar `children`, renderizados dentro do grupo.
  - **Alterar** `src/world/WorldObjects.tsx`. Em cada `building`, adicionar como filho um plano das janelas:
    - posicionado a `z + 0.01`, sobre a área das janelas do placeholder;
    - `meshBasicMaterial`, `toneMapped = false` e cor `[2.5, 2.0, 1.2]`, acima de 1 para passar do limiar do bloom.

- [x] **5.4 Pós-processamento**
  - **Criar** `src/scene/Effects.tsx` com um `<EffectComposer multisampling={0}>` contendo:
    - `<Bloom mipmapBlur luminanceThreshold={threshold} intensity={intensity} />`;
    - `<DepthOfField ref={dofRef} focalLength bokehScale />`, com `dofRef.current.target.copy(playerVisual)` atualizado no `useFrame`;
    - `<Vignette offset={0.3} darkness={0.6} />`;
    - `<ToneMapping mode={ToneMappingMode.ACES_FILMIC} />`.
  - **Alterar** `GameCanvas.tsx`: renderizar `<Effects />` por último.

- [x] **5.5 Partículas de poeira**
  - **Criar** `src/scene/particles/dustShader.ts` com `vertexShader` e `fragmentShader`:
    - **uniforms:** `uTime`, `uSpeed`, `uSize`, `uColor`;
    - **vértice:** deriva com `sin(uTime * uSpeed + aSeed * 6.28)` em xz e flutuação em y; `gl_PointSize` com atenuação por distância;
    - **fragmento:** círculo suave (`smoothstep` em `gl_PointCoord`).
  - **Criar** `src/scene/particles/Dust.tsx`:
    - `<points>` com `BufferGeometry`, atributos `position` (aleatório no retângulo do mapa, y entre 0.2 e 4) e `aSeed`;
    - `ShaderMaterial` com `transparent`, `depthWrite: false`, `blending: AdditiveBlending` e `fog: false`;
    - atualizar `uTime` no `useFrame`;
    - `count` vem de `useVisualControls`.
  - **Alterar** `GameCanvas.tsx`: renderizar `<Dust map={map} />`.

---

## Fase 6 — Base de batalhas (`feat/battle-core`)

Prepara o terreno das batalhas sem UI (decisões 8 e 9 do `context.md`). O núcleo (`types.ts`, `ports.ts`, `contract/`, `fake/`) é TypeScript puro, sem `three`, React ou `@pkmn/*`. A lógica real de batalhas entra isolada em `src/battle/adapters/pkmn/` usando `@pkmn/sim` e `@pkmn/protocol` (decisão T10), passando pela mesma suíte de contrato e rodando num Web Worker.

- [x] **6.1 Tipos e portas**
  - **Criar** `src/battle/types.ts`:
    - `type Side = 'p1' | 'p2'`
    - `type Seed = [number, number, number, number]`
    - `type CreatureSet = { id: string; level: number; actions: string[] }`. Os `id` são opacos: só o adaptador sabe resolvê-los.
    - `type BattleOptions = { format: string; seed: Seed; teams: Record<Side, CreatureSet[]> }`
    - `type Choice = { kind: 'action'; index: number } | { kind: 'switch'; slot: number }`
    - `type BattleRequest = { side: Side; actions: { index: number; id: string; disabled: boolean }[]; switches: { slot: number; id: string; fainted: boolean; active: boolean }[]; forceSwitch: boolean }`
    - `type BattleEvent` (união discriminada por `type`): `start`, `turn { turn }`, `switch { side, slot, creatureId }`, `action { side, actionId }`, `damage { side, hp, maxHp }`, `faint { side }`, `end { winner: Side | null }`.
  - **Criar** `src/battle/ports.ts`:
    - `interface BattleEngine`, toda assíncrona para funcionar igual dentro e fora do worker:
      - `start(opts: BattleOptions): Promise<BattleEvent[]>`
      - `request(side: Side): Promise<BattleRequest | null>`. Devolve `null` quando a batalha acabou ou quando o lado não precisa escolher (ex.: durante um `forceSwitch` apenas do oponente).
      - `choose(side: Side, choice: Choice): Promise<BattleEvent[]>`. Devolve `[]` até que todos os lados com request pendente tenham escolhido (ambos num turno normal; só o lado afetado num `forceSwitch` unilateral); aí resolve o turno e devolve os eventos dele. Escolha inválida rejeita com `InvalidChoiceError`.
      - `dispose(): Promise<void>`
    - `interface CreatureDex`: `get(id): CreatureInfo | undefined` e `list(): CreatureInfo[]`, com `CreatureInfo = { id; name; spriteKey; types: string[]; baseStats: Record<'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe', number> }`.
    - `class InvalidChoiceError extends Error` com `this.name = 'InvalidChoiceError'` (decisão T11).
    - `function isInvalidChoiceError(err: unknown): boolean`: retorna `true` se `err instanceof InvalidChoiceError || (err instanceof Error && err.name === 'InvalidChoiceError')`.
    - `type EngineBundle = { engine: BattleEngine; dex: CreatureDex }`.
    - `type EngineFactory = () => EngineBundle | Promise<EngineBundle>`.

- [ ] **6.2 Suíte de contrato (falhando)**
  - **Criar** `src/battle/contract/engineContract.ts`: exporta `describeEngineContract(name: string, factory: EngineFactory, fixture: BattleOptions)`, que registra com `describe`/`it` do vitest os testes que **todo** adaptador precisa passar:
    - `start` devolve `start` como primeiro evento e um `switch` por lado;
    - depois do `start`, `request('p1')` e `request('p2')` não são `null` e listam pelo menos uma ação;
    - `choose` com índice inexistente rejeita satisfazendo `isInvalidChoiceError`;
    - num turno normal, o primeiro `choose` devolve `[]` e o segundo devolve eventos contendo `turn`;
    - **determinismo:** dois motores com o mesmo `seed` e as mesmas escolhas geram listas de eventos idênticas (`toEqual`);
    - escolhendo sempre a primeira ação habilitada (ou a primeira troca com `!fainted && !active` quando `forceSwitch`), respeitando `request(side) !== null` antes de chamar `choose`, a batalha termina em até 100 turnos com um evento `end`, e depois disso `request` devolve `null` para ambos os lados;
    - todo `creatureId` emitido existe em `dex.get`;
    - depois de `dispose`, `choose` rejeita.
  - **Criar** `src/battle/fake/fakeEngine.test.ts`: chama `describeEngineContract('fake', createFakeEngine, FAKE_FIXTURE)`. Falha porque o motor ainda não existe.
  - **Como:** o arquivo de contrato não termina em `.test.ts`, então não roda sozinho; ele é reaproveitado pelo teste de cada adaptador.

- [ ] **6.3 Motor falso**
  - **Criar** `src/battle/fake/fakeDex.ts`: `CreatureDex` com 2 placeholders genéricos, `placeholder-a` e `placeholder-b`, com `spriteKey: 'player'` (reaproveita a textura existente) e status fixos. Não representam nenhuma espécie.
  - **Criar** `src/battle/fake/rng.ts`: PRNG `sfc32(seed: Seed)` puro, que devolve `() => number` em `[0, 1)`.
  - **Criar** `src/battle/fake/fakeEngine.ts`: `createFakeEngine(): EngineBundle`. Regras mínimas, só para exercitar a porta:
    - 1 criatura ativa por lado, com `hp = baseStats.hp`;
    - cada ação causa `max(1, floor(atk * (0.85 + rng() * 0.15)) - floor(def / 2))` de dano;
    - quem tem maior `spe` age primeiro; o empate é decidido pelo `rng`;
    - `switch` troca a criatura ativa; `switches` informa `active` e `fainted` por slot;
    - criatura com `hp = 0` emite `faint` e força a troca (`forceSwitch: true` só para o lado que perdeu a criatura; `request` do outro lado devolve `null` até a troca); sem criaturas vivas, emite `end`.
  - **Criar** `src/battle/fake/fixture.ts`: `FAKE_FIXTURE: BattleOptions` com `format: 'fake-singles'`, seed fixo e 2 criaturas por time.
  - **Como verificar:** os testes da 6.2 passam.

- [ ] **6.4 Instalar `@pkmn/sim` e `@pkmn/protocol` + testes do adaptador (falhando)**
  - **Alterar** `package.json`: rodar `npm i @pkmn/sim @pkmn/protocol`.
  - **Alterar** `vite.config.ts`: adicionar `optimizeDeps: { include: ['@pkmn/sim', '@pkmn/protocol'] }` para garantir pre-bundling limpo dos módulos CJS/ESM no dev server.
  - **Criar** `src/battle/adapters/pkmn/fixture.ts`: `PKMN_FIXTURE: BattleOptions` com `format: 'gen9customgame'` (mecânicas modernas), `seed: [1, 2, 3, 4]` e 2 criaturas por time com golpes de dano determinísticos.
  - **Criar** `src/battle/adapters/pkmn/protocolMapper.test.ts`: testes unitários (falhando) da tradução de linhas do protocolo do `@pkmn/sim` via `@pkmn/protocol` (`|start|`, `|turn|`, `|switch|`, `|move|`, `|-damage|` com `hp/maxHp` e `0 fnt`, `|faint|`, `|win|`, `|tie|`) para `BattleEvent[]`.
  - **Criar** `src/battle/adapters/pkmn/pkmnEngine.test.ts`: chama `describeEngineContract('pkmn', createPkmnEngine, PKMN_FIXTURE)`. Falha porque o adaptador ainda não existe.

- [ ] **6.5 Implementar o adaptador `@pkmn/sim`**
  - **Criar** `src/battle/adapters/pkmn/pkmnDex.ts`: `createPkmnDex(format: string): CreatureDex`, lendo espécies de `Dex.forFormat(format)` do `@pkmn/sim` e mapeando para `CreatureInfo` (`id`, `name`, `types`, `baseStats`, `spriteKey: 'player'` como fallback até entrarem sprites de batalha).
  - **Criar** `src/battle/adapters/pkmn/protocolMapper.ts`: `mapProtocolChunk(chunk: string): BattleEvent[]`, usando `Protocol.parse` do `@pkmn/protocol` para converter as linhas do stream omnisciente em `BattleEvent[]` sem parsing manual de strings; converte `p1a: ...` / `p2a: ...` em `Side` e `hp/maxHp` / `0 fnt` em `{ hp, maxHp }`.
  - **Criar** `src/battle/adapters/pkmn/pkmnEngine.ts`: `createPkmnEngine(): EngineBundle`, encapsulando `BattleStreams.BattleStream`, `BattleStreams.getPlayerStreams` e `Teams.pack` do `@pkmn/sim`:
    - converte cada `CreatureSet` em `PokemonSet` com defaults válidos (`name`, `species: id`, `level`, `moves: actions`, `ability`, `item: ''`, `nature: 'Hardy'`, `evs`/`ivs` zerados ou padrão) e empacota com `Teams.pack`;
    - inicia com `>start {"formatid": opts.format, "seed": opts.seed}`, `>player p1 ...` e `>player p2 ...`;
    - lê os `|request|` de `streams.p1` e `streams.p2`, traduzindo para `BattleRequest` (índices 0-based ↔ 1-based do Showdown; `wait: true` vira `null`; `forceSwitch` mapeado diretamente; `switches` com `active` e `fainted`);
    - em `choose(side, choice)`: valida contra o `BattleRequest` atual e rejeita com `InvalidChoiceError` se inválido ou após `dispose`; envia `>p1 move ${index + 1}` ou `>p1 switch ${slot + 1}`;
    - devolve `[]` enquanto ainda houver outro lado com request pendente; quando todos os lados pendentes responderem, drena os chunks do stream omnisciente até o próximo `|request|` ou `|win|`/`|tie|` e retorna os `BattleEvent[]` traduzidos pelo `protocolMapper`;
    - `dispose()` fecha o stream e marca o motor como encerrado.
  - **Criar** `src/battle/adapters/pkmn/index.ts`: re-exporta apenas `createPkmnEngine` e `PKMN_FIXTURE` (nenhum tipo de `@pkmn/sim` ou `@pkmn/protocol` vaza para fora da pasta).
  - **Como verificar:** os testes da 6.4 (`protocolMapper.test.ts` e `pkmnEngine.test.ts`) passam.

- [ ] **6.6 Registro de motores (teste antes)**
  - **Criar** `src/battle/registry.test.ts`. Testar que:
    - `await createBattleEngine('fake')` e `await createBattleEngine('pkmn')` devolvem `{ engine, dex }`;
    - um nome desconhecido rejeita listando os nomes válidos (`fake`, `pkmn`);
    - sem argumento, usa `import.meta.env.VITE_BATTLE_ENGINE` e, se não houver, `'pkmn'` (usar `vi.stubEnv`).
  - **Criar** `src/battle/registry.ts`: `ENGINES: Record<string, EngineFactory>` com `fake` e `pkmn` usando dynamic `import()` (code-splitting para não carregar `@pkmn/sim` quando o motor escolhido for `fake`), e `async createBattleEngine(kind?): Promise<EngineBundle>`. Um adaptador futuro entra com **uma linha** neste registro.
  - **Criar** `src/env.d.ts`: amplia `ImportMetaEnv` com `readonly VITE_BATTLE_ENGINE?: string`.
  - **Criar** `.env.example` com `VITE_BATTLE_ENGINE=pkmn`. O `.gitignore` ignora `.env*`, então adicionar a exceção `!.env.example`.

- [ ] **6.7 Execução em Web Worker**
  - **Alterar** `package.json`: rodar `npm i comlink`.
  - **Criar** `src/battle/worker/battle.worker.ts`: expõe via `Comlink.expose` um controlador de worker com `init(kind?: string): Promise<void>` (instancia o motor via `createBattleEngine(kind)` dentro do worker, mantendo o peso do `@pkmn/sim` fora da main thread) e repassa `start`, `request`, `choose` e `dispose`.
  - **Criar** `src/battle/worker/createWorkerEngine.ts`: `async createWorkerEngine(kind?: string): Promise<{ engine: BattleEngine; terminate(): void }>`, com `new Worker(new URL('./battle.worker.ts', import.meta.url), { type: 'module' })`, `Comlink.wrap` e `await proxy.init(kind)`.
  - **Alterar** `vite.config.ts`: `worker: { format: 'es' }`.
  - **Alterar** `src/debug/exposeGameState.ts` e `src/global.d.ts`: adicionar `window.__game.battleSmoke(engine?: 'fake' | 'pkmn'): Promise<BattleEvent['type'][]>`, que cria o motor no worker (padrão `'pkmn'`), roda o fixture correspondente (`PKMN_FIXTURE` ou `FAKE_FIXTURE`) escolhendo sempre a primeira ação habilitada (ou a primeira troca válida com `!fainted && !active`, se `forceSwitch`) até o `end`, chama `terminate` e devolve a lista de tipos de evento.
  - **Como verificar:** no console do Chrome em modo dev, `await __game.battleSmoke('fake')` e `await __game.battleSmoke('pkmn')` terminam com `'end'` sem travar a renderização. O E2E da 7.1 cobre isso.

- [ ] **6.8 Guia do adaptador**
  - **Criar** `src/battle/README.md`, explicando:
    - as portas `BattleEngine` e `CreatureDex`, e por que são assíncronas (worker);
    - como o adaptador `@pkmn/sim` em `src/battle/adapters/pkmn/` implementa as portas usando `@pkmn/protocol` sem vazar tipos externos;
    - como criar novos adaptadores ou mods customizados do `@pkmn/sim`: pasta `src/battle/adapters/<nome>/`, uma `EngineFactory`, um teste que chama `describeEngineContract` e uma linha no `registry.ts`;
    - que os dados de criaturas (nome, tipos, status, sprite) vêm só do `CreatureDex` do adaptador, e os sprites entram pelo registro de `src/world/assets.ts`.

---

## Fase 7 — E2E e documentação (`feat/e2e`)

- [ ] **7.1 Testes E2E de exploração**
  - **Criar** `e2e/explore.spec.ts`:
    - **Antes de cada teste:** `page.goto('/')`, esperar o `canvas` ficar visível e `await page.waitForFunction(() => window.__game?.map())`.
    - **Console limpo:** durante o carregamento não aparece nenhum `console.error`, verificado com `page.on('console')`.
    - **Movimento:** depois de `keyboard.down('ArrowUp')`, aguardar o tempo de 1 passo e `keyboard.up('ArrowUp')`; `player().grid.pos.y` diminuiu em 1.
    - **Colisão:** andar até um tile bloqueado conhecido do `hub.json` (por exemplo, a borda inferior a partir do spawn). A posição para no último tile livre e `facing` muda.
    - **WASD:** a tecla `KeyD` move o jogador para a direita.
    - **Motores de batalha no worker:** `await page.evaluate(() => window.__game.battleSmoke('fake'))` e `await page.evaluate(() => window.__game.battleSmoke('pkmn'))` devolvem listas que começam com `'start'` e terminam com `'end'` sem erros no console (valida o bundle do `@pkmn/sim` no Chrome real).
  - **Como verificar:** `npm run e2e` passa.

- [ ] **7.2 Atualizar o CLAUDE.md e o AGENTS.md**
  - **Alterar** `CLAUDE.md` e `AGENTS.md`: trocar a seção "Planned stack" por uma de arquitetura que explique:
    - `logic/` é puro e testado; `scene/`, `world/` e `player/` são a camada R3F;
    - `playerVisual` é a ponte entre jogador, câmera e DoF;
    - o registro de assets cai em placeholders quando falta PNG;
    - o mapa é gerado no formato Tiled pelo `npm run map:generate`;
    - `battle/` expõe as portas `BattleEngine`/`CreatureDex`, inclui os adaptadores `fake` e `pkmn` (`@pkmn/sim` + `@pkmn/protocol`) rodando em Web Worker via `comlink`, o motor é escolhido por `VITE_BATTLE_ENGINE` e todo adaptador passa por `describeEngineContract` (ver `src/battle/README.md`).

---

## Release (`release/001-mvp`)

- [ ] **R.1 Merge das fases**
  - **Como:**
    1. `git checkout main && git checkout -b release/001-mvp`.
    2. Fazer `git merge --no-ff` das branches `feat/setup`, `feat/grid-logic`, `feat/scene`, `feat/player`, `feat/visual-fx`, `feat/battle-core` e `feat/e2e`, nessa ordem.
    3. Rodar `npm run lint && npm test && npm run build`.

- [ ] **R.2 Teste manual no Chrome (localhost:4200)**
  - Subir com `npm run dev` e conferir:
    - o mapa carrega;
    - as sombras dos sprites saem recortadas;
    - o jogador anda em grid nas 4 direções, com animação;
    - a colisão funciona na borda, nas construções e nas árvores;
    - a câmera segue sem girar;
    - as janelas brilham com o bloom;
    - a névoa aparece ao fundo;
    - há partículas no ar;
    - o DoF mantém o jogador em foco;
    - o painel do leva altera os efeitos ao vivo;
    - o `r3f-perf` mostra ~60 fps;
    - `await __game.battleSmoke('fake')` e `await __game.battleSmoke('pkmn')` no console terminam com `'end'`, sem erros.
  - Registrar os problemas encontrados como tasks novas na fase correspondente.

- [ ] **R.3 Abrir o PR para a `main`**
  - É preciso um remote no GitHub (decisão T7): perguntar ao usuário antes.
  - No topo do PR, listar as decisões T1 a T11, as decisões 1 a 9 do `context.md` e o [Registro de alterações](#registro-de-alterações).

---

## Registro de alterações

| Data | Fase/Task | Alteração | Motivo |
|------|-----------|-----------|--------|
| 2026-12-02 | Fase 6 (nova), Fase 7, Release, `context.md` | Nova Fase 6, "Base de batalhas" (`feat/battle-core`). A antiga Fase 6 (E2E) virou Fase 7, com teste do worker na 7.1 e `battle/` documentado na 7.2. A Release passa a mesclar `feat/battle-core` e a checar `battleSmoke`. Novas decisões 9, T8 e T9; `comlink` entrou no MVP. | Pedido do usuário: deixar a spec 001 pronta para as batalhas sem depender da resposta da Q1. |
| 2026-12-02 | Fase 1, 3, 4, 6, 7, Release, `context.md` | Adicionado adaptador real de batalhas com `@pkmn/sim` + `@pkmn/protocol` (novas tasks 6.4 e 6.5; antigas 6.4–6.6 viraram 6.6–6.8), com code-splitting no registro, suporte a `forceSwitch` unilateral, `active` em `switches`, checagem de erro cross-worker (`T11`), `optimizeDeps` no Vite e smoke E2E de `'pkmn'` no Chrome (7.1 e R.2). Corrigidas inconsistências entre `context.md` e `tasks.md`: remoção de referências a "billboard" em `context.md`, inclusão de `src/battle/` na 1.5, `AGENTS.md` nas 1.1/1.6/7.2, `--passWithNoTests` na 1.2, remoção da prop `emissive?` não usada na 3.6 e inicialização de `playerVisual` no spawn na 4.5. Novas decisões T10 e T11. | Revisão do `tasks.md` e pedido do usuário para importar a lógica de batalhas com `@pkmn/sim`. |
