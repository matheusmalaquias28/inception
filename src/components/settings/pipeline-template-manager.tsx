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
  createTaskTemplate,
  deleteTaskTemplate,
  reorderTaskTemplates,
  updateTaskTemplate,
} from "@/app/(app)/configuracoes/pipeline-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PipelineTaskTemplate } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";

function SortableTemplateTask({
  task,
  onDeleted,
}: {
  task: PipelineTaskTemplate;
  onDeleted: (id: string) => void;
}) {
  const [title, setTitle] = useState(task.titulo);
  const [description, setDescription] = useState(task.descricao ?? "");
  const [pending, startTransition] = useTransition();
  const {
    attributes,
    isDragging,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: task.id });
  const changed =
    title.trim() !== task.titulo || description.trim() !== (task.descricao ?? "");

  function save() {
    startTransition(async () => {
      const result = await updateTaskTemplate(task.id, {
        titulo: title,
        descricao: description,
      });
      if (!result.success) {
        toast.error("Não foi possível atualizar", { description: result.error });
        return;
      }
      toast.success("Tarefa padrão atualizada");
    });
  }

  function remove() {
    startTransition(async () => {
      const result = await deleteTaskTemplate(task.id);
      if (!result.success) {
        toast.error("Não foi possível remover", { description: result.error });
        return;
      }
      onDeleted(task.id);
      toast.success("Tarefa removida do template");
    });
  }

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "grid gap-3 rounded-xl border bg-card p-3 sm:grid-cols-[auto_auto_minmax(0,1fr)_auto_auto] sm:items-center",
        isDragging && "z-20 opacity-60 shadow-xl",
      )}
    >
      <button
        type="button"
        className="cursor-grab rounded-lg p-2 text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Reordenar ${task.titulo}`}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" aria-hidden="true" />
      </button>
      <span className="grid size-7 place-items-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
        {task.posicao}
      </span>
      <div className="grid gap-2 lg:grid-cols-2">
        <Input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          aria-label="Título da tarefa padrão"
        />
        <Input
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Descrição opcional"
          aria-label="Descrição da tarefa padrão"
        />
      </div>
      <Button
        variant="outline"
        size="icon"
        disabled={!changed || pending}
        onClick={save}
        aria-label={`Salvar ${task.titulo}`}
      >
        {pending ? (
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Save className="size-4" aria-hidden="true" />
        )}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="text-muted-foreground hover:text-destructive"
        disabled={pending}
        onClick={remove}
        aria-label={`Remover ${task.titulo}`}
      >
        <Trash2 className="size-4" aria-hidden="true" />
      </Button>
    </div>
  );
}

export function PipelineTemplateManager({
  initialTasks,
}: {
  initialTasks: PipelineTaskTemplate[];
}) {
  const [tasks, setTasks] = useState(initialTasks);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [pending, startTransition] = useTransition();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );

  function addTask(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await createTaskTemplate({
        titulo: title,
        descricao: description,
      });
      if (!result.success || !result.id) {
        toast.error("Não foi possível adicionar", { description: result.error });
        return;
      }
      const now = new Date().toISOString();
      setTasks((items) => [
        ...items,
        {
          id: result.id!,
          titulo: title.trim(),
          descricao: description.trim() || null,
          posicao: items.length + 1,
          created_at: now,
          updated_at: now,
        },
      ]);
      setTitle("");
      setDescription("");
      toast.success("Tarefa adicionada ao template");
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    if (!event.over || event.active.id === event.over.id) return;
    const oldIndex = tasks.findIndex((task) => task.id === event.active.id);
    const newIndex = tasks.findIndex((task) => task.id === event.over?.id);
    const previous = tasks;
    const reordered = arrayMove(tasks, oldIndex, newIndex).map((task, index) => ({
      ...task,
      posicao: index + 1,
    }));
    setTasks(reordered);

    startTransition(async () => {
      const result = await reorderTaskTemplates(
        reordered.map((task) => task.id),
      );
      if (!result.success) {
        setTasks(previous);
        toast.error("Não foi possível reordenar", { description: result.error });
      }
    });
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={addTask}
        className="grid gap-3 rounded-xl border bg-muted/35 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end"
      >
        <div className="space-y-2">
          <Label htmlFor="template-title">Nova tarefa padrão</Label>
          <Input
            id="template-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Ex.: Revisar checkout"
            minLength={2}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="template-description">Descrição</Label>
          <Input
            id="template-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Opcional"
          />
        </div>
        <Button type="submit" disabled={pending || title.trim().length < 2}>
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
          items={tasks.map((task) => task.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-3">
            {tasks.map((task) => (
              <SortableTemplateTask
                key={task.id}
                task={task}
                onDeleted={(id) =>
                  setTasks((items) => items.filter((item) => item.id !== id))
                }
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
