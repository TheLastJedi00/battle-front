# Spec 015 — Interior do Reception Gate

## Contexto e relação com as Specs 001–014

- Esta **Spec 015** entrega o **Reception Gate** (`BattleFrontier_ReceptionGate`) — o portão de boas-vindas que liga o cais do S.S. Tidal (sul) ao pátio principal da Battle Frontier (norte), onde o jogador encontra **Scott**, recebe o **Frontier Pass** e conversa com os 4 guias oficiais sobre as 7 instalações, regras gerais e o Frontier Pass.
- Destaque técnico: o `ReceptionGate` possui **2 warps externos distintos** (`(26, 65)` sul `#0` ↔ `(4, 13)` e `(26, 61)` norte `#1` ↔ `(4, 1)`), permitindo atravessar fisicamente o prédio de sul a norte e de norte a sul, exatamente como no Pokémon Emerald!

## Catálogo da sala (`pokeemerald-expansion`)

Portas externas na ilha (`frontier.json`):
- **Sul (cais):** `(26, 65)` → `MAP_BATTLE_FRONTIER_RECEPTION_GATE #0` (saída devolve a `(26, 66)` olhando `down`).
- **Norte (praça):** `(26, 61)` → `MAP_BATTLE_FRONTIER_RECEPTION_GATE #1` (saída devolve a `(26, 60)` olhando `up`).

| Mapa original (`mapId`) | Dimensão | Tilesets | Música | NPCs | Signs | Warps |
|---|---:|---|---|---:|---:|---:|
| `BattleFrontier_ReceptionGate` | `9×14` | `gTileset_General` + `gTileset_BattleFrontier` | `MUS_B_TOWER_RS` | 5 | 0 | 2 (`(4,13) #8`, `(4,1) #9`) |

### NPCs originais (5)
1. `LOCALID_FRONTIER_RECEPTION_GREETER` `(0,11)` `TEALA`: recepcionista de boas-vindas (`Greeter`).
2. `LOCALID_FRONTIER_RECEPTION_GUIDE` `(8,11)` `TEALA`: **Guia das 7 Instalações** (`FacilityGuide`) com menu interativo listando Battle Tower, Battle Dome, Battle Palace, Battle Arena, Battle Factory, Battle Pike e Battle Pyramid!
3. `RulesGuide` `(8,4)` `MAN_2`: guia de regras gerais da Battle Frontier.
4. `FrontierPassGuide` `(0,4)` `MAN_2`: guia do **Frontier Pass** (explicando Símbolos Silver/Gold, Cartão de Treinador e Mapa da Ilha).
5. `LOCALID_FRONTIER_RECEPTION_SCOTT` `(4,5)` `SCOTT`: cena de boas-vindas opcional de Scott (`OBJ_EVENT_GFX_SCOTT`) na primeira travessia, concedendo o Frontier Pass simbólico e apresentando a ilha.

## Decisões arquitetônicas

| # | Decisão | Motivo |
|---|---|---|
| 1 | **Passagem bidirecional com 2 `destWarpId` (`#0` sul e `#1` norte):** estender `resolveWarpSpawn` em `src/logic/interiorMap.ts` para respeitar ambos os portais (`#8` → `(26,66)` `down` e `#9` → `(26,60)` `up`), além do tapete norte (pressionar `up` em `(4,1)` sai para o norte). | Reproduz o atravessamento real do portão principal da ilha. |
| 2 | **Extração do sprite `OBJ_EVENT_GFX_SCOTT`:** extraído aqui para o Reception Gate e reutilizado diretamente na Spec 017 (`Scott's House`). | Elimina trabalho duplicado na Spec 017. |
| 3 | **Mobiliário 3D de portaria (`ReceptionGateProps3D.tsx`):** 4 balcões laterais simétricos (`MB_COUNTER`), pórticos de entrada sul e norte e tapete central de recepção. | Mantém fidelidade HD-2D ao corredor de recepção. |

## Escopo

### Incluído na Spec 015
- [ ] Extração de `BattleFrontier_ReceptionGate` (`9×14`) + `OBJ_EVENT_GFX_SCOTT`.
- [ ] Suporte a warps bidirecionais sul/norte (`#0`/`#1` ↔ `(26,65)`/`(26,61)`).
- [ ] Scripts completos em `src/logic/receptionGateScripts.ts` (`Greeter`, `FacilityGuide` multi-tópico das 7 instalações, `RulesGuide`, `FrontierPassGuide` e boas-vindas de `Scott`).
- [ ] Mobiliário 3D `ReceptionGateProps3D.tsx`, testes TDD, integridade e E2E (`e2e/reception-gate.spec.ts`).
