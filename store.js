(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.KanbanStore = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const VERSION = 1;
  const MAX_COLUMN_TITLE = 30;
  const MAX_CARD_TITLE = 120;
  const UNSAFE_IDS = new Set(["__proto__", "constructor", "prototype"]);

  function newId(prefix) {
    const stamp = Date.now().toString(36);
    const random = Math.random().toString(36).slice(2, 8);
    return (prefix || "id") + "-" + stamp + "-" + random;
  }

  function cleanTitle(value, max, label) {
    const clean = String(value == null ? "" : value).trim().replace(/\s+/g, " ");
    if (!clean) {
      throw new Error(label + " is required");
    }
    if (clean.length > max) {
      throw new Error(label + " must be " + max + " characters or fewer");
    }
    return clean;
  }

  function emptyBoard() {
    return { version: VERSION, columns: [], cards: {}, order: {} };
  }

  function addColumn(state, title, id) {
    const clean = cleanTitle(title, MAX_COLUMN_TITLE, "Column name");
    const columnId = id || newId("col");
    if (state.columns.some(function (column) { return column.id === columnId; })) {
      throw new Error("Column id already exists");
    }
    return {
      ...state,
      columns: [...state.columns, { id: columnId, title: clean }],
      order: { ...state.order, [columnId]: [] }
    };
  }

  function defaultBoard() {
    let state = emptyBoard();
    state = addColumn(state, "Backlog", "backlog");
    state = addColumn(state, "Doing", "doing");
    state = addColumn(state, "Done", "done");
    return state;
  }

  function requireColumn(state, columnId) {
    const exists = state.columns.some(function (column) { return column.id === columnId; });
    if (!exists) {
      throw new Error("Unknown column: " + columnId);
    }
  }

  function renameColumn(state, columnId, title) {
    requireColumn(state, columnId);
    const clean = cleanTitle(title, MAX_COLUMN_TITLE, "Column name");
    return {
      ...state,
      columns: state.columns.map(function (column) {
        return column.id === columnId ? { ...column, title: clean } : column;
      })
    };
  }

  function deleteColumn(state, columnId) {
    requireColumn(state, columnId);
    const cards = { ...state.cards };
    for (const cardId of state.order[columnId] || []) {
      delete cards[cardId];
    }
    for (const [cardId, card] of Object.entries(cards)) {
      if (card.columnId === columnId) delete cards[cardId];
    }
    const order = { ...state.order };
    delete order[columnId];
    return {
      ...state,
      columns: state.columns.filter(function (column) { return column.id !== columnId; }),
      cards: cards,
      order: order
    };
  }

  function addCard(state, columnId, title, id) {
    requireColumn(state, columnId);
    const clean = cleanTitle(title, MAX_CARD_TITLE, "Card title");
    const cardId = id || newId("card");
    if (state.cards[cardId]) {
      throw new Error("Card id already exists");
    }
    return {
      ...state,
      cards: { ...state.cards, [cardId]: { id: cardId, title: clean, columnId: columnId } },
      order: { ...state.order, [columnId]: [...(state.order[columnId] || []), cardId] }
    };
  }

  function requireCard(state, cardId) {
    const card = state.cards[cardId];
    if (!card) {
      throw new Error("Unknown card: " + cardId);
    }
    return card;
  }

  function renameCard(state, cardId, title) {
    requireCard(state, cardId);
    const clean = cleanTitle(title, MAX_CARD_TITLE, "Card title");
    return {
      ...state,
      cards: { ...state.cards, [cardId]: { ...state.cards[cardId], title: clean } }
    };
  }

  function deleteCard(state, cardId) {
    const card = requireCard(state, cardId);
    const cards = { ...state.cards };
    delete cards[cardId];
    return {
      ...state,
      cards: cards,
      order: {
        ...state.order,
        [card.columnId]: (state.order[card.columnId] || []).filter(function (id) { return id !== cardId; })
      }
    };
  }

  function moveCard(state, cardId, toColumnId, toIndex) {
    const card = requireCard(state, cardId);
    requireColumn(state, toColumnId);
    const sameColumn = card.columnId === toColumnId;
    const sourceOrder = (state.order[card.columnId] || []).filter(function (id) { return id !== cardId; });
    const targetBase = sameColumn
      ? sourceOrder
      : (state.order[toColumnId] || []).filter(function (id) { return id !== cardId; });

    let index = targetBase.length;
    if (toIndex !== undefined && toIndex !== null) {
      const parsed = Math.trunc(Number(toIndex));
      if (Number.isFinite(parsed)) {
        index = Math.max(0, Math.min(parsed, targetBase.length));
      }
    }
    const targetOrder = [...targetBase.slice(0, index), cardId, ...targetBase.slice(index)];
    const order = { ...state.order };
    if (!sameColumn) {
      order[card.columnId] = sourceOrder;
    }
    order[toColumnId] = targetOrder;
    return {
      ...state,
      cards: sameColumn
        ? state.cards
        : { ...state.cards, [cardId]: { ...card, columnId: toColumnId } },
      order: order
    };
  }

  function moveCardBy(state, cardId, offset) {
    const card = requireCard(state, cardId);
    const list = state.order[card.columnId] || [];
    const index = list.indexOf(cardId);
    const target = index + offset;
    if (index === -1 || target < 0 || target >= list.length) {
      return state;
    }
    const next = [...list];
    next[index] = list[target];
    next[target] = list[index];
    return { ...state, order: { ...state.order, [card.columnId]: next } };
  }

  function columnCards(state, columnId) {
    return (state.order[columnId] || [])
      .map(function (id) { return state.cards[id]; })
      .filter(Boolean);
  }

  function exportBoard(state) {
    return JSON.stringify(state, null, 2);
  }

  function importBoard(text) {
    let data;
    try {
      data = JSON.parse(text);
    } catch (error) {
      throw new Error("Board file is not valid JSON");
    }
    if (
      !data ||
      typeof data !== "object" ||
      !Array.isArray(data.columns) ||
      !data.cards ||
      typeof data.cards !== "object" ||
      !data.order ||
      typeof data.order !== "object"
    ) {
      throw new Error("Unexpected board format");
    }

    const columns = [];
    const order = {};
    const seenColumns = new Set();
    for (const raw of data.columns) {
      if (!raw || typeof raw.id !== "string" || !raw.id || UNSAFE_IDS.has(raw.id)) continue;
      if (typeof raw.title !== "string" || seenColumns.has(raw.id)) continue;
      const title = raw.title.trim().replace(/\s+/g, " ").slice(0, MAX_COLUMN_TITLE);
      if (!title) continue;
      seenColumns.add(raw.id);
      columns.push({ id: raw.id, title: title });
      order[raw.id] = [];
    }

    const cards = {};
    for (const [id, raw] of Object.entries(data.cards)) {
      if (!id || UNSAFE_IDS.has(id) || cards[id]) continue;
      if (!raw || typeof raw !== "object" || typeof raw.title !== "string") continue;
      if (typeof raw.columnId !== "string" || !seenColumns.has(raw.columnId)) continue;
      const title = raw.title.trim().replace(/\s+/g, " ").slice(0, MAX_CARD_TITLE);
      if (!title) continue;
      cards[id] = { id: id, title: title, columnId: raw.columnId };
    }

    for (const column of columns) {
      const placed = new Set();
      const source = Array.isArray(data.order[column.id]) ? data.order[column.id] : [];
      for (const cardId of source) {
        if (typeof cardId === "string" && cards[cardId] && cards[cardId].columnId === column.id && !placed.has(cardId)) {
          order[column.id].push(cardId);
          placed.add(cardId);
        }
      }
      for (const [cardId, card] of Object.entries(cards)) {
        if (card.columnId === column.id && !placed.has(cardId)) {
          order[column.id].push(cardId);
          placed.add(cardId);
        }
      }
    }

    return { version: VERSION, columns: columns, cards: cards, order: order };
  }

  return {
    VERSION: VERSION,
    MAX_COLUMN_TITLE: MAX_COLUMN_TITLE,
    MAX_CARD_TITLE: MAX_CARD_TITLE,
    newId: newId,
    emptyBoard: emptyBoard,
    defaultBoard: defaultBoard,
    addColumn: addColumn,
    renameColumn: renameColumn,
    deleteColumn: deleteColumn,
    addCard: addCard,
    renameCard: renameCard,
    deleteCard: deleteCard,
    moveCard: moveCard,
    moveCardBy: moveCardBy,
    columnCards: columnCards,
    exportBoard: exportBoard,
    importBoard: importBoard
  };
});
