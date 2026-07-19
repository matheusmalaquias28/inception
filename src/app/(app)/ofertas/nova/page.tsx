import { ArrowLeft, Sparkles } from "lucide-react";
import Link from "next/link";

import { OfferForm } from "@/components/offers/offer-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getKanbanColumns, getProfiles } from "@/lib/data/offers";

export default async function NewOfferPage() {
  const [columns, profiles] = await Promise.all([
    getKanbanColumns(),
    getProfiles(),
  ]);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:py-8">
      <Button variant="ghost" size="sm" className="-ml-2" asChild>
        <Link href="/ofertas">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Voltar para ofertas
        </Link>
      </Button>

      <header className="mt-6">
        <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
          <Sparkles className="size-5" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-[-0.035em]">
          Criar nova oferta
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
          Registre o ponto de partida. Os 21 elementos MVT serão criados
          automaticamente para a próxima fase.
        </p>
      </header>

      <Card className="mt-7">
        <CardHeader>
          <CardTitle>Informações iniciais</CardTitle>
        </CardHeader>
        <CardContent>
          <OfferForm columns={columns} profiles={profiles} />
        </CardContent>
      </Card>
    </div>
  );
}
