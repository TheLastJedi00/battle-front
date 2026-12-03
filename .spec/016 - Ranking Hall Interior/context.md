# Spec 016 — Interior do Ranking Hall

## Contexto e relação com as Specs 001–015

- Esta **Spec 016** entrega o **Ranking Hall** (`BattleFrontier_RankingHall`) — o salão panorâmico de `53×15` tiles estilo museu (ao som clássico de `MUS_LILYCOVE_MUSEUM`) que reúne os **10 quadros oficiais de recordes** de todas as instalações da Battle Frontier (4 da Battle Tower + Dome, Pike, Factory, Palace, Arena e Pyramid), além de 2 placas direcionais e 3 NPCs.

## Catálogo da sala (`pokeemerald-expansion`)

Porta externa na ilha (`frontier.json`): **`(91, 12)` → `MAP_BATTLE_FRONTIER_RANKING_HALL #0`** (saída devolve o jogador a `(91, 13)` olhando `down`).

| Mapa original (`mapId`) | Dimensão | Tilesets | Música | NPCs | Signs | Warps |
|---|---:|---|---|---:|---:|---:|
| `BattleFrontier_RankingHall` | `53×15` | `gTileset_Building` + `gTileset_BattleFrontierRankingHall` | `MUS_LILYCOVE_MUSEUM` | 3 | 12 | 2 (`(26,14)`, `(27,14)`) |

### NPCs originais (3) & 12 `bg_events`
- **NPCs:** `Attendant` `(24,13)` (`TEALA`), `NinjaBoy` `(4,10)` e `Boy` `(44,11)` (`BOY_3`).
- **10 Quadros de Recordes (`showResults` via `ResultsBoard.tsx`):**
  - Centro (Battle Tower): `TowerSinglesRecords` `(26,9)`, `TowerDoublesRecords` `(23,8)`, `TowerMultisRecords` `(26,5)`, `TowerLinkRecords` `(29,8)`;
  - Ala Oeste: `PikeRecords` `(6,9)`, `DomeRecords` `(8,7)`, `FactoryRecords` `(10,9)`;
  - Ala Leste: `ArenaRecords` `(42,9)`, `PyramidRecords` `(44,7)`, `PalaceRecords` `(46,9)`.
- **2 Placas Direcionais:** `DomePikeFactoryRecordsSign` `(16,8)` e `PalaceArenaPyramidRecordsSIgn` `(36,8)`.

## Decisões arquitetônicas

| # | Decisão | Motivo |
|---|---|---|
| 1 | **Nova música original `MUS_LILYCOVE_MUSEUM`:** adicionar `mus_lilycove_museum` em `extractAudio.ts` e `audio/types.ts`. | Garante a atmosfera solene de galeria de troféus do Ranking Hall. |
| 2 | **Reuso direto de `ResultsBoard.tsx` para todos os 10 quadros:** cada painel exibe o título oficial da instalação, modalidade (Lv.50 / Open Level) e recorde/ranking de sessão estilo museu. | Consistência visual com os painéis da Spec 007 e código enxuto. |
| 3 | **Galeria 3D panorâmica (`RankingHallProps3D.tsx`):** molduras douradas 3D com iluminação dedicada (`PointLight` suave) sobre cada um dos 10 quadros, colunas de mármore ao longo dos 53 tiles de largura e tapete central solene. | Transforma o salão `53×15` em uma verdadeira galeria HD-2D. |

## Escopo

### Incluído na Spec 016
- [ ] Extração de `BattleFrontier_RankingHall` (`53×15`) + sprite `boy_3` + música `mus_lilycove_museum`.
- [ ] Registro em `INTERIOR_MAP_URLS` + porta externa `(91, 12)` ↔ `(91, 13)`.
- [ ] Scripts dos 3 NPCs + todos os 12 `bg_events` em `src/logic/rankingHallScripts.ts`.
- [ ] Galeria 3D `RankingHallProps3D.tsx`, testes TDD, integridade e E2E (`e2e/ranking-hall.spec.ts`).
