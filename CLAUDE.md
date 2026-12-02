# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state

The application is a Vite + React + TypeScript project using Three.js (`@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`), `zustand`, `vitest`, and `@playwright/test`.

- **Dev server:** `npm run dev` (http://localhost:4200)
- **Build:** `npm run build`
- **Unit tests:** `npm test` (watch: `npm run test:watch`)
- **Single unit test:** `npx vitest run src/logic/grid.test.ts` or `npx vitest run -t "<nome>"`
- **E2E tests:** `npm run e2e`
- **Lint / Format:** `npm run lint` / `npm run format`
- **Generate hub map:** `npm run map:generate`

Workflow docs:
- `RULES.md` — the workflow rules (in Portuguese). It is authoritative; read it before acting on any command.
- `.spec/<NNN - name>/context.md` and `tasks.md` — spec requirements and phases → tasks with change log.

## Architecture

- **`src/logic/`**: pure, framework-agnostic grid movement, collision, coordinate helpers (`tileToWorld`, `footprintAnchor`), Tiled JSON parser, and walk animation frames (tested with Vitest).
- **`src/scene/`, `src/world/`, `src/player/`**: React Three Fiber 3D layer with a fixed 3/4 `PerspectiveCamera`, vertical camera-facing sprite planes (`SpriteObject`) with alpha-tested shadow depth materials, instanced ground, emissive windows, Bloom, Depth of Field, exponential fog, and custom shader dust particles.
- **`src/player/playerVisual.ts`**: shared `THREE.Vector3` bridging player visual interpolation, camera tracking (`CameraRig`), and Depth of Field focus without React re-renders.
- **`src/world/assets.ts`**: sprite registry that falls back to deterministic `<canvas>` placeholders (`placeholders.ts`) whenever final PNGs are absent in `public/sprites/`.
- **`scripts/generate-hub-map.mjs`**: generates the deterministic 40×30 Tiled JSON hub map at `public/maps/hub.json` via `npm run map:generate`.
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
