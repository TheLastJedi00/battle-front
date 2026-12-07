# Spec 021 — Interior do Lounge 7 (Move Tutors BP)

## Contexto e relação com as Specs 001–020

- A partir desta **Spec 021** entramos na reta final das **7 specs rápidas dos Lounges 1–9**, começando pelo mais complexo (`Lounge7`, 494 linhas de script): a casa dos **2 famosos Move Tutors de Battle Points** do Pokémon Emerald!

## Catálogo da sala (`pokeemerald-expansion`)

Porta externa na ilha (`frontier.json`): **`(5, 20)` → `MAP_BATTLE_FRONTIER_LOUNGE7 #0`** (saída devolve o jogador a `(5, 21)` olhando `down`).

| Mapa original (`mapId`) | Dimensão | Tilesets | Música | NPCs | Warps |
|---|---:|---|---|---:|---|
| `BattleFrontier_Lounge7` | `9×10` | `gTileset_Building` + `gTileset_BattleFrontier` | `MUS_B_TOWER_RS` | 4 | 1 (`(4,9)`) |

### NPCs originais (4)
1. `LeftMoveTutor` `(2,5)` `EXPERT_F`: lista completa de **10 golpes BP** (`Softboiled 16 BP`, `Seismic Toss 24 BP`, `Dream Eater 24 BP`, `Mega Punch 24 BP`, `Mega Kick 48 BP`, `Body Slam 48 BP`, `Rock Slide 48 BP`, `Counter 48 BP`, `Thunder Wave 48 BP`, `Swords Dance 48 BP`).
2. `RightMoveTutor` `(6,5)` `EXPERT_F`: lista completa de **10 golpes BP** (`Defense Curl 16 BP`, `Snore 24 BP`, `Mud-Slap 24 BP`, `Swift 24 BP`, `Icy Wind 24 BP`, `Endure 48 BP`, `Psych Up 48 BP`, `Ice Punch 48 BP`, `ThunderPunch 48 BP`, `Fire Punch 48 BP`).
3. `Sailor` `(0,7)` e `Gentleman` `(8,3)`: diálogos originais sobre a raridade dos golpes ensinados.

## Escopo

### Incluído na Spec 021
- [ ] Extração de `BattleFrontier_Lounge7` (`9×10`) + registro de warp `(5,20)` ↔ `(5,21)`.
- [ ] Scripts completos dos 2 Move Tutors (reutilizando `ShopCatalogOverlay.tsx` em modo `'BP'` com descrições reais dos 20 golpes + flags de primeiro encontro `LeftTutorIntro`/`RightTutorIntro`) e dos 2 visitantes em `src/logic/lounge7Scripts.ts`.
- [ ] Mobiliário 3D base de Lounge (`LoungeProps3D.tsx`, reutilizado nas Specs 021–027!), testes TDD, integridade e E2E (`e2e/lounge7.spec.ts`).
