# Spec 008 — Interior da Battle Dome

## Contexto e relação com as Specs 001–007

- Na **Spec 007** entregamos toda a fundação reutilizável de interiores HD-2D (`extractInteriorMap.ts`, `interiorMap.ts`, `worldStore.ts`, `TransitionOverlay.tsx`, `InteriorScene.tsx`, `MB_COUNTER`, passos de cutscene e `ResultsBoard.tsx`) além das 7 salas da Battle Tower.
- Esta **Spec 008** é a segunda instalação do roadmap de interiores (ordenada do mais complexo ao mais simples), 100% dedicada à **Battle Dome** — o estádio de torneio mata-mata de 16 treinadores do Pokémon Emerald, sem lógica de combate, reproduzindo todas as **4 salas originais**, a trilha dedicada do Lobby (`MUS_B_DOME_LOBBY`), os 23 NPCs (incluindo plateia animada, locutor, juiz e Dome Ace Tucker), o **Tournament Tree** interativo, os 4 quadros/placas do Lobby e as cutscenes de corredor e arena.

## Catálogo das 4 salas da Battle Dome (`pokeemerald-expansion`)

Porta externa na ilha (`frontier.json`): **`(19, 17)` → `MAP_BATTLE_FRONTIER_BATTLE_DOME_LOBBY #0`** (saída devolve o jogador a `(19, 18)` olhando `down`).

| # | Mapa original (`mapId`) | Dimensão | Tilesets | Música | NPCs | Signs | Função & Fluxo fiel (sem batalha) |
|---|---|---:|---|---|---:|---:|---|
| 1 | `BattleFrontier_BattleDomeLobby` | `23×17` | `gTileset_Building` + `gTileset_BattleDome` | `MUS_B_DOME_LOBBY` | 6 | 4 | Hub do estádio: 2 atendentes (`SinglesAttendant` `(5,10)`, `DoublesAttendant` `(17,10)`), 2 quadros de recordes (`ShowSinglesResults`, `ShowDoublesResults`), quadro **`ShowPrevTourneyTree`** (chave do último torneio), `RulesBoard` multi-tópico e 4 visitantes (`Man`, `Lass`, `FatMan`, `Maniac`). |
| 2 | `BattleFrontier_BattleDomeCorridor` | `48×7` | `gTileset_Building` + `gTileset_BattleDome` | `MUS_B_DOME_LOBBY` | 1 | 0 | Longo corredor esportivo `48×7`: atendente (`LOCALID_DOME_CORRIDOR_ATTENDANT`) conduz o jogador até o vestiário (`PreBattleRoom`) com transição por porta automática. |
| 3 | `BattleFrontier_BattleDomePreBattleRoom` | `9×8` | `gTileset_Building` + `gTileset_BattleDome` | `MUS_B_DOME` | 1 | 0 | Sala de preparação/vestiário: atendente apresenta o próximo oponente da chave (Round 1 / Quarterfinals / Semifinals / Finals), permite consultar o **Tournament Tree UI**, ver dicas de estilo de batalha do oponente e seguir para a arena (ou retornar ao Lobby). |
| 4 | `BattleFrontier_BattleDomeBattleRoom` | `20×10` | `gTileset_Building` + `gTileset_BattleDome` | `MUS_B_DOME` | 15 | 0 | Estádio principal com arquibancada: **11 espectadores**, locutor (`REPORTER_M`), juiz (`MAN_2`), jogador (`VAR_1`) e oponente (`VAR_0`, incluindo opção de participação especial do **Dome Ace Tucker**). Cutscene de entrada sob aplausos (`se_applause`), anúncio do locutor e opção `RETURN TO LOBBY` / `LOOK AROUND`. |

## Decisões arquitetônicas

