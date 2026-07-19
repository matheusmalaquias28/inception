"use client";

import {
  DndContext,
  PointerSensor,
  type DragEndEvent,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, LoaderCircle, Plus, Save, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import {
  createColumn,
  deleteColumn,
  reorderColumns,
  updateColumn,
} from "@/app/(app)/configuracoes/actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { KanbanColumn } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";

function SortableColumn({
  column,
  onDeleted,
}: {
  column: KanbanColumn;
  onDeleted: (id: string) => void;
}) {
  const [name, setName] = useState(column.nome);
  const [color, setColor] = useState(column.cor);
  const [pending, startTransition] = useTransition();
  const {
    attributes,
    isDragging,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: column.id });
  const changed = name.trim() !== column.nome || color !== column.cor;

  function save() {
    startTransition(async () => {
      const result = await updateColumn(column.id, { nome: name, cor: color });
      if (!result.success) {
        toast.error("Não foi possível atualizar", { description: result.error });
        return;
      }
      toast.success("Coluna atualizada");
    });
  }

  function remove() {
    startTransition(async () => {
      const result = await deleteColumn(column.id);
      if (!result.success) {
        toast.error("Não foi possível excluir", { description: result.error });
        return;
      }
      onDeleted(column.id);
      toast.success("Coluna excluída");
    });
  }

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={cn(
        "grid gap-3 rounded-xl border bg-card p-3 shadow-sm sm:grid-cols-[auto_auto_minmax(0,1fr)_auto_auto] sm:items-center",
        isDragging && "z-20 opacity-60 shadow-xl",
      )}
    >
      <button
        type="button"
        className="cursor-grab rounded-lg p-2 text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
        aria-label={`Reordenar ${column.nome}`}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" aria-hidden="true" />
      </button>

      <label
        className="relative size-9 cursor-pointer overflow-hidden rounded-lg border"
        style={{ backgroundColor: color }}
        title="Alterar cor"
      >
        <span className="sr-only">Cor da coluna</span>
        <input
          type="color"
          value={color}
          onChange={(event) => setColor(event.target.value)}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </label>

      <Input
        value={name}
        onChange={(event) => setName(event.target.value)}
        aria-label="Nome da coluna"
      />

      <Button
        variant="outline"
        size="icon"
        disabled={!changed || pending}
        onClick={save}
        aria-label={`Salvar ${column.nome}`}
      >
        {pending ? (
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Save className="size-4" aria-hidden="true" />
        )}
      </Button>

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-destructive"
            aria-label={`Excluir ${column.nome}`}
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir “{column.nome}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Ofertas nesta coluna ficarão sem etapa até serem movidas. A ação
              não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pending}
              onClick={remove}
            >
              Excluir coluna
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function ColumnManager({
  initialColumns,
}: {
  initialColumns: KanbanColumn[];
}) {
  const [columns, setColumns] = useState(initialColumns);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState("#7c3aed");
  const [pending, startTransition] = useTransition();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );

  function addColumn(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await createColumn({ nome: newName, cor: newColor });
      if (!result.success || !result.id) {
        toast.error("Não foi possível criar a coluna", {
          description: result.error,
        });
        return;
      }

      setColumns((items) => [
        ...items,
        {
          id: result.id!,
          nome: newName.trim(),
          cor: newColor,
          posicao: items.length + 1,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ]);
      setNewName("");
      toast.success("Coluna criada");
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    if (!event.over || event.active.id === event.over.id) return;

    const oldIndex = columns.findIndex((column) => column.id === event.active.id);
    const newIndex = columns.findIndex((column) => column.id === event.over?.id);
    const previous = columns;
    const reordered = arrayMove(columns, oldIndex, newIndex);
    setColumns(reordered);

    startTransition(async () => {
      const result = await reorderColumns(reordered.map((column) => column.id));
      if (!result.success) {
        setColumns(previous);
        toast.error("Não foi possível reordenar", { description: result.error });
      }
    });
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={addColumn}
        className="grid gap-3 rounded-xl border bg-muted/35 p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-end"
      >
        <div className="space-y-2">
          <Label htmlFor="nova-cor">Cor</Label>
          <label
            className="relative block size-10 cursor-pointer overflow-hidden rounded-lg border"
            style={{ backgroundColor: newColor }}
          >
            <span className="sr-only">Cor da nova coluna</span>
            <input
              id="nova-cor"
              type="color"
              value={newColor}
              onChange={(event) => setNewColor(event.target.value)}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
            />
          </label>
        </div>
        <div className="space-y-2">
          <Label htmlFor="nova-coluna">Nova coluna</Label>
          <Input
            id="nova-coluna"
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            placeholder="Ex.: Em revisão"
            minLength={2}
            required
          />
        </div>
        <Button type="submit" disabled={pending || newName.trim().length < 2}>
          {pending ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Plus className="size-4" aria-hidden="true" />
          )}
          Adicionar
        </Button>
      </form>

      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <SortableContext
          items={columns.map((column) => column.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-3">
            {columns.map((column) => (
              <SortableColumn
                key={column.id}
                column={column}
                onDeleted={(id) =>
                  setColumns((items) => items.filter((item) => item.id !== id))
                }
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
