import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { OfferActions } from "@/components/offers/offer-actions";
import { OfferWorkspace } from "@/components/offers/offer-workspace";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getKanbanColumns,
  getOffer,
  getOfferElements,
  getProfiles,
} from "@/lib/data/offers";
import {
  getOfferAttachments,
  getOfferModeling,
  getSwipeReferences,
} from "@/lib/data/modeling";
import { getOfferPipelineTasks } from "@/lib/data/pipeline";

type OfferPageProps = {
  params: Promise<{ id: string }>;
};

export default async function OfferPage({ params }: OfferPageProps) {
  const { id } = await params;
  const [
    offer,
    columns,
    profiles,
    elements,
    modeling,
    swipeReferences,
    attachments,
    pipelineTasks,
  ] = await Promise.all([
    getOffer(id),
    getKanbanColumns(),
    getProfiles(),
    getOfferElements(id),
    getOfferModeling(id),
    getSwipeReferences(),
    getOfferAttachments(id),
    getOfferPipelineTasks(id),
  ]);

  if (!offer) notFound();

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" className="-ml-2" asChild>
          <Link href="/ofertas">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Voltar para ofertas
          </Link>
        </Button>
        <OfferActions
          id={offer.id}
          name={offer.nome}
          redirectAfterDelete
        />
      </div>

      <header className="mt-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">
            {offer.fase === "concepcao" ? "Em concepção" : "Na esteira"}
          </Badge>
          <Badge variant="outline">
            {offer.kanban_columns?.nome ?? "Sem etapa"}
          </Badge>
        </div>
        <h1 className="mt-4 text-3xl font-bold tracking-[-0.035em] sm:text-4xl">
          {offer.nome}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {[offer.nicho, offer.subnicho].filter(Boolean).join(" · ") ||
            "Nicho ainda não definido"}
        </p>
      </header>

      <OfferWorkspace
        offer={offer}
        columns={columns}
        profiles={profiles}
        initialElements={elements}
        modelingReferences={modeling.references}
        modelingChanges={modeling.changes}
        swipeReferences={swipeReferences}
        attachments={attachments}
        pipelineTasks={pipelineTasks}
      />
    </div>
  );
}
