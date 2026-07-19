"use client";

import {
  CalendarClock,
  CheckCircle2,
  CircleAlert,
  LoaderCircle,
  LockKeyhole,
  Rocket,
  Save,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import {
  startOfferPipeline,
  updatePipelineTask,
} from "@/app/(app)/ofertas/[id]/pipeline-actions";
import { AttachmentManager } from "@/components/files/attachment-manager";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type {
  PipelineTaskWithProfile,
  Profile,
} from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";

const statusOptions = [
  { value: "a_fazer" as const, label: "A fazer" },
  { value: "em_andamento" as const, label: "Em andamento" },
  { value: "concluida" as const, label: "Concluída" },
  { value: "bloqueada" as const, label: "Bloqueada" },
];

function isOverdue(task: PipelineTaskWithProfile) {
  if (!task.data_prevista || task.status === "concluida") return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(`${task.data_prevista}T00:00:00`) < today;
}

function TaskEditor({
  task,
  profiles,
}: {
  task: PipelineTaskWithProfile;
  profiles: Profile[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState(task.titulo);
  const [description, setDescription] = useState(task.descricao ?? "");
  const [responsibleId, setResponsibleId] = useState(
    task.responsavel_id ?? "sem-responsavel",
  );
  const [status, setStatus] = useState(task.status);
  const [dueDate, setDueDate] = useState(task.data_prevista ?? "");
  const [pending, startTransition] = useTransition();
  const overdue = isOverdue({ ...task, status, data_prevista: dueDate || null });

  function save() {
    startTransition(async () => {
      const result = await updatePipelineTask(task.id, task.offer_id, {
        titulo: title,
        descricao: description,
        responsavelId:
          responsibleId === "sem-responsavel" ? null : responsibleId,
        status,
        dataPrevista: dueDate || null,
      });
      if (!result.success) {
        toast.error("Não foi possível salvar a tarefa", {
          description: result.error,
        });
        return;
      }
      toast.success("Tarefa atualizada");
      router.refresh();
    });
  }

  return (
    <Card
      className={cn(
        overdue && "ring-1 ring-destructive/35",
        status === "concluida" && "bg-success/[0.035]",
      )}
    >
      <CardContent>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
          <span
            className={cn(
              "grid size-8 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold text-muted-foreground",
              status === "concluida" && "bg-success/15 text-success",
              status === "bloqueada" && "bg-destructive/10 text-destructive",
            )}
          >
            {status === "concluida" ? "✓" : task.posicao}
          </span>
          <div className="min-w-0 flex-1 space-y-4">
            <div className="grid gap-4 xl:grid-cols-[minmax(220px,1fr)_190px_190px_170px]">
              <div className="space-y-2">
                <Label htmlFor={`task-title-${task.id}`}>Tarefa</Label>
                <Input
                  id={`task-title-${task.id}`}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={status}
                  onValueChange={(value) =>
                    setStatus(
                      value as
                        | "a_fazer"
                        | "em_andamento"
                        | "concluida"
                        | "bloqueada",
                    )
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Responsável</Label>
                <Select
                  value={responsibleId}
                  onValueChange={setResponsibleId}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sem-responsavel">
                      Sem responsável
                    </SelectItem>
                    {profiles.map((profile) => (
                      <SelectItem key={profile.id} value={profile.id}>
                        {profile.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor={`task-date-${task.id}`}>Data prevista</Label>
                <Input
                  id={`task-date-${task.id}`}
                  type="date"
                  value={dueDate}
                  onChange={(event) => setDueDate(event.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor={`task-description-${task.id}`}>Descrição</Label>
              <Textarea
                id={`task-description-${task.id}`}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={2}
                placeholder="Orientações, critérios ou contexto da tarefa"
              />
            </div>

            <div className="rounded-xl bg-muted/35 p-3">
              <p className="mb-2 text-xs font-semibold text-muted-foreground">
                Arquivos e links da tarefa
              </p>
              <AttachmentManager
                offerId={task.offer_id}
                taskId={task.id}
                compact
              />
            </div>

            <div className="flex flex-col gap-3 border-t pt-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-2">
                {overdue ? (
                  <Badge variant="destructive" className="gap-1.5">
                    <CircleAlert className="size-3.5" aria-hidden="true" />
                    Atrasada
                  </Badge>
                ) : null}
                {status === "bloqueada" ? (
                  <Badge variant="destructive" className="gap-1.5">
                    <LockKeyhole className="size-3.5" aria-hidden="true" />
                    Bloqueada
                  </Badge>
                ) : null}
                {status === "concluida" && task.data_conclusao ? (
                  <Badge
                    variant="outline"
                    className="gap-1.5 border-success/30 text-success"
                  >
                    <CheckCircle2 className="size-3.5" aria-hidden="true" />
                    Concluída
                  </Badge>
                ) : null}
              </div>
              <Button size="sm" disabled={pending || title.trim().length < 2} onClick={save}>
                {pending ? (
                  <LoaderCircle
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Save className="size-4" aria-hidden="true" />
                )}
                Salvar tarefa
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function PipelineWorkspace({
  offerId,
  phase,
  score,
  tasks,
  profiles,
}: {
  offerId: string;
  phase: "concepcao" | "esteira";
  score: number;
  tasks: PipelineTaskWithProfile[];
  profiles: Profile[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const completed = tasks.filter((task) => task.status === "concluida").length;
  const progress = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;
  const overdueCount = tasks.filter(isOverdue).length;

  function startPipeline() {
    startTransition(async () => {
      const result = await startOfferPipeline(offerId);
      if (!result.success) {
        toast.error("Não foi possível iniciar a esteira", {
          description: result.error,
        });
        return;
      }
      toast.success("Oferta enviada para a esteira");
      router.refresh();
    });
  }

  if (phase === "concepcao") {
    return (
      <div className="flex min-h-96 flex-col items-center justify-center rounded-xl border border-dashed bg-card/50 px-6 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Rocket className="size-5" aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-semibold">Pronta para produzir?</h2>
        <p className="mt-1 max-w-md text-sm leading-6 text-muted-foreground">
          Ao enviar para a esteira, as tarefas do template atual serão copiadas
          automaticamente para esta oferta.
        </p>
        <Button
          className="mt-5"
          disabled={score !== 100 || pending}
          onClick={startPipeline}
        >
          {pending ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Rocket className="size-4" aria-hidden="true" />
          )}
          Enviar para a esteira
        </Button>
        {score !== 100 ? (
          <p className="mt-2 text-xs text-muted-foreground">
            Valide os 21 elementos MVT para liberar.
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 grid gap-4 rounded-xl border bg-card p-5 md:grid-cols-[1fr_auto_auto] md:items-center">
        <div>
          <div className="flex items-center gap-2">
            <CalendarClock className="size-4 text-primary" aria-hidden="true" />
            <h2 className="font-semibold">Progresso da esteira</h2>
          </div>
          <Progress value={progress} className="mt-3 h-2" />
        </div>
        <div className="text-sm">
          <strong className="text-lg">{completed}/{tasks.length}</strong>
          <p className="text-xs text-muted-foreground">concluídas</p>
        </div>
        <div className="text-sm">
          <strong className={cn("text-lg", overdueCount > 0 && "text-destructive")}>
            {overdueCount}
          </strong>
          <p className="text-xs text-muted-foreground">atrasadas</p>
        </div>
      </div>

      <div className="space-y-4">
        {tasks.map((task) => (
          <TaskEditor key={task.id} task={task} profiles={profiles} />
        ))}
      </div>
    </div>
  );
}
