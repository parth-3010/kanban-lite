# KanbanLite

A tiny, dependency-free kanban board that runs entirely in your browser. Drag cards between columns, move them with keyboard-accessible buttons, and keep your board in `localStorage` — with JSON export/import for backups.

**Live demo:** https://parth-3010.github.io/kanban-lite/

## Features

- **Columns & cards** — add, rename, and delete columns; add, edit, and delete cards
- **Drag and drop** — reorder inside a column or move across columns; drop position is computed from the cursor
- **Keyboard-friendly controls** — every card has arrow buttons (previous column, move up, move down, next column) and focus is restored after each move
- **Announcements** — screen-reader live region reports moves and edits
- **Offline & private** — state lives in `localStorage`, no network calls
- **Backups** — export the board as JSON, import a backup, reset to defaults
- **Dark mode** — follows the OS color scheme
- **Tested state layer** — pure functions in `store.js` covered by Node's built-in test runner

## Usage

Open the [live demo](https://parth-3010.github.io/kanban-lite/), or run locally:

```bash
git clone https://github.com/parth-3010/kanban-lite.git
cd kanban-lite
python -m http.server 8000   # or open index.html directly
```

1. Type in **Add a card...** at the bottom of a column and press Enter.
2. Drag cards between columns, or use `◀ ▲ ▼ ▶` on each card.
3. Use **Add column**, **Rename**, **Edit**, **Delete** for structural changes.
4. **Export JSON** for a backup; **Import JSON** to restore it.

## Tests

```bash
node --test
```

Covers state immutability, column/card validation, within-column reordering, cross-column moves with index clamping, neighbor swaps, delete cascades, export/import round-trips, and import sanitization (unknown columns, duplicates, unsafe ids).

## Project layout

```text
index.html      markup
styles.css      light/dark theme, board layout, cards
store.js        pure board state logic (UMD: browser + Node)
app.js          DOM rendering, drag/drop, keyboard actions, persistence
store.test.js   unit tests (node:test)
favicon.svg     icon
```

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
