# Spec 011 — Interior da Battle Factory

## Contexto e relação com as Specs 001–010

- Esta **Spec 011** entrega o interior completo da **Battle Factory** — o laboratório de alta tecnologia do Factory Head Noland onde os desafiantes alugam 3 Pokémon de um catálogo de 6 **Rental Pokémon** após ouvirem a análise estratégica do pesquisador sobre o estilo do oponente (e podem trocar 1 Pokémon no terminal entre rodadas).
- Mantendo a diretriz do projeto, não implementamos combate: o foco é **100% nas 3 salas originais**, estética laboratorial 3D HD-2D, terminal interativo de seleção/troca de Rental Pokémon (`RentalTerminalOverlay.tsx`), dicas originais do pesquisador e cutscenes de entrada na arena com os 6 cientistas observadores.

## Catálogo das 3 salas da Battle Factory (`pokeemerald-expansion`)

Porta externa na ilha (`frontier.json`): **`(11, 38)` → `MAP_BATTLE_FRONTIER_BATTLE_FACTORY_LOBBY #0`** (saída devolve o jogador a `(11, 39)` olhando `down`).

| # | Mapa original (`mapId`) | Dimensão | Tilesets | Música | NPCs | Signs | Função & Fluxo fiel (sem batalha) |
|---|---|---:|---|---|---:|---:|---|
| 1 | `BattleFrontier_BattleFactoryLobby` | `19×12` | `gTileset_Building` + `gTileset_BattleFactory` | `MUS_B_FACTORY` | 6 | 3 | Recepção high-tech: 2 cientistas recepcionistas (`SinglesAttendant` `(4,7)`, `DoublesAttendant` `(14,7)`), `ShowSinglesResults`, `ShowDoublesResults`, `RulesBoard` (`(9,4)`) e 4 visitantes (`Woman`, `Camper`, `Picnicker`, `FatMan`). |
| 2 | `BattleFrontier_BattleFactoryPreBattleRoom` | `17×14` | `gTileset_Building` + `gTileset_BattleFactory` | `MUS_B_FACTORY` | 1 | 0 | **Laboratório de Rental/Swap**: cientista (`(8,12)`) dá a dica real do estilo de batalha e tipo predominante do oponente (textos originais de `BattleFactoryPreBattleRoom/scripts.inc`), abre o **Terminal de Rental (escolha 3 de 6 Pokémon)** com fichas completas (espécie, item, natureza, 4 golpes) e conduz à `BattleRoom`. |
| 3 | `BattleFrontier_BattleFactoryBattleRoom` | `13×12` | `gTileset_Building` + `gTileset_BattleFactory` | `MUS_B_FACTORY` | 8 | 0 | Arena de testes da Factory: **6 cientistas nas laterais** (`x=0` e `x=12`), jogador (`VAR_F`) e oponente (`VAR_0`, incluindo cameo do **Factory Head Noland**), cutscene de entrada e menu `RETURN TO LOBBY` / `LOOK AROUND`. |

## Decisões arquitetônicas

| # | Decisão | Motivo |
|---|---|---|
| 1 | **UI de Terminal de Rental/Swap (`src/ui/RentalTerminalOverlay.tsx`):** interface limpa inspirada no terminal verde/azul metálico da Battle Factory exibindo os 6 Pokémon disponíveis para aluguel (nome, tipo, item segurado, natureza e 4 golpes autênticos do conjunto Lv.50 / Open Level), permitindo marcar exatamente 3 e confirmar a equipe antes de entrar na arena. | Reproduz a mecânica central que diferencia a Battle Factory de todas as outras instalações. |
| 2 | **Catálogo fiel de dicas e Rental Sets (`src/logic/battleFactorySets.ts`):** tabela pura com pools de Rental Pokémon autênticos do Pokémon Emerald e o gerador de dicas de estilo/tipo do cientista (`Free-spirited`, `High-risk`, `Endurance`, `Slow and steady`, etc.). | Garante 100% de fidelidade aos textos extraídos de `BattleFactoryPreBattleRoom/scripts.inc`. |
| 3 | **Estética laboratorial HD-2D (`BattleFactoryProps3D.tsx`):** bancadas metálicas, tubos/cápsulas de dados com brilho ciano (`Bloom` seletivo), monitores de análise nas paredes e piso industrial reflexivo na `BattleRoom`. | Destaca o tema sci-fi/laboratório da Battle Factory. |

## Escopo

### Incluído na Spec 011
- [ ] Extração das 3 salas da Battle Factory + sprites (`scientist_1`, `woman_1`, `picnicker`, `noland`) em `extractInteriorMap.ts`.
- [ ] Registro dos 3 `MAP_BATTLE_FRONTIER_BATTLE_FACTORY_*` + porta externa `(11, 38)` ↔ `(11, 39)`.
- [ ] Catálogo puro `battleFactorySets.ts`, scripts completos das 3 salas em `battleFactoryScripts.ts` e modal `RentalTerminalOverlay.tsx`.
- [ ] Mobiliário laboratorial 3D em `BattleFactoryProps3D.tsx`.
- [ ] Testes TDD, integridade e E2E no Chrome (`e2e/battle-factory.spec.ts`).

### Fora da Spec 011
- Combate real usando os Rental Pokémon alugados.

## Impacto na arquitetura

```text
scripts/pokeemerald/
  extractInteriorMap.ts          # adiciona BATTLE_FACTORY_INTERIOR_SPECS (3 salas)
src/logic/
  battleFactorySets.ts           # pool de Rental Pokémon e gerador de dicas de estilo/tipo
  battleFactoryScripts.ts        # scripts do Lobby, PreBattleRoom (Rental) e BattleRoom
  battleFactoryScripts.test.ts   # testes TDD
src/ui/
  RentalTerminalOverlay.tsx      # seletor 3-de-6 Rental Pokémon estilo Emerald
src/world/interiors/
  BattleFactoryProps3D.tsx       # terminais, tubos ciano, bancadas e arena de testes
e2e/
  battle-factory.spec.ts         # suíte E2E no Chrome das 3 salas
```
