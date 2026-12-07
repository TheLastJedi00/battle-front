# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state

The application is a Vite + React + TypeScript project using Three.js (`@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`), `zustand`, `vitest`, and `@playwright/test`.

- **Dev server:** `npm run dev` (http://localhost:4200)
- **Build:** `npm run build`
- **Deploy build (Vercel):** `npm run build:vercel` (`vercel.json`) runs `map:import` before `build`, because the generated map/sprite assets are gitignored. The `pokeemerald-expansion` clone is pinned to `POKEEMERALD_DEFAULT_REF` in `scripts/pokeemerald/ensureRepo.ts` (override with `POKEEMERALD_REF`)
- **Unit tests:** `npm test` (watch: `npm run test:watch`)
- **Single unit test:** `npx vitest run src/logic/grid.test.ts` or `npx vitest run -t "<nome>"`
- **E2E tests:** `npm run e2e`
- **Lint / Format:** `npm run lint` / `npm run format`
- **Generate hub map (legacy Spec 001):** `npm run map:generate`
- **Import Battle Frontier map (`pokeemerald-expansion`):** `npm run map:import` (shallow-clones `vendor/pokeemerald-expansion/` if absent or reads `POKEEMERALD_DIR`, generating gitignored assets in `public/maps/battle-frontier/` and `public/sprites/pokeemerald/`)

Workflow docs:
- `RULES.md` — the workflow rules (in Portuguese). It is authoritative; read it before acting on any command.
- `.spec/<NNN - name>/context.md` and `tasks.md` — spec requirements and phases → tasks with change log.

## Architecture

- **`src/logic/`**: pure, framework-agnostic grid movement with dynamic NPC occupation and counter behavior (`behaviors.ts` including `MB_COUNTER = 0x80`, `grid.ts`), pure NPC AI movement engine covering all 17 Battle Frontier `movement_type` patterns (`npcMovement.ts`), declarative overworld & cutscene script resolver (`npcScripts.ts` supporting `MB_COUNTER` look-through, `coordEvents`, `ShopCatalogOverlay`, `adjustBattlePoints`, `moveNpc`/`movePlayer`/`setNpcVisible`/`setPlayerVisible`/`cameraShake`/`warp`/`showResults`/`showTourneyTree`/`showRentalTerminal`), **100% Battle Frontier interior scripts (Specs 007–027, all 47 interior rooms & 25/25 exterior warps)**: Battle Tower 7 rooms (`battleTowerScripts.ts`), Battle Dome 4 rooms (`battleDomeScripts.ts` + `TourneyTreeOverlay.tsx`), Battle Pyramid 3 rooms (`battlePyramidFloor.ts`, `battlePyramidScripts.ts`), Battle Pike 6 rooms (`battlePikeRooms.ts`, `battlePikeScripts.ts`), Battle Factory 3 rooms (`battleFactorySets.ts`, `battleFactoryScripts.ts` + `RentalTerminalOverlay.tsx`), Battle Palace 3 rooms (`battlePalaceScripts.ts`), Battle Arena 3 rooms (`battleArenaScripts.ts`), Exchange Service Corner (`exchangeCornerScripts.ts` + `ShopCatalogOverlay.tsx`), Reception Gate (`receptionGateScripts.ts`), Ranking Hall 10 boards (`rankingHallScripts.ts`), Scott's House (`scottsHouseScripts.ts`), Artisan Cave 1F+B1F item balls & 4 hidden items (`artisanCaveScripts.ts`), Pokémon Center 1F+2F (`pokemonCenterScripts.ts`), Poké Mart 13 items (`pokeMartScripts.ts`), and all 9 Lounges (`lounge7Scripts.ts` 20 BP Move Tutors, `lounge3Scripts.ts` BP Gambler, `lounge2Scripts.ts` Frontier Maniac tips, `lounge1Scripts.ts` Emerald IV Judge formula, `lounge5Scripts.ts` 25-nature Battle Palace Nature Girl, `lounge6Scripts.ts` Skitty↔Meowth trade, plus Lounges 4/8/9). Also includes the render-only interior structure classifier (`interiorStructure.ts`: every interior cell is `floor`/`wall`/`counter`/`furniture`/`void`, with per-map overrides in `scripts/pokeemerald/interiorStructureManifest.ts`, Spec 028), coordinate helpers (`tileToWorld`, `footprintAnchor`), map/warp parsers (`tiledMap.ts`, `frontierMap.ts`, `interiorMap.ts`), and GBA binary decoders (`src/logic/pokeemerald/`).
- **`src/scene/`, `src/world/`, `src/player/`, `src/ui/`, `src/audio/`, `src/state/`**: React Three Fiber 3D layer with a fixed 3/4 `PerspectiveCamera` (`cameraFx.ts`), multi-map world & warp orchestration (`src/state/worldStore.ts` with map cache, fade transitions, music auto-switching, `battlePoints`, `pokedollars`, facility sessions, and `onEnter` cutscene hooks + `TransitionOverlay.tsx`), 3D terraced terrain (`Ground.tsx`, `terrainGeometry.ts`, `terrainTextures.ts`) with animated GBA tiles (`useAnimatedAtlasTexture.ts`), `GrassTufts.tsx`, `OverheadLayer.tsx`, dedicated HD-2D indoor 3D scene (`src/world/interiors/InteriorScene.tsx` with 3D perimeter walls, the Spec 028 structure renderers driven by `map.structure` — `InteriorWalls3D` (GBA back/interior wall art standing up as vertical facades, wall-standing NPCs projected onto them), `InteriorCounters3D` (unified counters with per-facility palettes) and `InteriorFurniture3D` (all blocked furniture extruded with original atlas art), built from pure geometry in `interiorStructureGeometry.ts` and the shared `InteriorBlocks3D` — plus lighting/decor-only prop suites: `BattleTowerProps3D`, `BattleDomeProps3D`, `BattlePyramidProps3D`, `BattlePikeProps3D`, `BattleFactoryProps3D`, `BattlePalaceProps3D`, `ScottsHouseProps3D`, `ArtisanCaveProps3D`, `PokemonCenterProps3D`, and reusable `LoungeProps3D`), live animated NPCs (`Npcs.tsx` driven by `npcStore.ts`), `InteractionPrompt.tsx`, Emerald-style dialogue/choice/records/shop/bracket/rental UI (`DialogueBox.tsx`, `ResultsBoard.tsx`, `TourneyTreeOverlay.tsx`, `RentalTerminalOverlay.tsx`, `ShopCatalogOverlay.tsx`), jukebox (`AudioControl.tsx`), authentic GBA M4A Web Audio engine (`src/audio/` playing **15 original BGMs**, **14 SFX** including `heal`/`applause`/`door`/`exit`/`sliding-door`/`elevator`/`ding-dong`, and **4 PCM Pokémon cries**: `zigzagoon`, `sudowoodo`, `skitty`, `meowth`), volumetric 3D buildings (`src/world/buildings/`), instanced 3D props & arches (`src/world/props/`), texel-snapped `Lights.tsx`, Depth of Field, fog, and dust particles.
- **`src/player/playerVisual.ts`**: shared `THREE.Vector3` bridging player visual interpolation (including parabolic ledge jump arcs), camera tracking (`CameraRig`), shadow light tracking (`Lights`), and Depth of Field focus without React re-renders.
- **`src/world/assets.ts`**: sprite registry supporting external imported spritesheets (`/sprites/pokeemerald/*.png` with shared cached image loading) and deterministic `<canvas>` placeholders (`placeholders.ts`).
- **`scripts/import-battle-frontier.ts` & `scripts/pokeemerald/`**: imports `BattleFrontier_OutsideWest` + `BattleFrontier_OutsideEast` from `pokeemerald-expansion` into `public/maps/battle-frontier/frontier.json`, all **47 Battle Frontier interior rooms** (`extractInteriorMap.ts` + `buildSingleMapAtlas` into `public/maps/interiors/`, covering 100% of all 25 exterior warps, each JSON carrying a classified `structure` for 3D walls/counters/furniture), padded PNG atlases, animated tile frames, Brendan/May + NPC/Frontier Brain/Pokémon spritesheets (`extractSprites.ts`), NPC movement metadata + original scripts/dialogues/signs/`hidden_item` (`extractScripts.ts`), original M4A music/SFX/cries & `.wav` samples into `public/audio/pokeemerald/` (`extractAudio.ts`), 3D terrain heights/cliffs, hybrid building cutouts/palettes (`extractBuildingTextures.ts`), and automated 3D prop/arch extraction (`extractProps.ts`).
- **`src/battle/`**: Ports & Adapters battle foundation (`BattleEngine`, `CreatureDex`), contract test suite (`describeEngineContract`), deterministic `fake` engine, and real `pkmn` adapter (`@pkmn/sim` + `@pkmn/protocol`, `gen9customgame`) running inside a Web Worker via `comlink` and selected by `VITE_BATTLE_ENGINE` (see `src/battle/README.md`).

## Workflow commands (summary of `RULES.md`)

The user drives work with one-word commands. With no command given, default to **Revisar**.

- **Revisar** (review): learn the conventions from earlier specs, review the current spec, find inconsistencies between `context.md` and `tasks.md`, fix the obvious ones, ask about complex ones, and write the fixes into both files.
- **Executar** (execute):
  - One branch `feat/<name>` per phase and one commit per task in that phase.
  - Backend work is TDD: write the test suite before the implementation.
  - When all phases are done, merge the feature branches into `release/<spec-name>`.
  - Serve the app locally: frontend on port **4200**, backend on port **3000**.
  - Open Chrome and test every feature that was added, changed or removed.
- **Discrepancies in `context.md` / `tasks.md`**: choose the option that is easiest to maintain and scale, and list those decisions at the top of the PR.
- **fix.md** (bug fixes):
  - If the spec is already merged into `main`, open a `fix/<bug-name>` branch and a PR against `main`.
  - If the spec's PR against `main` is still open, add a fix commit to the branch that owns that PR.
  - Correct any inconsistencies in `fix.md` and call out the changes in the PR.
- **Formatar** (format): rewrite the spec's `context.md` as proper Markdown without changing its meaning. Ask questions if needed to make it specific and objective.
- **Spec**: create a new spec folder under `.spec/`, work out what the prompt's requirements affect, and write its `context.md` in Markdown. Ask questions when something is unclear.
- **Task**: create the spec's `tasks.md` with phases → tasks, each with a checkbox that is ticked right after the task is done. Every task states which files to create or change, and what to add to each and how. Any later change must be recorded in the tasks, in the phases and in the PR.
