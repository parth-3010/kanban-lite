# KanbanLite

A tiny, local-first kanban board that runs entirely in your browser. Drag cards between columns, move them with keyboard-accessible buttons, and keep your board in `localStorage` (with JSON export/import for backups).

**Live demo:** https://parth-3010.github.io/kanban-lite/

## Features

- **Columns & cards** — add, rename, and delete columns; add, edit, and delete cards
- **Drag and drop** — reorder inside a column or move across columns; drop position is computed from the cursor
- **Keyboard-friendly controls** — every card has arrow buttons (previous column, move up, move down, next column) and focus is restored after each move
- **Dialogs instead of prompts** — rename column/card, delete column/card, reset, and import confirmation are proper accessible dialogs
- **Announcements** — screen-reader live region reports moves and edits
- **Offline & private** — state lives in `localStorage`, no network calls
- **Backups** — export the board as JSON, import a backup, reset to defaults
- **Dark mode** — follows the OS color scheme (neutral shadcn theme tokens)
- **Tested state layer** — pure functions in `store.js` covered by Node's built-in test runner

## Tech stack

- **React 19** + **Vite 6** (project pages deploy from `/kanban-lite/`)
- **Tailwind CSS v4** with the neutral zinc theme (light + dark)
- **shadcn/ui** components (button, card, badge, alert-dialog, sonner, …)
- **store.js** — pure board state + date logic, unchanged behavior (now ESM)

## Usage

Open the [live demo](https://parth-3010.github.io/kanban-lite/), or run locally:

```bash
git clone https://github.com/parth-3010/kanban-lite.git
cd kanban-lite
npm install
npm run dev     # Vite dev server (http://localhost:4173/kanban-lite/)
```

1. Type in **Add a card...** at the bottom of a column and press Enter.
2. Drag cards between columns, or use the ◀ ▲ ▼ ▶ buttons on each card.
3. Use **Add column**, **Rename**, **Edit**, **Delete** for structural changes.
4. **Export JSON** for a backup; **Import JSON** to restore it.

## Tests

```bash
npm test        # node --test
```

Covers state immutability, column/card validation, within-column reordering, cross-column moves with index clamping, neighbor swaps, delete cascades, export/import round-trips, and import sanitization (unknown columns, duplicates, unsafe ids).

## Project layout

```text
index.html      Vite entry
vite.config.mjs build config (base: /kanban-lite/, @store alias)
store.js        pure board state logic (ESM, used by Node and the app)
store.test.js  unit tests (node:test)
src/            React app (App, hooks, components, shadcn/ui primitives)
.github/workflows  ci.yml (test + build), deploy.yml (GitHub Pages)
```

## Deployment

Pushes to `main` build the app and deploy it to GitHub Pages via GitHub Actions.

## Data format

```json
{
  "version": 1,
  "columns": [{ "id": "backlog", "title": "Backlog" }],
  "cards": { "c1": { "id": "c1", "title": "Ship the board", "columnId": "backlog" } },
  "order": { "backlog": ["c1"] }
}
```

`order` stores card ids per column so display order is explicit. Import sanitizes malformed entries and trusts only known columns and their cards.

## License

MIT © 2027 Parth
