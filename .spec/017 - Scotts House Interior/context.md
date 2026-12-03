# Spec 017 — Interior da Scott's House

## Contexto e relação com as Specs 001–016

- Esta **Spec 017** entrega a acolhedora **Scott's House** (`BattleFrontier_ScottsHouse`, `6×8` tiles) — a residência do fundador da Battle Frontier ao norte do mapa West, onde **Scott** celebra a chegada do jogador, comenta sobre a busca pelos **7 Símbolos Silver e 7 Símbolos Gold**, concede recompensas simbólicas (Battle Points de boas-vindas, **Silver Shield / Gold Shield** e **Lansat Berry / Starf Berry**) e compartilha os 17 diálogos originais extraídos de `BattleFrontier_ScottsHouse/scripts.inc`.

## Catálogo da sala (`pokeemerald-expansion`)

Porta externa na ilha (`frontier.json`): **`(44, 5)` → `MAP_BATTLE_FRONTIER_SCOTTS_HOUSE #0`** (saída devolve o jogador a `(44, 6)` olhando `down`).

| Mapa original (`mapId`) | Dimensão | Tilesets | Música | NPCs | Signs | Warps |
|---|---:|---|---|---:|---:|---:|
| `BattleFrontier_ScottsHouse` | `6×8` | `gTileset_Building` + `gTileset_BattleFrontier` | `MUS_B_TOWER_RS` | 1 (`LOCALID_SCOTTS_HOUSE_SCOTT` `(2,3)`) | 0 | 2 (`(2,7)`, `(3,7)`) |

## Decisões arquitetônicas

| # | Decisão | Motivo |
|---|---|---|
| 1 | **Progressão de diálogos de Scott com flags de sessão:** na primeira visita, Scott entrega os pontos de boas-vindas (`WelcomeToFrontier` + SFX + soma em `worldStore.battlePoints`); em visitas subsequentes oferece um menu fiel para conversar sobre Símbolos Silver/Gold, escudos comemorativos e curiosidades da Frontier (expondo todos os textos oficiais de `scripts.inc`). | Permite experimentar todos os 17 diálogos reais de Scott sem exigir zerar 70 batalhas. |
| 2 | **Decoração interna aconchegante 3D (`ScottsHouseProps3D.tsx`):** mesa de madeira, estante de troféus/livros, TV retrô e vasos de planta 3D com iluminação residencial cálida. | Diferencia a casa privada de Scott dos prédios institucionais. |

## Escopo

### Incluído na Spec 017
- [ ] Extração de `BattleFrontier_ScottsHouse` (`6×8`, reutilizando `scott.png` e `mus_b_tower_rs`).
- [ ] Registro em `INTERIOR_MAP_URLS` + porta externa `(44, 5)` ↔ `(44, 6)`.
- [ ] Scripts completos de Scott (`scottsHouseScripts.ts`) com progressão por flags e diálogos originais.
- [ ] Mobiliário residencial 3D `ScottsHouseProps3D.tsx`, testes TDD, integridade e E2E (`e2e/scotts-house.spec.ts`).
