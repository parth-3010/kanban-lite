import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CardView } from "@/components/card-view";

function dropIndex(container, clientY) {
  const cards = container.querySelectorAll("[data-card]");
  for (let index = 0; index < cards.length; index += 1) {
    const rect = cards[index].getBoundingClientRect();
    if (clientY < rect.top + rect.height / 2) return index;
  }
  return cards.length;
}

export function ColumnView({
  column,
  cards,
  onAddCard,
  onRenameColumn,
  onDeleteColumn,
  onMoveTo,
  onPrev,
  onUp,
  onDown,
  onNext,
  onEditCard,
  onDeleteCard,
}) {
  const [draft, setDraft] = useState("");

  const submitAdd = (event) => {
    event.preventDefault();
    onAddCard(column.id, draft);
    setDraft("");
  };

  return (
    <section
      data-column={column.id}
      aria-label={"Column " + column.title}
      className="flex w-72 shrink-0 flex-col gap-2 rounded-xl border bg-card p-3 shadow-sm"
    >
      <header className="flex items-center gap-2 px-1">
        <h2 className="truncate text-sm font-semibold">{column.title}</h2>
        <Badge variant="secondary" className="ml-auto">
          {cards.length}
        </Badge>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={"Rename column: " + column.title}
          onClick={() => onRenameColumn(column)}
        >
          <Pencil />
        </Button>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={"Delete column: " + column.title}
          className="text-muted-foreground hover:text-destructive"
          onClick={() => onDeleteColumn(column)}
        >
          <Trash2 />
        </Button>
      </header>

      <div
        className="flex flex-col gap-2"
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = "move";
          event.currentTarget.classList.add("is-drop-target");
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            event.currentTarget.classList.remove("is-drop-target");
          }
        }}
        onDrop={(event) => {
          event.preventDefault();
          event.currentTarget.classList.remove("is-drop-target");
          const cardId = event.dataTransfer.getData("text/plain");
          if (!cardId) return;
          const index = dropIndex(event.currentTarget, event.clientY);
          onMoveTo(column.id, cardId, index);
        }}
      >
        {cards.map((card, index) => (
          <CardView
            key={card.id}
            card={card}
            isFirst={index === 0}
            isLast={index === cards.length - 1}
            onPrev={onPrev}
            onUp={onUp}
            onDown={onDown}
            onNext={onNext}
            onEdit={onEditCard}
            onDelete={onDeleteCard}
          />
        ))}
      </div>

      <form onSubmit={submitAdd} className="flex items-center gap-2 pt-1">
        <Input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={120}
          placeholder="Add a card..."
          aria-label={"New card title in " + column.title}
        />
        <Button type="submit" size="sm">
          <Plus className="size-4" />
          Add
        </Button>
      </form>
    </section>
  );
}
