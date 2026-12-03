# Spec 019 — Interior do Pokémon Center (1F + 2F)

## Contexto e relação com as Specs 001–018

- Esta **Spec 019** entrega o clássico **Pokémon Center da Battle Frontier** completo — **1F (`14×9`) + 2F Cable Club (`14×10`)** — com a **Enfermeira Joy** atrás do balcão (`MB_COUNTER`), a icônica sequência de cura com a fanfarra original **`MUS_HEAL`** + animação luminosa das Poké Balls na máquina de cura, **Skitty** (com cry PCM real!), 3 visitantes no 1F, a escada rolante `(1,6)` ligando `1F ↔ 2F`, e as 3 atendentes do Cable Club + `MysteryGiftMan` no 2F, ao som oficial de **`MUS_POKE_CENTER`**.

## Catálogo das 2 salas do Pokémon Center (`pokeemerald-expansion`)

Porta externa na ilha (`frontier.json`): **`(59, 51)` → `MAP_BATTLE_FRONTIER_POKEMON_CENTER_1F #0`** (saída devolve o jogador a `(59, 52)` olhando `down`).

| # | Mapa original (`mapId`) | Dimensão | Tilesets | Música | NPCs | Warps |
|---|---|---:|---|---|---:|---|
| 1 | `BattleFrontier_PokemonCenter_1F` | `14×9` | `gTileset_Building` + `gTileset_PokemonCenter` | `MUS_POKE_CENTER` | 5 (`Nurse`, `SchoolKid`, `Man`, `Picnicker`, `Skitty`) | `(6,8)/(7,8)` → `OutsideEast #12`; `(1,6)` → `PokemonCenter_2F #0` |
| 2 | `BattleFrontier_PokemonCenter_2F` | `14×10` | `gTileset_Building` + `gTileset_PokemonCenter` | `MUS_POKE_CENTER` | 4 (`UnionRoomAttendant`, `WirelessClubAttendant`, `DirectCornerAttendant`, `MysteryGiftMan`) | `(1,6)` → `PokemonCenter_1F #2` |

## Decisões arquitetônicas

| # | Decisão | Motivo |
|---|---|---|
| 1 | **Novos áudios oficiais `MUS_POKE_CENTER`, `MUS_HEAL` e `skitty-cry`:** adicionar `mus_poke_center` (música em loop), `'heal'` (`mus_heal.mid` tocado como jingle com ducking da música via `audioEngine`!) e `'skitty-cry'` em `extractAudio.ts`. | O jingle de cura na Enfermeira Joy é um dos momentos mais icônicos da franquia. |
| 2 | **Animação 3D da máquina de cura (`PokemonCenterProps3D.tsx`):** balcão curvo branco/vermelho (`MB_COUNTER`), máquina de cura atrás da Enfermeira Joy com 6 cápsulas emissivas que acendem ritmicamente durante o passo de cura (`animate` / flag reativa), PC funcional de consulta ao lado direito, escada rolante 3D para o 2F e cabines de vidro no Cable Club 2F. | Valoriza visualmente o interior clássico em HD-2D. |
| 3 | **Tratamento seguro das portas de Link (`MAP_UNION_ROOM` / `MAP_TRADE_CENTER`) no 2F:** as 3 atendentes do Cable Club explicam fielmente os serviços do Wireless Club / Union Room / Direct Corner com os textos oficiais, sem quebrar caso o jogador tente avançar sem multiplayer. | Mantém 100% de fidelidade sem erros de mapa ausente. |

## Escopo

### Incluído na Spec 019
- [ ] Extração de `PokemonCenter_1F` (`14×9`) e `PokemonCenter_2F` (`14×10`) + sprites (`nurse`, `school_kid_m`, `skitty`, `mystery_gift_man`) + `mus_poke_center`, jingle `heal` e `skitty-cry`.
- [ ] Warps externos `(59,51)` ↔ `(59,52)` e escada interna `1F(1,6) ↔ 2F(1,6)`.
- [ ] Scripts completos do 1F (Enfermeira Joy com escolha `YES`/`NO` + sequência de cura + `MUS_HEAL`, Skitty com cry, 3 visitantes) e 2F (3 atendentes Cable Club + `MysteryGiftMan`) em `src/logic/pokemonCenterScripts.ts`.
- [ ] Mobiliário 3D `PokemonCenterProps3D.tsx`, testes TDD, integridade e E2E (`e2e/pokemon-center.spec.ts`).
