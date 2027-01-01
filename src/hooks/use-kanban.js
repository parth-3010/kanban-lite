import { useCallback, useEffect, useRef, useState } from "react";

import * as S from "@store";

const STORAGE_KEY = "kanbanlite-board-v1";

function loadInitial() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return S.importBoard(raw);
  } catch (error) {
    // Corrupt or unavailable storage: start from defaults.
  }
  return S.defaultBoard();
}

/**
 * Single source of truth for the board. Every mutation goes through the
 * pure functions in store.js and the result is persisted under the same
 * localStorage key as the original app (data is forward-compatible).
 */
export function useKanban() {
  const [state, setState] = useState(loadInitial);

  // Always-fresh mirror so synchronous actions (with validation that
  // throws) can compute the next state outside of a setState updater.
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, S.exportBoard(state));
    } catch (error) {
      // Storage full or blocked: the app remains usable in memory.
    }
  }, [state]);

  const addColumn = useCallback((title) => {
    const next = S.addColumn(stateRef.current, title);
    setState(next);
    return next;
  }, []);

  const addCard = useCallback((columnId, title) => {
    const next = S.addCard(stateRef.current, columnId, title);
    setState(next);
    return next;
  }, []);

  const renameColumn = useCallback((columnId, title) => {
    const next = S.renameColumn(stateRef.current, columnId, title);
    setState(next);
    return next;
  }, []);

  const renameCard = useCallback((cardId, title) => {
    const next = S.renameCard(stateRef.current, cardId, title);
    setState(next);
    return next;
  }, []);

  const deleteCard = useCallback((cardId) => {
    const next = S.deleteCard(stateRef.current, cardId);
    setState(next);
    return next;
  }, []);

  const deleteColumn = useCallback((columnId) => {
    const next = S.deleteColumn(stateRef.current, columnId);
    setState(next);
    return next;
  }, []);

  const moveCard = useCallback((cardId, toColumnId, toIndex) => {
    const next = S.moveCard(stateRef.current, cardId, toColumnId, toIndex);
    setState(next);
    return next;
  }, []);

  const moveCardBy = useCallback((cardId, offset) => {
    const next = S.moveCardBy(stateRef.current, cardId, offset);
    setState(next);
    return next;
  }, []);

  return {
    state,
    addColumn,
    addCard,
    renameColumn,
    renameCard,
    deleteCard,
    deleteColumn,
    moveCard,
    moveCardBy,
    replaceAll: (next) => setState(next),
    reset: () => setState(S.defaultBoard()),
  };
}
