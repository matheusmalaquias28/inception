"use client";

import { useMutation } from "@tanstack/react-query";
import {
  Check,
  CheckCircle2,
  Circle,
  CircleDashed,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { AttachmentManager } from "@/components/files/attachment-manager";
import { RichTextEditor } from "@/components/offers/rich-text-editor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { OfferElement } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/client";
import {
  elementLabels,
  hasRichTextContent,
  pillarInfo,
} from "@/lib/mvt";
import { cn } from "@/lib/utils";

const statusInfo = {
  vazio: { label: "Vazio", icon: CircleDashed },
  preenchido: { label: "Preenchido", icon: Circle },
  validado: { label: "Validado", icon: CheckCircle2 },
} as const;

export function PillarEditor({
  pillar,
  elements,
  onElementChange,
}: {
  pillar: 1 | 2 | 3;
  elements: OfferElement[];
  onElementChange: (element: OfferElement) => void;
}) {
  const pillarElements = useMemo(
    () =>
      elements
        .filter((element) => element.pilar === pillar)
        .sort((a, b) => a.posicao - b.posicao),
    [elements, pillar],
  );
  const [selectedId, setSelectedId] = useState(pillarElements[0]?.id ?? "");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSave = useRef<
    Pick<OfferElement, "id" | "conteudo" | "status"> | null
  >(null);
  const supabase = useMemo(() => createClient(), []);
  const [isDebouncing, setIsDebouncing] = useState(false);
  const selected =
    pillarElements.find((element) => element.id === selectedId) ??
    pillarElements[0];
  const validatedCount = pillarElements.filter(
    (element) => element.status === "validado",
  ).length;
  const progress = pillarElements.length
    ? Math.round((validatedCount / pillarElements.length) * 100)
    : 0;

  const mutation = useMutation({
    mutationFn: async ({
      id,
      conteudo,
      status,
    }: Pick<OfferElement, "id" | "conteudo" | "status">) => {
      const { data, error } = await supabase
        .from("offer_elements")
        .update({ conteudo, status })
        .eq("id", id)
        .select("*")
        .single();

      if (error) throw error;
      return data;
    },
    onError: (error) => {
      toast.error("Não foi possível salvar o elemento", {
        description: error.message,
      });
    },
  });

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      if (pendingSave.current) {
        const payload = pendingSave.current;
        void supabase
          .from("offer_elements")
          .update({ conteudo: payload.conteudo, status: payload.status })
          .eq("id", payload.id);
      }
    };
  }, [supabase]);

  if (!selected) return null;

  function updateContent(content: string) {
    const status = hasRichTextContent(content) ? "preenchido" : "vazio";
    const optimistic = { ...selected, conteudo: content, status } as OfferElement;
    onElementChange(optimistic);

    if (saveTimer.current) clearTimeout(saveTimer.current);
    pendingSave.current = { id: selected.id, conteudo: content, status };
    setIsDebouncing(true);
    saveTimer.current = setTimeout(() => {
      const payload = pendingSave.current;
      pendingSave.current = null;
      setIsDebouncing(false);
      if (payload) mutation.mutate(payload);
    }, 800);
  }

  function toggleValidation() {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    pendingSave.current = null;
    setIsDebouncing(false);
    const status =
      selected.status === "validado" ? "preenchido" : "validado";
    const optimistic = { ...selected, status } as OfferElement;
    onElementChange(optimistic);
    mutation.mutate({
      id: selected.id,
      conteudo: selected.conteudo,
      status,
    });
  }

  const selectedStatus = statusInfo[selected.status];
  const SelectedStatusIcon = selectedStatus.icon;
  const info = pillarInfo[pillar];

  return (
    <section>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight">{info.title}</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
            {info.description}
          </p>
        </div>
        <div className="w-full sm:w-48">
          <div className="mb-2 flex justify-between text-xs">
            <span className="text-muted-foreground">
              {validatedCount} de {pillarElements.length}
            </span>
            <strong>{progress}%</strong>
          </div>
          <Progress value={progress} className="h-2" />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="space-y-2">
          {pillarElements.map((element) => {
            const status = statusInfo[element.status];
            const StatusIcon = status.icon;
            const active = element.id === selected.id;

            return (
              <button
                key={element.id}
                type="button"
                onClick={() => setSelectedId(element.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-primary/30 bg-primary/[0.055]"
                    : "bg-card hover:bg-muted/50",
                )}
              >
                <StatusIcon
                  className={cn(
                    "size-4 shrink-0",
                    element.status === "validado"
                      ? "text-success"
                      : element.status === "preenchido"
                        ? "text-warning"
                        : "text-muted-foreground",
                  )}
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1 truncate text-sm font-medium">
                  {elementLabels[element.chave] ?? element.chave}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {element.posicao}
                </span>
              </button>
            );
          })}
        </div>

        <div className="rounded-xl border bg-card p-4 sm:p-5">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Elemento {selected.posicao}
              </p>
              <h3 className="mt-1 text-lg font-bold">
                {elementLabels[selected.chave] ?? selected.chave}
              </h3>
            </div>
            <Badge
              variant="outline"
              className={cn(
                "w-fit gap-1.5",
                selected.status === "validado" && "border-success/30 text-success",
                selected.status === "preenchido" &&
                  "border-warning/30 text-warning",
              )}
            >
              <SelectedStatusIcon className="size-3.5" aria-hidden="true" />
              {selectedStatus.label}
            </Badge>
          </div>

          <RichTextEditor
            key={selected.id}
            content={selected.conteudo}
            onChange={updateContent}
          />

          <div className="mt-4 rounded-xl bg-muted/35 p-3">
            <p className="mb-2 text-xs font-semibold text-muted-foreground">
              Anexos deste elemento
            </p>
            <AttachmentManager
              key={selected.id}
              offerId={selected.offer_id}
              elementId={selected.id}
              compact
            />
          </div>

          <div className="mt-4 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p
              className="flex items-center gap-2 text-xs text-muted-foreground"
              aria-live="polite"
            >
              {mutation.isPending || isDebouncing ? (
                <>
                  <LoaderCircle
                    className="size-3.5 animate-spin"
                    aria-hidden="true"
                  />
                  Salvando...
                </>
              ) : (
                <>
                  <Check className="size-3.5 text-success" aria-hidden="true" />
                  Alterações salvas automaticamente
                </>
              )}
            </p>
            <Button
              type="button"
              variant={selected.status === "validado" ? "outline" : "default"}
              disabled={
                !hasRichTextContent(selected.conteudo) || mutation.isPending
              }
              onClick={toggleValidation}
            >
              <ShieldCheck className="size-4" aria-hidden="true" />
              {selected.status === "validado"
                ? "Remover validação"
                : "Marcar como validado"}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