| # | Decisão | Motivo |
|---|---|---|
| 1 | **Nova música original `MUS_B_DOME_LOBBY` e SFX `se_applause`:** adicionar `mus_b_dome_lobby` e `applause` (`se_applause.mid`) em `extractAudio.ts` (a trilha `mus_b_dome` da arena já existe desde a Spec 006). | Reproduz a transição autêntica do tema calmo do saguão/corredor para a fanfarra épica do estádio. |
| 2 | **UI dedicada do Tournament Tree (`src/ui/TourneyTreeOverlay.tsx`):** modal estilo Pokémon Emerald exibindo a chave de 16 treinadores (4 rodadas: Round 1 → Quarterfinals → Semifinals → Finals) com card do perfil do oponente (classe, estilo de luta, 2 Pokémon assinatura), reutilizada tanto no `ShowPrevTourneyTree` do Lobby quanto na `PreBattleRoom`. | Entrega a mecânica mais icônica da Battle Dome sem depender de motor de batalha. |
| 3 | **Animação de plateia e volumetria 3D do estádio (`BattleDomeProps3D.tsx`):** arquibancadas elevadas em degraus 3D ao norte na `BattleRoom`, holofotes/faixas azuis e douradas com leve `Bloom`, balcões duplos e moldura do telão no `Lobby`, e luminárias ao longo do corredor `48×7`. | Traduz a escala de estádio esportivo da Battle Dome para HD-2D mantendo ~60+ fps. |
| 4 | **Estado de sessão da Dome (`worldStore.domeSession`):** armazena `mode` (`'singles' | 'doubles'`), `levelMode` (`'lv50' | 'open'`), `round` (`1..4`) e `bracket` determinístico para que o Lobby, PreBattleRoom e BattleRoom exibam o mesmo torneio coerente. | Mantém consistência narrativa entre os 4 mapas sem precisar de backend. |

## Escopo

### Incluído na Spec 008
- [ ] Extração das 4 salas da Battle Dome (`extractInteriorMap.ts`), sprites novos (`reporter_m`, `girl_2`, `tucker` se aplicável), `mus_b_dome_lobby` e `se_applause` no `npm run map:import`.
- [ ] Integração em `INTERIOR_MAP_URLS` + warps da porta externa `(19, 17)` ↔ `(11, 16)/(12, 16)` no `BattleDomeLobby`.
- [ ] Mobiliário 3D HD-2D em `src/world/interiors/BattleDomeProps3D.tsx` acoplado ao `InteriorScene.tsx`.
- [ ] Modal `src/ui/TourneyTreeOverlay.tsx` (chave de 16 treinadores + ficha do oponente) acionado por `ScriptStep` `showTourneyTree`.
- [ ] Scripts completos das 4 salas em `src/logic/battleDomeScripts.ts` (Singles/Doubles, `RulesBoard`, 2 `ResultsBoard`, `ShowPrevTourneyTree`, 4 visitantes, cutscene do corredor `48×7`, `PreBattleRoom` e arena com 15 NPCs).
- [ ] Testes TDD, integridade em `frontierIntegrity.test.ts` e E2E no Chrome (`e2e/battle-dome.spec.ts`).

### Fora da Spec 008
- Execução real de batalhas Pokémon na `BattleDomeBattleRoom`.
- Persistência de torneios em servidor externo.

## Impacto na arquitetura

```text
scripts/pokeemerald/
  extractInteriorMap.ts          # adiciona BATTLE_DOME_INTERIOR_SPECS (4 salas)
  extractAudio.ts                # adiciona mus_b_dome_lobby e sfx 'applause'
src/logic/
  interiorMap.ts                 # registra os 4 MAP_BATTLE_FRONTIER_BATTLE_DOME_*
  battleDomeScripts.ts           # scripts, gerador determinístico de chave 16x, Lobby + 3 salas
  battleDomeScripts.test.ts      # testes TDD
src/ui/
  TourneyTreeOverlay.tsx         # visualizador HD-2D da chave do torneio da Battle Dome
src/world/interiors/
  BattleDomeProps3D.tsx          # balcões, telões, corredor de 48 tiles e arquibancada 3D
e2e/
  battle-dome.spec.ts            # suíte E2E no Chrome das 4 salas
```
