import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Pencil, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";

export function CardView({
  card,
  isFirst,
  isLast,
  onPrev,
  onUp,
  onDown,
  onNext,
  onEdit,
  onDelete,
}) {
  return (
    <article
      draggable
      data-card={card.id}
      tabIndex={-1}
      className="cursor-grab rounded-xl border bg-card p-2.5 shadow-sm transition-shadow hover:shadow-md"
      onDragStart={(event) => {
        if (event.dataTransfer) {
          event.dataTransfer.setData("text/plain", card.id);
          event.dataTransfer.effectAllowed = "move";
        }
      }}
    >
      <p className="text-sm font-medium leading-snug break-words">{card.title}</p>
      <div className="mt-1.5 flex items-center gap-0.5">
        <Button
          variant="ghost"
          size="icon-xs"
          data-card={card.id}
          data-action="left"
          aria-label={"Move to previous column: " + card.title}
          disabled={!onPrev}
          onClick={() => onPrev(card.id)}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="ghost"
          size="icon-xs"
          data-card={card.id}
          data-action="up"
          aria-label={"Move up: " + card.title}
          disabled={isFirst}
          onClick={() => onUp(card.id)}
        >
          <ChevronUp />
        </Button>
        <Button
          variant="ghost"
          size="icon-xs"
          data-card={card.id}
          data-action="down"
          aria-label={"Move down: " + card.title}
          disabled={isLast}
          onClick={() => onDown(card.id)}
        >
          <ChevronDown />
        </Button>
        <Button
          variant="ghost"
          size="icon-xs"
          data-card={card.id}
          data-action="right"
          aria-label={"Move to next column: " + card.title}
          disabled={!onNext}
          onClick={() => onNext(card.id)}
        >
          <ChevronRight />
        </Button>
        <Button
          variant="ghost"
          size="icon-xs"
          data-card={card.id}
          data-action="edit"
          aria-label={"Edit card: " + card.title}
          onClick={() => onEdit(card)}
        >
          <Pencil />
        </Button>
        <Button
          variant="ghost"
          size="icon-xs"
          data-card={card.id}
          data-action="delete"
          aria-label={"Delete card: " + card.title}
          className="text-muted-foreground hover:text-destructive"
          onClick={() => onDelete(card)}
        >
          <Trash2 />
        </Button>
      </div>
    </article>
  );
}
