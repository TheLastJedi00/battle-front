# Arquitetura de Batalhas (`src/battle/`)

Este módulo implementa a camada de batalhas usando **Ports & Adapters**, mantendo o núcleo desacoplado de Three.js, React e bibliotecas externas de simulação.

## Portas (`types.ts` e `ports.ts`)

- **`BattleEngine`**: interface totalmente assíncrona (`start`, `request`, `choose`, `dispose`) para funcionar de forma idêntica no thread principal (testes unitários) e dentro de um Web Worker via `comlink` (`src/battle/worker/`), sem necessidade de `Comlink.proxy` ou callbacks.
- **`CreatureDex`**: catálogo somente leitura (`get`, `list`) que expõe metadados de criaturas (`id`, `name`, `spriteKey`, `types`, `baseStats`).
- **`InvalidChoiceError` / `isInvalidChoiceError`**: erros cruzando `postMessage` no worker perdem o protótipo da classe, então `InvalidChoiceError` define `this.name = 'InvalidChoiceError'` e deve ser checado com `isInvalidChoiceError(err)`.

## Adaptador `@pkmn/sim` (`src/battle/adapters/pkmn/`)

Implementação de referência usando `@pkmn/sim` e `@pkmn/protocol` (formato padrão `gen9customgame`, mecânicas modernas):

- `pkmnEngine.ts`: encapsula `BattleStreams.BattleStream` e `Teams.pack`, traduzindo `|request|` para `BattleRequest` e validando escolhas antes de enviar comandos ao simulador.
- `protocolMapper.ts`: usa `Protocol.parse`, `Protocol.parsePokemonIdent`, `Protocol.parseDetails` e `Protocol.parseHealth` do `@pkmn/protocol` para converter eventos do stream omnisciente em `BattleEvent[]`.
- `pkmnDex.ts`: implementa `CreatureDex` a partir de `Dex.forFormat(...)`.
- `index.ts`: exporta apenas `createPkmnEngine` e `PKMN_FIXTURE` — nenhum tipo de `@pkmn/*` vaza para fora da pasta.

## Como criar um novo adaptador (ou mod customizado)

1. Crie uma pasta `src/battle/adapters/<nome>/`.
2. Exporte uma `EngineFactory` (`() => EngineBundle | Promise<EngineBundle>`) e um `BattleOptions` de fixture.
3. Crie um arquivo `<nome>Engine.test.ts` chamando `describeEngineContract('<nome>', create<Nome>Engine, FIXTURE)`.
4. Registre o adaptador em `src/battle/registry.ts` (com `import()` dinâmico para manter code-splitting) e selecione via `VITE_BATTLE_ENGINE=<nome>`.
5. Os sprites correspondentes aos `spriteKey` do `CreatureDex` entram no registro central em `src/world/assets.ts`.
