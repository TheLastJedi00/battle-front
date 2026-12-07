# Spec 027 — Interiores dos Lounges 4, 8 e 9 (Fechamento 100% da Battle Frontier)

## Contexto e relação com as Specs 001–026

- Conforme combinado no planejamento inicial, esta **Spec 027** agrupa os **3 últimos Lounges simples** (`Lounge4`, `Lounge8` e `Lounge9`), fechando **100% de todas as 24 construções e 25 portas externas** da Battle Frontier do Pokémon Emerald — todos os 47 mapas internos exploráveis em HD-2D com áudio original e fidelidade total!

## Catálogo das 3 salas (`pokeemerald-expansion`)

| # | Mapa original (`mapId`) | Porta externa | Dimensão | Música | NPCs | Warps | Detalhes |
|---|---|---|---:|---|---:|---|---|
| 1 | `BattleFrontier_Lounge4` | `(53, 44)` ↔ `(53, 45)` | `9×10` | `MUS_B_TOWER_RS` | 3 (`Woman`, `Cook`, `Man`) | `(4,9)` | 3 diálogos originais de visitantes descansando na Frontier. |
| 2 | `BattleFrontier_Lounge8` | `(70, 51)` ↔ `(70, 52)` | `9×10` | `MUS_B_TOWER_RS` | 3 (`NinjaBoy`, `Man`, `Woman`) | `(4,9)` | 3 diálogos originais sobre as lendas e desafios da Frontier. |
| 3 | `BattleFrontier_Lounge9` | `(77, 45)` ↔ `(77, 46)` | `9×10` | `MUS_B_TOWER_RS` | 1 (`GIRL_2` `(6,3)`, `script: 0x0`) | `(1,9)`, `(2,9)` | Casa de descanso silenciosa do Emerald (`scripts.inc` original vazio — a `GIRL_2` recebe uma saudação gentil coerente para não ficar muda ao interagir). |

## Escopo

### Incluído na Spec 027
- [ ] Extração de `BattleFrontier_Lounge4`, `BattleFrontier_Lounge8` e `BattleFrontier_Lounge9` + registro dos 3 warps finais em `INTERIOR_MAP_URLS`.
- [ ] Garantia em `src/logic/frontierIntegrity.test.ts` de que **100% dos 25 warps externos de `frontier.json`** apontam para um interior suportado (`worldStore.canWarpTo(warp.destMap) === true`)!
- [ ] Reuso de `LoungeProps3D.tsx`, script amigável para `Lounge9` e suíte E2E final (`e2e/lounges-4-8-9.spec.ts`) validando os 3 Lounges no Chrome.
