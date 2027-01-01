(function () {
  "use strict";

  const S = window.KanbanStore;
  const STORAGE_KEY = "kanbanlite-board-v1";

  const els = {
    board: document.getElementById("board"),
    empty: document.getElementById("empty"),
    addColumnBtn: document.getElementById("add-column-btn"),
    exportBtn: document.getElementById("export-btn"),
    importInput: document.getElementById("import-input"),
    resetBtn: document.getElementById("reset-btn"),
    live: document.getElementById("live"),
    stats: document.getElementById("stats")
  };

  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return S.importBoard(raw);
      }
    } catch (error) {
      // fall through to defaults
    }
    return S.defaultBoard();
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, S.exportBoard(state));
  }

  function announce(message) {
    els.live.textContent = "";
    els.live.textContent = message;
  }

  function restoreFocus(cardId, action) {
    const cards = els.board.querySelectorAll(".card");
    for (const card of cards) {
      if (card.dataset.card !== cardId) continue;
      const button = card.querySelector('button[data-action="' + action + '"]');
      if (button && !button.disabled) {
        button.focus();
        return;
      }
      card.focus();
      return;
    }
  }

  function commit(next, message, focusTarget) {
    state = next;
    save();
    render();
    if (message) announce(message);
    if (focusTarget) restoreFocus(focusTarget.cardId, focusTarget.action);
  }

  function focusAddInput(columnId) {
    const columns = els.board.querySelectorAll(".column");
    for (const column of columns) {
      if (column.dataset.column !== columnId) continue;
      const input = column.querySelector(".add-card-form input");
      if (input) input.focus();
      return;
    }
  }

  function clearDropTargets() {
    els.board.querySelectorAll(".column.is-drop-target").forEach(function (column) {
      column.classList.remove("is-drop-target");
    });
  }

  function dropIndex(container, clientY) {
    const cards = container.querySelectorAll(".card");
    for (let index = 0; index < cards.length; index += 1) {
      const rect = cards[index].getBoundingClientRect();
      if (clientY < rect.top + rect.height / 2) return index;
    }
    return cards.length;
  }

  function renderCard(card) {
    const article = document.createElement("article");
    article.className = "card";
    article.draggable = true;
    article.dataset.card = card.id;
    article.tabIndex = -1;

    const title = document.createElement("p");
    title.className = "card-title";
    title.textContent = card.title;

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const columnIndex = state.columns.findIndex(function (column) {
      return column.id === card.columnId;
    });
    const list = state.order[card.columnId] || [];
    const position = list.indexOf(card.id);

    function addMoveButton(action, glyph, label, disabled, handler) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "icon-btn";
      button.dataset.action = action;
      button.textContent = glyph;
      button.title = label;
      button.setAttribute("aria-label", label + ": " + card.title);
      button.disabled = disabled;
      button.addEventListener("click", handler);
      actions.appendChild(button);
    }

    addMoveButton("left", "\u25C0", "Move to previous column", columnIndex <= 0, function () {
      const target = state.columns[columnIndex - 1];
      commit(S.moveCard(state, card.id, target.id), 'Moved "' + card.title + '" to ' + target.title,
        { cardId: card.id, action: "left" });
    });
    addMoveButton("up", "\u25B2", "Move up", position <= 0, function () {
      commit(S.moveCardBy(state, card.id, -1), 'Moved "' + card.title + '" up',
        { cardId: card.id, action: "up" });
    });
    addMoveButton("down", "\u25BC", "Move down", position < 0 || position >= list.length - 1, function () {
      commit(S.moveCardBy(state, card.id, 1), 'Moved "' + card.title + '" down',
        { cardId: card.id, action: "down" });
    });
    addMoveButton("right", "\u25B6", "Move to next column",
      columnIndex < 0 || columnIndex >= state.columns.length - 1, function () {
        const target = state.columns[columnIndex + 1];
        commit(S.moveCard(state, card.id, target.id), 'Moved "' + card.title + '" to ' + target.title,
          { cardId: card.id, action: "right" });
      });

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "text-btn";
    editButton.dataset.action = "edit";
    editButton.textContent = "Edit";
    editButton.setAttribute("aria-label", "Edit card: " + card.title);
    editButton.addEventListener("click", function () {
      const nextTitle = window.prompt("Edit card title", card.title);
      if (nextTitle === null) return;
      try {
        commit(S.renameCard(state, card.id, nextTitle), "Updated card title",
          { cardId: card.id, action: "edit" });
      } catch (error) {
        window.alert(error.message);
      }
    });
    actions.appendChild(editButton);

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "text-btn danger";
    deleteButton.dataset.action = "delete";
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute("aria-label", "Delete card: " + card.title);
    deleteButton.addEventListener("click", function () {
      if (!window.confirm('Delete card "' + card.title + '"?')) return;
      commit(S.deleteCard(state, card.id), 'Deleted card "' + card.title + '"');
    });
    actions.appendChild(deleteButton);

    article.append(title, actions);

    article.addEventListener("dragstart", function (event) {
      if (event.dataTransfer) {
        event.dataTransfer.setData("text/plain", card.id);
        event.dataTransfer.effectAllowed = "move";
      }
      article.classList.add("is-dragging");
    });
    article.addEventListener("dragend", function () {
      article.classList.remove("is-dragging");
      clearDropTargets();
    });
    return article;
  }

  function renderColumn(column) {
    const section = document.createElement("section");
    section.className = "column";
    section.dataset.column = column.id;
    section.setAttribute("aria-label", "Column " + column.title);

    const cards = S.columnCards(state, column.id);

    const head = document.createElement("header");
    head.className = "column-head";

    const heading = document.createElement("h2");
    heading.className = "column-title";
    heading.textContent = column.title;

    const count = document.createElement("span");
    count.className = "count";
    count.textContent = String(cards.length);
    count.setAttribute("aria-label", cards.length + " cards");

    const colActions = document.createElement("div");
    colActions.className = "column-actions";

    const renameButton = document.createElement("button");
    renameButton.type = "button";
    renameButton.textContent = "Rename";
    renameButton.setAttribute("aria-label", "Rename column: " + column.title);
    renameButton.addEventListener("click", function () {
      const title = window.prompt("Rename column", column.title);
      if (title === null) return;
      try {
        commit(S.renameColumn(state, column.id, title), 'Renamed column to "' + title.trim() + '"');
      } catch (error) {
        window.alert(error.message);
      }
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "danger";
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute("aria-label", "Delete column: " + column.title);
    deleteButton.addEventListener("click", function () {
      const suffix = cards.length ? " and its " + cards.length + " card(s)?" : "?";
      if (!window.confirm('Delete column "' + column.title + '"' + suffix)) return;
      commit(S.deleteColumn(state, column.id), 'Deleted column "' + column.title + '"');
    });

    colActions.append(renameButton, deleteButton);
    head.append(heading, count, colActions);

    const cardsEl = document.createElement("div");
    cardsEl.className = "cards";
    cards.forEach(function (card) {
      cardsEl.appendChild(renderCard(card));
    });

    cardsEl.addEventListener("dragover", function (event) {
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
      section.classList.add("is-drop-target");
    });
    cardsEl.addEventListener("dragleave", function (event) {
      if (event.relatedTarget && cardsEl.contains(event.relatedTarget)) return;
      section.classList.remove("is-drop-target");
    });
    cardsEl.addEventListener("drop", function (event) {
      event.preventDefault();
      section.classList.remove("is-drop-target");
      const cardId = event.dataTransfer ? event.dataTransfer.getData("text/plain") : "";
      if (!cardId || !state.cards[cardId]) return;
      const index = dropIndex(cardsEl, event.clientY);
      const cardTitle = state.cards[cardId].title;
      try {
        commit(S.moveCard(state, cardId, column.id, index),
          'Moved "' + cardTitle + '" to ' + column.title);
      } catch (error) {
        // stale drag data - ignore
      }
    });

    const form = document.createElement("form");
    form.className = "add-card-form";
    form.autocomplete = "off";

    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = S.MAX_CARD_TITLE;
    input.placeholder = "Add a card...";
    input.required = true;
    input.setAttribute("aria-label", "New card title in " + column.title);

    const addButton = document.createElement("button");
    addButton.type = "submit";
    addButton.className = "ghost";
    addButton.textContent = "Add";

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      try {
        const next = S.addCard(state, column.id, input.value, S.newId("card"));
        commit(next, 'Added "' + input.value.trim() + '" to ' + column.title);
        focusAddInput(column.id);
      } catch (error) {
        window.alert(error.message);
      }
    });

    form.append(input, addButton);
    section.append(head, cardsEl, form);
    return section;
  }

  function render() {
    els.board.textContent = "";
    els.empty.hidden = state.columns.length > 0;
    els.board.hidden = state.columns.length === 0;
    state.columns.forEach(function (column) {
      els.board.appendChild(renderColumn(column));
    });
    const cardCount = Object.keys(state.cards).length;
    els.stats.textContent =
      cardCount + (cardCount === 1 ? " card" : " cards") + " · " +
      state.columns.length + (state.columns.length === 1 ? " column" : " columns") +
      " · saved locally";
  }

  function setupActions() {
    els.addColumnBtn.addEventListener("click", function () {
      const title = window.prompt("New column name");
      if (title === null) return;
      try {
        const next = S.addColumn(state, title, S.newId("col"));
        commit(next, 'Added column "' + title.trim() + '"');
      } catch (error) {
        window.alert(error.message);
      }
    });

    els.exportBtn.addEventListener("click", function () {
      const blob = new Blob([S.exportBoard(state)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "kanbanlite-" + new Date().toISOString().slice(0, 10) + ".json";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    });

    els.importInput.addEventListener("change", function () {
      const file = els.importInput.files && els.importInput.files[0];
      if (!file) return;
      file.text().then(function (text) {
        try {
          const imported = S.importBoard(text);
          if (Object.keys(state.cards).length &&
              !window.confirm("Replace the current board with this backup?")) {
            return;
          }
          commit(imported, "Board imported");
        } catch (error) {
          window.alert(error.message);
        }
      }).finally(function () {
        els.importInput.value = "";
      });
    });

    els.resetBtn.addEventListener("click", function () {
      if (!window.confirm("Reset to the default board? All columns and cards will be removed.")) return;
      commit(S.defaultBoard(), "Board reset to defaults");
    });
  }

  setupActions();
  render();
})();
