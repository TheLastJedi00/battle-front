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

- **`src/logic/`**: pure, framework-agnostic grid movement with dynamic NPC occupation and counter behavior (`behaviors.ts` including `MB_COUNTER = 0x80`, `grid.ts`), pure NPC AI movement engine covering all 17 Battle Frontier `movement_type` patterns (`npcMovement.ts`), declarative overworld & cutscene script resolver (`npcScripts.ts` supporting `MB_COUNTER` look-through and `moveNpc`/`movePlayer`/`setNpcVisible`/`setPlayerVisible`/`cameraShake`/`warp`/`setTowerSession`/`showResults`), full 7-room Battle Tower interaction & `onEnter` cutscene scripts (`battleTowerScripts.ts` including the 4 Lobby counters, 4 results boards, `RulesBoard`, `Elevator`, `Corridor`, `BattleRoom`, `MultiPartnerRoom` with 8 authentic partner trainers, `MultiCorridor`, and `MultiBattleRoom`), Battle Dome 4-room scripts & 16-trainer bracket generator (`battleDomeScripts.ts` + `src/ui/TourneyTreeOverlay.tsx`), Battle Pyramid 3-room dark floor lantern & Brandon summit scripts (`battlePyramidFloor.ts`, `battlePyramidScripts.ts` + generic `coordEvents` triggers), coordinate helpers (`tileToWorld`, `footprintAnchor`), Tiled / Battle Frontier / reusable interior map & warp parsers (`tiledMap.ts`, `frontierMap.ts`, `interiorMap.ts`), walk animation frames, and GBA binary decoders (`src/logic/pokeemerald/`: JASC-PAL, 4bpp PNG, `metatiles.bin`, `metatile_attributes.bin`, `map.bin`, horizontal West+East stitching, and pure M4A MIDI/WAV `smpl`/voicegroup parser in `m4aParser.ts`).
- **`src/scene/`, `src/world/`, `src/player/`, `src/ui/`, `src/audio/`, `src/state/`**: React Three Fiber 3D layer with a fixed 3/4 `PerspectiveCamera` (with `cameraFx.ts` camera shake & instant warp snap), multi-map world & warp orchestration (`src/state/worldStore.ts` with map cache, fade transitions, music auto-switching, `towerSession`, and `onEnter` cutscene hooks + `src/ui/TransitionOverlay.tsx`), 3D terraced terrain (`Ground.tsx`, `terrainGeometry.ts`, `terrainTextures.ts`) with animated GBA water/flowers/flags (`useAnimatedAtlasTexture.ts`), instanced 3D grass tufts (`GrassTufts.tsx`), `OverheadLayer.tsx`, dedicated HD-2D indoor 3D scene (`src/world/interiors/InteriorScene.tsx` with indoor lighting and 3D perimeter walls + `BattleTowerProps3D.tsx` for counters, elevator cabins, portals, and arena pillars), live animated NPCs (`Npcs.tsx` driven by `src/state/npcStore.ts` in `useFrame` with script animations, cutscene stepping, dynamic partner/player sprite overrides, & dynamic collision), floating interaction prompt (`InteractionPrompt.tsx`), Emerald-style dialogue, choice & records UI (`src/ui/DialogueBox.tsx`, `src/ui/ResultsBoard.tsx` driven by `src/state/interactionStore.ts`), jukebox & mute widget (`src/ui/AudioControl.tsx` driven by `src/state/audioStore.ts`), authentic GBA M4A Web Audio music & SFX engine (`src/audio/`: `m4aSynth.ts`, `m4aSequencer.ts`, `audioEngine.ts`, `gbaSfx.ts` playing all 8 Battle Frontier themes, 12 overworld/interior SFX including `door`/`exit`/`sliding-door`/`elevator`/`ding-dong`, and original PCM Pokémon cries with crossfade & ducking), volumetric 3D Battle Frontier buildings (`src/world/buildings/`: `BuildingAnchor.tsx` with optional `public/models/buildings/<id>.glb` `useGLTF` override, hybrid pixel-art + Sobel normal-map materials in `buildingMaterials.ts`, zero-shear roof builders in `buildingGeometries.ts`, and dedicated components for all 24 buildings), instanced 3D environmental props & pass-under arches (`src/world/props/`: `WorldProps.tsx`, GPU vertex wind shader in `propMaterials.ts` for waving Frontier flags & foliage, `TreesAndPalms3D.tsx`, `BushesAndHedges3D.tsx`, `RocksAndBoulders3D.tsx`, `FlowerBeds3D.tsx`, `WavingFlags3D.tsx`, `EntranceArches3D.tsx` for the 3 north entrance arches + Battle Arena gate arch, and `UrbanFurniture3D.tsx`), texel-snapped moving shadow light (`Lights.tsx`), Depth of Field, exponential fog, and custom shader dust particles.
- **`src/player/playerVisual.ts`**: shared `THREE.Vector3` bridging player visual interpolation (including parabolic ledge jump arcs), camera tracking (`CameraRig`), shadow light tracking (`Lights`), and Depth of Field focus without React re-renders.
- **`src/world/assets.ts`**: sprite registry supporting external imported spritesheets (`/sprites/pokeemerald/*.png` with shared cached image loading) and deterministic `<canvas>` placeholders (`placeholders.ts`).
- **`scripts/import-battle-frontier.ts` & `scripts/pokeemerald/`**: imports `BattleFrontier_OutsideWest` + `BattleFrontier_OutsideEast` from `pokeemerald-expansion` into `public/maps/battle-frontier/frontier.json`, reusable interior maps (`extractInteriorMap.ts` + `buildSingleMapAtlas` in `buildAtlas.ts`, generating all 7 Battle Tower rooms into `public/maps/interiors/`), padded PNG atlases, animated tile frames, Brendan/May + NPC spritesheets (`extractSprites.ts`), NPC movement metadata + original scripts/dialogues/signs (`extractScripts.ts`), original M4A music/SFX/cries & `.wav` samples into `public/audio/pokeemerald/` (`extractAudio.ts`), 3D terrain heights/cliffs, hybrid building cutouts/palettes (`extractBuildingTextures.ts` using `src/logic/buildingManifest.ts`), and automated 3D prop/arch extraction (`extractProps.ts` using `src/logic/propCatalog.ts`).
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
