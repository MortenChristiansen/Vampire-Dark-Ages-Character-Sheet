# AGENTS.md

## Project summary

This repo is a **Vampire: The Dark Ages character sheet** web app.

- UI: single-page React app that renders a full character sheet and allows editing fields and ratings.
- Storage: reads/writes the character sheet as **JSON** using the browser **File System Access API** (required for **Open**). **Save As** falls back to a download when the save picker is unavailable.
- Output format: pretty-printed JSON (2-space indent, trailing newline).

## Tech stack

- React 19 + TypeScript
- Vite (dev server + build)
- Tailwind CSS (utility styling)
- ESLint (flat config)

## How to run

- Install deps: `npm install`
- Dev server: `npm run dev` (alias: `npm run start`)
- Production build: `npm run build`
- Preview build: `npm run preview`
- Lint: `npm run lint`

## Key behaviors

### File open/save

- **Open**: prompts for a `.json` file and loads it into state (requires the File System Access API; there is no non-FSA open fallback).
- **Save**:
  - When a file is opened via the File System Access API, edits are **auto-saved** to the same file (debounced ~200ms).
  - **Save As** always prompts for a new file when the save picker exists; if not, it triggers a download and surfaces a non-fatal warning.

### Bookmarks

When a sheet is opened or saved, the app stores a bookmark (file handle + name) in IndexedDB and writes the bookmark id to the URL query string (`?sheet=...`) so it can attempt to reopen the same file on reload.

### Status

The app tracks a small save state machine: `idle | dirty | saving | saved | error`.

## Reference JSON format

This repo includes a complete reference sheet JSON file that exercises the full schema:

- `reference-sheet.v1.json`

All changes to the sheet schema and persistence format must remain **backwards compatible** with this reference format (and with any legacy formats already supported by `coerceSheet()`).

If a requested change would break backwards compatibility (i.e. the current app would no longer be able to load `reference-sheet.v1.json` without losing meaning), **stop and ask the user for direction** before making the breaking change.

The character sheet schema is defined in `src/model/sheet.ts`:

- `CharacterSheet` is the canonical type.
- `defaultSheet()` produces a complete sheet with defaults.
- `coerceSheet()` merges incoming JSON with defaults and normalizes legacy shapes (currently: `otherTraits`, `health`, `willpower`). The canonical schema is `meta.version === 1`; other versions currently have no migration logic.

If you add fields:

1. Update `CharacterSheet` and `defaultSheet()`.
2. Ensure `coerceSheet()` still produces a fully-populated sheet.
3. Wire the UI in `src/App.tsx` (or create a component) to edit/render the new field.

## Code layout

- `src/App.tsx`: main UI + state management + open/save logic.
- `src/main.tsx`: React entry.
- `src/components/`
  - `Field.tsx`: labeled text input
  - `DotRating.tsx`: 0–5 dot rating control
  - `SquareRating.tsx`: N-square rating control
  - `AbilityRow.tsx`: label + specialty + dot rating
- `src/lib/fileSystem.ts`: File System Access API helpers and fallback download behavior.
- `src/lib/bookmarks.ts`: bookmark persistence (IndexedDB).

## Project conventions (for humans and AI agents)

- Prefer **small, focused changes** that follow existing patterns.
- Keep the JSON format stable; treat `meta.version` as the place for schema evolution.
- Use existing components (`Field`, `DotRating`, `SquareRating`, `AbilityRow`) rather than duplicating UI.
- Tailwind is used heavily; match the existing utility-first styling.

## Known constraints / assumptions

- File System Access API is not supported in all browsers. The app already checks support and uses a download fallback for "Save As" when needed.
- There is no backend; persistence is local via file open/save.
