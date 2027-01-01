const test = require("node:test");
const assert = require("node:assert/strict");
const S = require("./store.js");

function seededBoard() {
  let state = S.emptyBoard();
  state = S.addColumn(state, "Backlog", "backlog");
  state = S.addColumn(state, "Doing", "doing");
  state = S.addCard(state, "backlog", "First", "c1");
  state = S.addCard(state, "backlog", "Second", "c2");
  state = S.addCard(state, "backlog", "Third", "c3");
  state = S.addCard(state, "doing", "Active", "c4");
  return state;
}

test("defaultBoard has three columns with empty card lists", () => {
  const board = S.defaultBoard();
  assert.deepEqual(board.columns.map((column) => column.id), ["backlog", "doing", "done"]);
  assert.deepEqual(board.order, { backlog: [], doing: [], done: [] });
  assert.deepEqual(board.cards, {});
});

test("addColumn validates input and keeps state immutable", () => {
  const empty = S.emptyBoard();
  const next = S.addColumn(empty, "  To   Do  ", "todo");
  assert.equal(next.columns[0].title, "To Do");
  assert.deepEqual(next.order.todo, []);
  assert.equal(empty.columns.length, 0);
  assert.throws(() => S.addColumn(empty, "   "), /required/);
  assert.throws(() => S.addColumn(empty, "x".repeat(31)), /30 characters/);
  assert.throws(() => S.addColumn(next, "Again", "todo"), /already exists/);
});

test("addCard appends to the bottom of a column", () => {
  const board = seededBoard();
  assert.deepEqual(S.columnCards(board, "backlog").map((card) => card.title), ["First", "Second", "Third"]);
  assert.throws(() => S.addCard(board, "missing", "Nope", "c9"), /Unknown column/);
  assert.throws(() => S.addCard(board, "backlog", " "), /required/);
  assert.throws(() => S.addCard(board, "backlog", "x".repeat(121)), /120 characters/);
  assert.throws(() => S.addCard(board, "backlog", "Dup", "c1"), /already exists/);
});

test("moveCard reorders within a column and updates card column on cross-column moves", () => {
  const board = seededBoard();
  const snapshot = JSON.stringify(board);

  const movedTop = S.moveCard(board, "c3", "backlog", 0);
  assert.deepEqual(S.columnCards(movedTop, "backlog").map((card) => card.id), ["c3", "c1", "c2"]);

  const movedDown = S.moveCard(board, "c1", "backlog", 2);
  assert.deepEqual(S.columnCards(movedDown, "backlog").map((card) => card.id), ["c2", "c3", "c1"]);

  const cross = S.moveCard(board, "c2", "doing", 0);
  assert.equal(cross.cards.c2.columnId, "doing");
  assert.deepEqual(S.columnCards(cross, "backlog").map((card) => card.id), ["c1", "c3"]);
  assert.deepEqual(S.columnCards(cross, "doing").map((card) => card.id), ["c2", "c4"]);

  const appended = S.moveCard(board, "c4", "backlog");
  assert.deepEqual(S.columnCards(appended, "backlog").map((card) => card.id), ["c1", "c2", "c3", "c4"]);
  assert.deepEqual(S.columnCards(appended, "doing"), []);

  const clamped = S.moveCard(board, "c1", "backlog", 99);
  assert.deepEqual(S.columnCards(clamped, "backlog").map((card) => card.id), ["c2", "c3", "c1"]);

  assert.equal(JSON.stringify(board), snapshot);
  assert.throws(() => S.moveCard(board, "ghost", "backlog"), /Unknown card/);
  assert.throws(() => S.moveCard(board, "c1", "ghost", 0), /Unknown column/);
});

test("moveCardBy swaps neighbors and ignores out-of-range moves", () => {
  const board = seededBoard();
  const down = S.moveCardBy(board, "c1", 1);
  assert.deepEqual(S.columnCards(down, "backlog").map((card) => card.id), ["c2", "c1", "c3"]);
  const up = S.moveCardBy(board, "c2", -1);
  assert.deepEqual(S.columnCards(up, "backlog").map((card) => card.id), ["c2", "c1", "c3"]);
  assert.equal(S.moveCardBy(board, "c1", -1), board);
  assert.equal(S.moveCardBy(board, "c3", 1), board);
});

test("rename and delete operations", () => {
  const board = seededBoard();
  const renamedColumn = S.renameColumn(board, "doing", " In   Progress ");
  assert.equal(renamedColumn.columns[1].title, "In Progress");
  assert.throws(() => S.renameColumn(board, "ghost", "x"), /Unknown column/);

  const renamedCard = S.renameCard(board, "c1", "  First   task ");
  assert.equal(renamedCard.cards.c1.title, "First task");
  assert.throws(() => S.renameCard(board, "ghost", "x"), /Unknown card/);

  const withoutCard = S.deleteCard(board, "c2");
  assert.equal("c2" in withoutCard.cards, false);
  assert.deepEqual(S.columnCards(withoutCard, "backlog").map((card) => card.id), ["c1", "c3"]);

  const withoutColumn = S.deleteColumn(board, "backlog");
  assert.deepEqual(withoutColumn.columns.map((column) => column.id), ["doing"]);
  assert.deepEqual(Object.keys(withoutColumn.cards), ["c4"]);
  assert.equal("backlog" in withoutColumn.order, false);
  assert.throws(() => S.deleteColumn(board, "ghost"), /Unknown column/);
});

test("export and import round-trip a board", () => {
  const board = seededBoard();
  const restored = S.importBoard(S.exportBoard(board));
  assert.deepEqual(restored, board);
});

test("importBoard rejects bad input and sanitizes messy boards", () => {
  assert.throws(() => S.importBoard("not json"), /valid JSON/);
  assert.throws(() => S.importBoard("[]"), /Unexpected board format/);
  assert.throws(() => S.importBoard('{"columns": []}'), /Unexpected board format/);

  const messy = JSON.stringify({
    columns: [
      { id: "todo", title: "  Todo  " },
      { id: "todo", title: "Duplicate" },
      { id: "__proto__", title: "Unsafe" },
      { id: "empty", title: "   " },
      null
    ],
    cards: {
      a: { id: "a", title: "Alpha", columnId: "todo" },
      b: { id: "b", title: "Beta", columnId: "todo" },
      c: { id: "c", title: "Orphan", columnId: "ghost" },
      d: { title: "Missing column id" },
      e: { title: "No column" }
    },
    order: { todo: ["b", "b", "c", "missing", "a"] }
  });
  const cleaned = S.importBoard(messy);
  assert.deepEqual(cleaned.columns, [{ id: "todo", title: "Todo" }]);
  assert.deepEqual(Object.keys(cleaned.cards).sort(), ["a", "b"]);
  assert.deepEqual(cleaned.order, { todo: ["b", "a"] });
});
