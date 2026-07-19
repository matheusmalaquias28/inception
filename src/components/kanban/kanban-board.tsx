"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  type DragEndEvent,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Settings2, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { moveOffer } from "@/app/(app)/ofertas/actions";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type {
  KanbanColumn,
  OfferWithRelations,
} from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

function OfferCard({ offer }: { offer: OfferWithRelations }) {
  const {
    attributes,
    isDragging,
    listeners,
    setNodeRef,
    transform,
  } = useDraggable({
    id: offer.id,
    data: { columnId: offer.kanban_column_id },
  });
  const initials = offer.profiles?.nome
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <article
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={cn(
        "rounded-xl border bg-card p-4 shadow-sm transition-[box-shadow,opacity] duration-150",
        isDragging && "z-50 opacity-60 shadow-xl",
      )}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          className="-ml-1 mt-0.5 cursor-grab rounded p-1 text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
          aria-label={`Mover ${offer.nome}`}
          {...listeners}
          {...attributes}
        >
          <GripVertical className="size-4" aria-hidden="true" />
        </button>
        <Link
          href={`/ofertas/${offer.id}`}
          className="min-w-0 flex-1 font-semibold leading-5 hover:text-primary"
        >
          {offer.nome}
        </Link>
      </div>

      <p className="mt-3 truncate text-xs text-muted-foreground">
        {[offer.nicho, offer.subnicho].filter(Boolean).join(" · ") ||
          "Nicho não definido"}
      </p>

      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between text-[11px]">
          <span className="text-muted-foreground">Completude</span>
          <span className="font-semibold">{offer.score_completude}%</span>
        </div>
        <Progress value={offer.score_completude} className="h-1.5" />
      </div>

      <div className="mt-4 flex items-center justify-between border-t pt-3">
        <Badge variant="outline" className="font-normal">
          {offer.fase === "concepcao" ? "Concepção" : "Esteira"}
        </Badge>
        {offer.profiles ? (
          <Avatar className="size-7">
            <AvatarFallback className="text-[10px]">{initials}</AvatarFallback>
          </Avatar>
        ) : (
          <span
            className="grid size-7 place-items-center rounded-full bg-muted text-muted-foreground"
            title="Sem responsável"
          >
            <UserRound className="size-3.5" aria-hidden="true" />
          </span>
        )}
      </div>
    </article>
  );
}

function KanbanLane({
  column,
  offers,
}: {
  column: KanbanColumn;
  offers: OfferWithRelations[];
}) {
  const { isOver, setNodeRef } = useDroppable({ id: column.id });

  return (
    <section className="flex w-[310px] shrink-0 flex-col">
      <header className="mb-3 flex items-center justify-between px-1">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="size-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: column.cor }}
          />
          <h2 className="truncate text-sm font-semibold">{column.nome}</h2>
          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
            {offers.length}
          </span>
        </div>
      </header>
      <div
        ref={setNodeRef}
        className={cn(
          "min-h-[calc(100vh-15rem)] space-y-3 rounded-xl border border-dashed bg-muted/35 p-2.5 transition-colors",
          isOver && "border-primary/50 bg-primary/[0.055]",
        )}
      >
        {offers.map((offer) => (
          <OfferCard key={offer.id} offer={offer} />
        ))}
        {!offers.length ? (
          <div className="grid min-h-28 place-items-center rounded-lg px-5 text-center text-xs leading-5 text-muted-foreground">
            Arraste uma oferta para esta etapa
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function KanbanBoard({
  initialColumns,
  initialOffers,
}: {
  initialColumns: KanbanColumn[];
  initialOffers: OfferWithRelations[];
}) {
  const router = useRouter();
  const [offers, setOffers] = useState(initialOffers);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor),
  );

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("kanban-offers")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "offers" },
        () => router.refresh(),
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [router]);

  const offersByColumn = useMemo(
    () =>
      new Map(
        initialColumns.map((column) => [
          column.id,
          offers.filter((offer) => offer.kanban_column_id === column.id),
        ]),
      ),
    [initialColumns, offers],
  );

  async function handleDragEnd(event: DragEndEvent) {
    const offerId = String(event.active.id);
    const targetColumnId = event.over ? String(event.over.id) : null;
    if (!targetColumnId) return;

    const current = offers.find((offer) => offer.id === offerId);
    if (!current || current.kanban_column_id === targetColumnId) return;

    const previousOffers = offers;
    setOffers((items) =>
      items.map((offer) =>
        offer.id === offerId
          ? {
              ...offer,
              kanban_column_id: targetColumnId,
              kanban_columns:
                initialColumns.find((column) => column.id === targetColumnId) ??
                null,
            }
          : offer,
      ),
    );

    const result = await moveOffer(offerId, targetColumnId);
    if (!result.success) {
      setOffers(previousOffers);
      toast.error("Não foi possível mover a oferta", {
        description: result.error,
      });
      return;
    }

    toast.success(`Oferta movida para ${
      initialColumns.find((column) => column.id === targetColumnId)?.nome
    }`);
  }

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="flex gap-4 overflow-x-auto pb-5">
        {initialColumns.map((column) => (
          <KanbanLane
            key={column.id}
            column={column}
            offers={offersByColumn.get(column.id) ?? []}
          />
        ))}
        <div className="flex w-56 shrink-0 items-start justify-center rounded-xl border border-dashed p-5">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/configuracoes">
              <Settings2 className="size-4" aria-hidden="true" />
              Gerenciar colunas
            </Link>
          </Button>
        </div>
      </div>
    </DndContext>
  );
}
