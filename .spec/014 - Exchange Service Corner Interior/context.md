# Spec 014 — Interior do Exchange Service Corner

## Contexto e relação com as Specs 001–013

- Finalizadas as 7 grandes instalações de combate (Specs 007–013), iniciamos agora os **prédios cívicos e de serviço** da Battle Frontier, ainda ordenados do mais complexo ao mais simples.
- Esta **Spec 014** é dedicada ao **Exchange Service Corner** — a loja oficial de troca de **Battle Points (BP)** por decorações raras (Dolls/Posters), Vitaminas e Hold Items competitivos (`Leftovers`, `Choice Band`, `BrightPowder`, `Scope Lens`, etc.) com **4 atendentes atrás de balcões (`MB_COUNTER`)** e 5 clientes/visitantes.
- Esta spec também inaugura a trilha **`MUS_B_TOWER_RS`** (`mus_b_tower_rs`), que será reutilizada em Reception Gate, Scott's House e todos os Lounges 1–9 (Specs 015, 017, 021–027)!

## Catálogo da sala (`pokeemerald-expansion`)

Porta externa na ilha (`frontier.json`): **`(66, 28)` → `MAP_BATTLE_FRONTIER_EXCHANGE_SERVICE_CORNER #0`** (saída devolve o jogador a `(66, 29)` olhando `down`).

| Mapa original (`mapId`) | Dimensão | Tilesets | Música | NPCs | Signs | Warps |
|---|---:|---|---|---:|---:|---:|
| `BattleFrontier_ExchangeServiceCorner` | `15×11` | `gTileset_Building` + `gTileset_BattleFrontier` | `MUS_B_TOWER_RS` | 9 | 0 | 3 (`(6,10)`, `(7,10)`, `(8,10)`) |

### NPCs originais (9)
- **4 Atendentes de Prêmios BP (`OBJ_EVENT_GFX_TEALA`):**
  1. `DecorClerk1` `(4,4)`: Dolls & Posters de Secret Base (`Kiss Poster 16 BP`, `Kiss Cushion 32 BP`, `Smoochum Doll 32 BP`, `Togepi Doll 48 BP`, `Meowth Doll 48 BP`, `Clefairy Doll 48 BP`, `Ditto Doll 48 BP`, `Cyndaquil Doll 80 BP`, `Chikorita Doll 80 BP`, `Totodile Doll 80 BP`).
  2. `DecorClerk2` `(5,5)`: Large Dolls raras (`Lapras Doll 128 BP`, `Snorlax Doll 128 BP`, `Venusaur Doll 256 BP`, `Charizard Doll 256 BP`, `Blastoise Doll 256 BP`).
  3. `VitaminClerk` `(9,5)`: Vitaminas EV (`Protein`, `Calcium`, `Iron`, `Zinc`, `Carbos`, `HP Up` — `1 BP` cada).
  4. `HoldItemClerk` `(10,4)`: Hold Items competitivos (`Leftovers 48 BP`, `White Herb 48 BP`, `Quick Claw 48 BP`, `Mental Herb 48 BP`, `BrightPowder 64 BP`, `Choice Band 64 BP`, `King's Rock 64 BP`, `Focus Band 64 BP`, `Scope Lens 64 BP`).
- **5 Visitantes:** `RichBoy` `(0,5)`, `PokefanF` `(0,4)`, `Sailor` `(14,6)`, `Man` `(1,9)`, `Girl` `(12,10)`.

## Decisões arquitetônicas

| # | Decisão | Motivo |
|---|---|---|
| 1 | **Nova música original `MUS_B_TOWER_RS`:** adicionar `mus_b_tower_rs` em `extractAudio.ts` e `audio/types.ts`. | Trilha oficial compartilhada por Exchange Service Corner, Reception Gate, Scott's House e Lounges 1–9. |
| 2 | **Catálogo reutilizável de Loja/Troca BP (`src/ui/ShopCatalogOverlay.tsx`):** modal estilo Pokémon Emerald mostrando saldo de BP (ex.: saldo de demonstração configurável na sessão), lista rolável de prêmios com preço em BP, descrição oficial extraída de `scripts.inc` e confirmação de resgate com SFX `select` / feedback. Reutilizado na Spec 020 (`Poké Mart`) e Spec 021 (`Lounge 7 Move Tutors`)! | Cria um componente UI limpo e reaproveitável em 3 specs diferentes. |
| 3 | **Mobiliário 3D de vitrine (`ExchangeProps3D.tsx`):** balcões curvos/duplos (`MB_COUNTER`), vitrines de vidro iluminadas exibindo pelúcias/troféus estilizados e letreiro luminoso BP. | Dá identidade visual de boutique de prêmios em HD-2D. |

## Escopo

### Incluído na Spec 014
- [ ] Extração de `BattleFrontier_ExchangeServiceCorner` + `mus_b_tower_rs` no `npm run map:import`.
- [ ] Registro em `INTERIOR_MAP_URLS` + porta externa `(66, 28)` ↔ `(66, 29)`.
- [ ] Catálogo completo dos 4 balcões BP (`exchangeCornerScripts.ts`) + UI reutilizável `ShopCatalogOverlay.tsx` + estado `battlePoints` em `worldStore.ts`.
- [ ] Mobiliário 3D `ExchangeProps3D.tsx` + testes TDD, integridade e E2E (`e2e/exchange-corner.spec.ts`).

### Fora da Spec 014
- Decoração persistente de Secret Base fora da Frontier.
