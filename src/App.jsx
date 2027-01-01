import { useRef, useState } from "react";
import { Download, Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";

import * as S from "@store";

import { ColumnView } from "@/components/column-view";
import { ConfirmDialog } from "@/components/confirm-dialog";
import {
  AddColumnDialog,
  EditCardDialog,
  RenameColumnDialog,
} from "@/components/prompt-dialogs";
import { Toaster } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { useKanban } from "@/hooks/use-kanban";

function restoreFocusAfterMove(action, cardId) {
  setTimeout(() => {
    const el = document.querySelector(
      `button[data-card="${cardId}"][data-action="${action}"]`
    );
    if (el && !el.disabled) el.focus();
  }, 0);
}

export default function App() {
  const {
    state,
    addColumn,
    addCard,
    renameColumn,
    renameCard,
    deleteCard,
    deleteColumn,
    moveCard,
    moveCardBy,
    replaceAll,
    reset,
  } = useKanban();

  const [addColumnOpen, setAddColumnOpen] = useState(false);
  const [renameColumnTarget, setRenameColumnTarget] = useState(null);
  const [editCardTarget, setEditCardTarget] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [importReplaceOpen, setImportReplaceOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState(null);
  const [announcement, setAnnouncement] = useState("");
  const fileInputRef = useRef(null);

  const notify = (message) => setAnnouncement(message);

  /* ---------- actions ---------- */

  const handleAddColumn = (title) => {
    addColumn(title);
    notify(`Added column "${title.trim()}"`);
  };

  const handleRenameColumn = (column, title) => {
    renameColumn(column.id, title);
    notify(`Renamed column to "${title.trim()}"`);
  };

  const handleAddCard = (columnId, title) => {
    try {
      addCard(columnId, title);
      const column = state.columns.find((c) => c.id === columnId);
      notify(`Added "${title.trim()}" to "${column ? column.title : ""}"`);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleEditCard = (card, title) => {
    renameCard(card.id, title);
    notify("Updated card title");
  };

  const handleDeleteCard = (card) => {
    try {
      deleteCard(card.id);
      notify(`Deleted card "${card.title}"`);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleDeleteColumn = (column) => {
    try {
      deleteColumn(column.id);
      notify(`Deleted column "${column.title}"`);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleReset = () => {
    try {
      reset();
      notify("Board reset to defaults");
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleDropTo = (columnId, cardId, index) => {
    try {
      moveCard(cardId, columnId, index);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const columnIndexOf = (columnId) =>
    state.columns.findIndex((c) => c.id === columnId);

  const moveCardToPrev = (cardId) => {
    try {
      const card = state.cards[cardId];
      if (!card) return;
      const idx = columnIndexOf(card.columnId);
      if (idx <= 0) return;
      moveCard(cardId, state.columns[idx - 1].id);
      restoreFocusAfterMove("left", cardId);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const moveCardToNext = (cardId) => {
    try {
      const card = state.cards[cardId];
      if (!card) return;
      const idx = columnIndexOf(card.columnId);
      if (idx >= state.columns.length - 1) return;
      moveCard(cardId, state.columns[idx + 1].id);
      restoreFocusAfterMove("right", cardId);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const moveCardUp = (cardId) => {
    try {
      moveCardBy(cardId, -1);
      restoreFocusAfterMove("up", cardId);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const moveCardDown = (cardId) => {
    try {
      moveCardBy(cardId, 1);
      restoreFocusAfterMove("down", cardId);
    } catch (error) {
      toast.error(error.message);
    }
  };

  /* ---------- export / import ---------- */

  const handleExport = () => {
    try {
      const blob = new Blob([S.exportBoard(state)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `kanbanlite-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error("Export failed: " + error.message);
    }
  };

  const handleImportFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const imported = S.importBoard(text);
      if (Object.keys(state.cards).length > 0) {
        setPendingImport(imported);
        setImportReplaceOpen(true);
      } else {
        replaceAll(imported);
        notify("Board imported");
      }
    } catch (error) {
      toast.error("Could not import board: " + error.message);
    }
  };

  /* ---------- render ---------- */

  const findColumn = (columnId) => state.columns.find((c) => c.id === columnId);

  const confirmDialog = (() => {
    if (!confirm) return null;
    if (confirm.kind === "delete-card" && confirm.card) {
      return (
        <ConfirmDialog
          open
          onOpenChange={(open) => {
            if (!open) setConfirm(null);
          }}
          title={"Delete card \"" + confirm.card.title + "\"?"}
          description="This deletes the card and cannot be undone."
          confirmLabel="Delete card"
          onConfirm={() => handleDeleteCard(confirm.card)}
        />
      );
    }
    if (confirm.kind === "delete-column" && confirm.column) {
      const count = S.columnCards(state, confirm.column.id).length;
      return (
        <ConfirmDialog
          open
          onOpenChange={(open) => {
            if (!open) setConfirm(null);
          }}
          title={"Delete column \"" + confirm.column.title + "\"?"}
          description={"This deletes the column and its " + count + (count === 1 ? " card" : " cards") + "."}
          confirmLabel="Delete column"
          onConfirm={() => handleDeleteColumn(confirm.column)}
        />
      );
    }
    if (confirm.kind === "reset") {
      return (
        <ConfirmDialog
          open
          onOpenChange={(open) => {
            if (!open) setConfirm(null);
          }}
          title="Reset to the default board?"
          description="All columns and cards will be removed."
          confirmLabel="Reset"
          onConfirm={handleReset}
        />
      );
    }
    return null;
  })();

  return (
    <div className="relative min-h-screen">
      <header className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Local-first task board
            </p>
            <h1 className="text-lg font-bold tracking-tight">KanbanLite</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setAddColumnOpen(true)}>
              <Plus className="size-4" />
              Add column
            </Button>
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="size-4" />
              Export JSON
            </Button>
            <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
              <Upload className="size-4" />
              Import JSON
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-destructive"
              onClick={() => setConfirm({ kind: "reset" })}
            >
              <Trash2 className="size-4" />
              Reset
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8">
        {state.columns.length === 0 ? (
          <div className="rounded-xl border border-dashed p-14 text-center">
            <p className="text-lg font-semibold">No columns yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Use Add column to create your first column, then add cards to it.
            </p>
          </div>
        ) : (
          <div className="flex flex-row gap-4 overflow-x-auto pb-4">
            {state.columns.map((column) => {
              const cards = S.columnCards(state, column.id);
              return (
                <ColumnView
                  key={column.id}
                  column={column}
                  cards={cards}
                  onAddCard={handleAddCard}
                  onRenameColumn={(column) => setRenameColumnTarget(column)}
                  onDeleteColumn={(column) => setConfirm({ kind: "delete-column", column })}
                  onMoveTo={handleDropTo}
                  onPrev={moveCardToPrev}
                  onUp={moveCardUp}
                  onDown={moveCardDown}
                  onNext={moveCardToNext}
                  onEditCard={(card) => setEditCardTarget(card)}
                  onDeleteCard={(card) => setConfirm({ kind: "delete-card", card })}
                />
              );
            })}
          </div>
        )}

        <p className="mt-8 text-sm text-muted-foreground">
          {Object.keys(state.cards).length}{" "}
          {Object.keys(state.cards).length === 1 ? "card" : "cards"} ·{" "}
          {state.columns.length} {state.columns.length === 1 ? "column" : "columns"} ·
          saved locally
        </p>
      </main>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={handleImportFile}
        aria-hidden="true"
        tabIndex={-1}
      />

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <AddColumnDialog
        open={addColumnOpen}
        onOpenChange={setAddColumnOpen}
        onSubmit={handleAddColumn}
      />
      <RenameColumnDialog
        open={!!renameColumnTarget}
        onOpenChange={(open) => {
          if (!open) setRenameColumnTarget(null);
        }}
        column={renameColumnTarget ?? { id: "", title: "" }}
        onSubmit={(title) => handleRenameColumn(renameColumnTarget, title)}
      />
      <EditCardDialog
        open={!!editCardTarget}
        onOpenChange={(open) => {
          if (!open) setEditCardTarget(null);
        }}
        card={editCardTarget ?? { id: "", title: "" }}
        onSubmit={(title) => handleEditCard(editCardTarget, title)}
      />
      {confirmDialog}
      <ConfirmDialog
        open={importReplaceOpen}
        onOpenChange={setImportReplaceOpen}
        title="Import this backup?"
        description="Replace the current board with this backup."
        confirmLabel="Replace board"
        onConfirm={() => {
          if (pendingImport) replaceAll(pendingImport);
          setImportReplaceOpen(false);
          setPendingImport(null);
          notify("Board imported");
        }}
      />

      <Toaster position="bottom-right" />
    </div>
  );
}
