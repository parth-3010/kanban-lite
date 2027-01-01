import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function PromptDialogShell({
  open,
  onOpenChange,
  title,
  description,
  initialValue,
  maxLength,
  submitLabel,
  onSubmit,
}) {
  const [value, setValue] = useState(initialValue ?? "");

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description ? <AlertDialogDescription>{description}</AlertDialogDescription> : null}
        </AlertDialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            try {
              onSubmit(value);
              onOpenChange(false);
            } catch (error) {
              toast.error(error.message);
            }
          }}
          className="grid gap-4"
        >
          <Input
            value={value}
            onChange={(event) => setValue(event.target.value)}
            maxLength={maxLength}
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button type="submit">{submitLabel}</Button>
          </div>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function AddColumnDialog({ open, onOpenChange, onSubmit }) {
  return (
    <PromptDialogShell
      open={open}
      onOpenChange={onOpenChange}
      title="Add column"
      description="Column name is required and must be 30 characters or fewer."
      initialValue=""
      maxLength={30}
      submitLabel="Add column"
      onSubmit={onSubmit}
    />
  );
}

export function RenameColumnDialog({ open, onOpenChange, column, onSubmit }) {
  return (
    <PromptDialogShell
      open={open}
      onOpenChange={onOpenChange}
      title={"Rename column"}
      description={`New name for "${column.title}" is required (max 30 characters).`}
      initialValue={column.title}
      maxLength={30}
      submitLabel="Save"
      onSubmit={onSubmit}
    />
  );
}

export function EditCardDialog({ open, onOpenChange, card, onSubmit }) {
  return (
    <PromptDialogShell
      open={open}
      onOpenChange={onOpenChange}
      title={"Edit card"}
      description={`New title for "${card.title}" is required (max 120 characters).`}
      initialValue={card.title}
      maxLength={120}
      submitLabel="Save"
      onSubmit={onSubmit}
    />
  );
}
