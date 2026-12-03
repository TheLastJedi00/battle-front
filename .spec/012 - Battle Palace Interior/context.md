# Spec 012 — Interior da Battle Palace

## Contexto e relação com as Specs 001–011

- Esta **Spec 012** entrega o interior completo da **Battle Palace** — o santuário zen governado pelo Palace Maven Spenser onde os Pokémon lutam por conta própria guiados por sua **Natureza** (Ataque, Defesa ou Suporte).
- Diferentemente das demais instalações internas fechadas, o **Corredor** e a **Battle Room** da Battle Palace utilizam `gTileset_General + gTileset_BattlePalace` em um jardim sereno repleto de Pokémon livres caminhando (`Azurill`, `Kirlia`, `Pikachu`, `Zigzagoon`, `Azumarill`, `Wingull`, `Dusclops`). Sem lógica de combate: foco 100% na fidelidade arquitetônica, guias de Naturezas, 18 NPCs/Pokémon e cutscenes das 3 salas.

## Catálogo das 3 salas da Battle Palace (`pokeemerald-expansion`)

Porta externa na ilha (`frontier.json`): **`(101, 56)` → `MAP_BATTLE_FRONTIER_BATTLE_PALACE_LOBBY #0`** (saída devolve o jogador a `(101, 57)` olhando `down`).

| # | Mapa original (`mapId`) | Dimensão | Tilesets | Música | NPCs | Signs | Função & Fluxo fiel (sem batalha) |
|---|---|---:|---|---|---:|---:|---|
| 1 | `BattleFrontier_BattlePalaceLobby` | `25×12` | `gTileset_Building` + `gTileset_BattlePalace` | `MUS_B_PALACE` | 6 | 3 | Templo de madeira e tatame: 2 atendentes `EXPERT_M` (`SinglesAttendant` `(5,6)`, `DoublesAttendant` `(19,6)`), `ShowSinglesResults` `(2,7)`, `ShowDoublesResults` `(16,7)`, `RulesBoard` `(10,4)` explicando o vínculo de Naturezas, e 4 visitantes (`BlackBelt`, `Maniac`, `Man`, `Beauty`). |
| 2 | `BattleFrontier_BattlePalaceCorridor` | `17×14` | `gTileset_General` + `gTileset_BattlePalace` | `MUS_B_PALACE` | 7 | 0 | **Jardim/Passarela Zen**: atendente `EXPERT_M` (`(8,12)`) escolta o jogador pela ponte/trilha enquanto **6 Pokémon overworld** (`Azurill`, `Kirlia`, `Pikachu`, `Zigzagoon`, `Azumarill`, `Wingull`) habitam o jardim sereno, levando à porta da `BattleRoom` (`(6,3)` ou `(10,3)`). |
| 3 | `BattleFrontier_BattlePalaceBattleRoom` | `15×10` | `gTileset_General` + `gTileset_BattlePalace` | `MUS_B_PALACE` | 5 | 0 | **Arena-Santuário**: atendente `EXPERT_M` (`(1,4)`), jogador (`VAR_1`), oponente (`VAR_0`, com cameo do **Palace Maven Spenser**) acompanhado de **`Dusclops` e `Azurill`** sobre o tablado oriental, diálogos originais e opção `RETURN TO LOBBY` / `LOOK AROUND`. |

## Decisões arquitetônicas

| # | Decisão | Motivo |
|---|---|---|
| 1 | **Suporte a interiores com `gTileset_General` (jardim semi-aberto):** `BattlePalaceCorridor` e `BattlePalaceBattleRoom` usam `gTileset_General` como tileset primário (água/flores/pedras zen), então `InteriorScene.tsx` aplica iluminação dourada suave de pátio oriental (com água animada do atlas preservada!). | Evita estética escura inadequada nos pátios abertos da Battle Palace. |
| 2 | **Extração de sprites de Pokémon overworld:** adicionar `OBJ_EVENT_GFX_AZURILL`, `OBJ_EVENT_GFX_KIRLIA`, `OBJ_EVENT_GFX_PIKACHU`, `OBJ_EVENT_GFX_AZUMARILL`, `OBJ_EVENT_GFX_WINGULL`, `OBJ_EVENT_GFX_DUSCLOPS` e `OBJ_EVENT_GFX_SPENSER` no pipeline `extractSprites.ts` + `extractInteriorMap.ts`. | Deixa o jardim da Battle Palace vivo e idêntico ao Pokémon Emerald. |
| 3 | **Mobiliário oriental 3D (`BattlePalaceProps3D.tsx`):** pilares de madeira laqueada vermelha, lanternas de papel com brilho quente (`Bloom`), biombos shoji e balcões duplos no Lobby, além de lanternas de pedra ao redor do jardim/tablado. | Entrega uma das atmosferas HD-2D mais marcantes da Frontier. |

## Escopo

### Incluído na Spec 012
- [ ] Extração das 3 salas da Battle Palace + sprites de Spenser e dos 6 Pokémon overworld.
- [ ] Registro dos 3 `MAP_BATTLE_FRONTIER_BATTLE_PALACE_*` + porta externa `(101, 56)` ↔ `(101, 57)`.
- [ ] Scripts completos do Lobby (Singles/Doubles, `RulesBoard` de Naturezas, 2 `ResultsBoard`, 4 visitantes), cutscene do `Corridor` zen e apresentação da `BattleRoom` em `src/logic/battlePalaceScripts.ts`.
- [ ] Ambientação 3D oriental em `BattlePalaceProps3D.tsx`.
- [ ] Testes TDD, integridade e E2E no Chrome (`e2e/battle-palace.spec.ts`).

### Fora da Spec 012
- Combate autônomo baseado em Naturezas dentro da `BattleRoom`.

## Impacto na arquitetura

```text
scripts/pokeemerald/
  extractInteriorMap.ts          # adiciona BATTLE_PALACE_INTERIOR_SPECS (3 salas)
src/logic/
  battlePalaceScripts.ts         # scripts do Lobby, Corridor zen e BattleRoom
  battlePalaceScripts.test.ts    # testes TDD
src/world/interiors/
  BattlePalaceProps3D.tsx        # colunas vermelhas, lanternas quentes, biombos e tablado
e2e/
  battle-palace.spec.ts          # suíte E2E no Chrome das 3 salas
```
