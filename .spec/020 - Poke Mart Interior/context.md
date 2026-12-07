# Spec 020 — Interior do Poké Mart

## Contexto e relação com as Specs 001–019

- Esta **Spec 020** entrega o **Poké Mart da Battle Frontier** (`BattleFrontier_Mart`, `11×8` tiles) com a música oficial **`MUS_POKE_MART`**, o balcão de vendas (`MB_COUNTER`) oferecendo a **lista exata de 13 itens de `BattleFrontier_Mart_Pokemart`** via `ShopCatalogOverlay.tsx` (criado na Spec 014), e os 3 clientes com seus diálogos originais (`OldWoman` olhando para baixo ao falar sobre Protein, `OldMan` acompanhando o neto e `Boy` lembrando que itens não são permitidos nas instalações).

## Catálogo da sala (`pokeemerald-expansion`)

Porta externa na ilha (`frontier.json`): **`(51, 51)` → `MAP_BATTLE_FRONTIER_MART #0`** (saída devolve o jogador a `(51, 52)` olhando `down`).

| Mapa original (`mapId`) | Dimensão | Tilesets | Música | NPCs | Warps |
|---|---:|---|---|---:|---|
| `BattleFrontier_Mart` | `11×8` | `gTileset_Building` + `gTileset_Shop` | `MUS_POKE_MART` | 4 (`Clerk`, `OldWoman`, `OldMan`, `Boy`) | 2 (`(3,7)`, `(4,7)`) |

### Estoque exato (`BattleFrontier_Mart_Pokemart` — 13 itens)
`Ultra Ball (₽1200)`, `Hyper Potion (₽1200)`, `Max Potion (₽2500)`, `Full Restore (₽3000)`, `Full Heal (₽600)`, `Revive (₽1500)`, `Max Repel (₽700)`, `Protein (₽9800)`, `Calcium (₽9800)`, `Iron (₽9800)`, `Zinc (₽9800)`, `Carbos (₽9800)`, `HP Up (₽9800)`.

## Escopo

### Incluído na Spec 020
- [ ] Extração de `BattleFrontier_Mart` (`11×8`) + sprite `mart_employee` + música `mus_poke_mart`.
- [ ] Registro em `INTERIOR_MAP_URLS` + porta externa `(51, 51)` ↔ `(51, 52)`.
- [ ] Scripts em `src/logic/pokeMartScripts.ts` reutilizando `ShopCatalogOverlay.tsx` em modo `₽` + os 3 clientes.
- [ ] Mobiliário 3D de loja (`PokeMartProps3D.tsx`: prateleiras coloridas 3D e balcão azul `MB_COUNTER`), testes TDD, integridade e E2E (`e2e/poke-mart.spec.ts`).
