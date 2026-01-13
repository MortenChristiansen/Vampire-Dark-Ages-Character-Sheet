# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

````js
export default defineConfig([
  # Vampire: The Dark Ages — Character Sheet

  Single-page web app for editing a **Vampire: The Dark Ages** character sheet and saving/loading it as **JSON**.

  ## Features
  - Editable character sheet UI (text fields + dot/square ratings)
  - Open/save via the browser **File System Access API** (when supported)
  - Auto-save to the opened file (debounced ~200ms)
  - `Save As` falls back to a JSON download when save picker is unavailable

  ## Getting started

  ```bash
  npm install
  npm run dev
````

Other commands:

- `npm run build` — typecheck + production build
- `npm run preview` — preview the production build
- `npm run lint` — lint

## Data format

The character sheet is stored as pretty-printed JSON (2-space indent, trailing newline).

Schema is defined in `src/model/sheet.ts`:

- `CharacterSheet` is the canonical type.
- `defaultSheet()` generates a complete sheet.
- `coerceSheet()` merges incoming JSON with defaults and currently expects `meta.version === 1`.

## Code layout

- `src/App.tsx`: main UI + state management + open/save logic
- `src/components/`: small reusable UI controls (`Field`, `DotRating`, `SquareRating`, `AbilityRow`)
- `src/lib/fileSystem.ts`: File System Access API helpers + download fallback
- `src/model/sheet.ts`: schema + defaults/coercion

## Notes for contributors (and AI agents)

See `AGENTS.md` for project conventions and guidance.
// Other configs...
