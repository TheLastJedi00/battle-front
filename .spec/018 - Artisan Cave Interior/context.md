# Spec 018 — Interior da Artisan Cave (1F + B1F)

## Contexto e relação com as Specs 001–017

- Esta **Spec 018** entrega a **Artisan Cave** completa (`ArtisanCave_1F` + `ArtisanCave_B1F`) — a caverna subterrânea natural habitada apenas por Smeargle que conecta fisicamente o lado **Oeste** da ilha (próximo à cachoeira de Sudowoodo, `(39, 55)`) ao lado **Leste** (próximo ao Ranking Hall e Battle Tower, `(84, 7)`), funcionando como atalho real atravessável de ponta a ponta!
- Mantendo a regra de foco 100% em exploração (sem combates aleatórios), reproduzimos os dois mapas de caverna completos, a escada bidirecional `1F ↔ B1F`, as **2 Poké Balls visíveis** (`HP Up` e `Carbos` / `Common_EventScript_FindItem`), os **4 itens ocultos** (`bg_events` `hidden_item` em `B1F`), a trilha **`MUS_PETALBURG_WOODS`** e a ambientação 3D rochosa com estalagmites e iluminação de gruta.

## Catálogo das 2 salas da Artisan Cave (`pokeemerald-expansion`)

Entradas externas na ilha (`frontier.json`):
- **Oeste (`B1F`):** `(39, 55)` → `MAP_ARTISAN_CAVE_B1F #0` (saída devolve a `(39, 56)` olhando `down`).
- **Leste (`1F`):** `(84, 7)` → `MAP_ARTISAN_CAVE_1F #0` (saída devolve a `(84, 8)` olhando `down`).

| # | Mapa original (`mapId`) | Dimensão | Tilesets | Música | NPCs | Signs | Warps |
|---|---|---:|---|---|---:|---:|---|
| 1 | `ArtisanCave_1F` | `21×22` | `gTileset_General` + `gTileset_Cave` | `MUS_PETALBURG_WOODS` | 1 (`ITEM_BALL` `(14,5)`) | 0 | `(10,17)` → `OutsideEast #13`; `(6,5)` → `ArtisanCave_B1F #1` |
| 2 | `ArtisanCave_B1F` | `46×54` | `gTileset_General` + `gTileset_Cave` | `MUS_PETALBURG_WOODS` | 1 (`ITEM_BALL` `(32,38)`) | 4 (`hidden_item`: `(32,29)`, `(27,8)`, `(7,5)`, `(19,43)`) | `(8,48)` → `OutsideWest #10`; `(38,5)` → `ArtisanCave_1F #1` |

## Decisões arquitetônicas

| # | Decisão | Motivo |
|---|---|---|
| 1 | **Nova música original `MUS_PETALBURG_WOODS` + suporte a `Common_EventScript_FindItem` e `hidden_item`:** adicionar `mus_petalburg_woods` em `extractAudio.ts`, extrair `bg_events` do tipo `hidden_item` em `extractInteriorMap.ts`, e implementar coleta de Poké Ball (`hideNpc` + `setFlag` + mensagem de item obtido) e itens ocultos no motor de scripts. | Reutilizável para itens ocultos e Poké Balls em qualquer mapa futuro. |
| 2 | **Atalho real West ↔ East via `ArtisanCave_B1F ↔ ArtisanCave_1F`:** mapear ambos os warps internos de escada (`(6,5)` ↔ `(38,5)`) e ambas as bocas de caverna externas (`(39,55)` e `(84,7)`). | Permite cruzar a ilha por baixo da terra exatamente como no Pokémon Emerald. |
| 3 | **Ambientação 3D de Caverna (`ArtisanCaveProps3D.tsx`):** paredes perimetrais rochosas irregulares, luz azulada/âmbar de gruta com leve fog atmosférico interno, estalagmites e cristais sutis nas bordas bloqueadas e feixe de luz natural nas 2 entradas e escadas. | Dá sensação autêntica de profundidade subterrânea em HD-2D mesmo no mapa grande `46×54`. |

## Escopo

### Incluído na Spec 018
- [ ] Extração de `ArtisanCave_1F` (`21×22`) e `ArtisanCave_B1F` (`46×54`) + `hidden_item` + `mus_petalburg_woods`.
- [ ] Warps externos `(39,55)`/`(84,7)` e escada interna `(6,5)` ↔ `(38,5)`.
- [ ] Scripts de coleta de itens visíveis e ocultos (`artisanCaveScripts.ts`) com persistência por `flag` na sessão.
- [ ] Ambientação 3D de caverna (`ArtisanCaveProps3D.tsx`), testes TDD, integridade e E2E (`e2e/artisan-cave.spec.ts`).

### Fora da Spec 018
- Encontros aleatórios com Smeargle selvagem.
