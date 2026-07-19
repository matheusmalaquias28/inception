import { Columns3, Plus } from "lucide-react";
import Link from "next/link";

import { KanbanBoard } from "@/components/kanban/kanban-board";
import { Button } from "@/components/ui/button";
import { getKanbanColumns, getOffers } from "@/lib/data/offers";

export default async function KanbanPage() {
  const [columns, offers] = await Promise.all([
    getKanbanColumns(),
    getOffers(),
  ]);

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <header className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-primary">
            <Columns3 className="size-4" aria-hidden="true" />
            Pipeline visual
          </div>
          <h1 className="mt-2 text-3xl font-bold tracking-[-0.035em]">Kanban</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Arraste as ofertas entre as etapas para atualizar todo o pipeline.
          </p>
        </div>
        <Button asChild>
          <Link href="/ofertas/nova">
            <Plus className="size-4" aria-hidden="true" />
            Nova oferta
          </Link>
        </Button>
      </header>

      <KanbanBoard
        key={offers.map((offer) => `${offer.id}:${offer.updated_at}`).join("|")}
        initialColumns={columns}
        initialOffers={offers}
      />
    </div>
  );
}
