import { PackageOpen, Plus, Search } from "lucide-react";
import Link from "next/link";

import { OfferActions } from "@/components/offers/offer-actions";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getOffers } from "@/lib/data/offers";
import { cn } from "@/lib/utils";

type OffersPageProps = {
  searchParams: Promise<{ busca?: string; fase?: string }>;
};

export default async function OffersPage({ searchParams }: OffersPageProps) {
  const [{ busca = "", fase = "todas" }, offers] = await Promise.all([
    searchParams,
    getOffers(),
  ]);
  const normalizedSearch = busca.trim().toLocaleLowerCase("pt-BR");
  const filteredOffers = offers.filter((offer) => {
    const matchesPhase = fase === "todas" || offer.fase === fase;
    const searchable = [offer.nome, offer.nicho, offer.subnicho]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase("pt-BR");
    return matchesPhase && searchable.includes(normalizedSearch);
  });

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">Portfólio de ofertas</p>
          <h1 className="mt-1 text-3xl font-bold tracking-[-0.035em]">Ofertas</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {offers.length} {offers.length === 1 ? "oferta centralizada" : "ofertas centralizadas"}
          </p>
        </div>
        <Button asChild>
          <Link href="/ofertas/nova">
            <Plus className="size-4" aria-hidden="true" />
            Nova oferta
          </Link>
        </Button>
      </header>

      <section className="mt-7 rounded-xl border bg-card">
        <div className="flex flex-col gap-4 border-b p-4 lg:flex-row lg:items-center lg:justify-between">
          <form className="relative w-full max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              name="busca"
              defaultValue={busca}
              placeholder="Buscar por nome, nicho ou subnicho"
              className="pl-9"
            />
            {fase !== "todas" ? (
              <input type="hidden" name="fase" value={fase} />
            ) : null}
          </form>
          <div className="flex flex-wrap gap-2">
            {[
              ["todas", "Todas"],
              ["concepcao", "Concepção"],
              ["esteira", "Esteira"],
            ].map(([value, label]) => (
              <Button
                key={value}
                variant={fase === value ? "secondary" : "ghost"}
                size="sm"
                asChild
              >
                <Link
                  href={{
                    pathname: "/ofertas",
                    query: {
                      ...(busca ? { busca } : {}),
                      ...(value !== "todas" ? { fase: value } : {}),
                    },
                  }}
                >
                  {label}
                </Link>
              </Button>
            ))}
          </div>
        </div>

        {filteredOffers.length ? (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Oferta</TableHead>
                  <TableHead>Fase</TableHead>
                  <TableHead>Etapa</TableHead>
                  <TableHead className="min-w-44">Completude</TableHead>
                  <TableHead>Responsável</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Ações</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOffers.map((offer) => {
                  const initials = offer.profiles?.nome
                    .split(" ")
                    .map((part) => part[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <TableRow key={offer.id}>
                      <TableCell>
                        <Link
                          href={`/ofertas/${offer.id}`}
                          className="font-semibold hover:text-primary"
                        >
                          {offer.nome}
                        </Link>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {[offer.nicho, offer.subnicho].filter(Boolean).join(" · ") ||
                            "Nicho não definido"}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {offer.fase === "concepcao" ? "Concepção" : "Esteira"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-2 text-sm">
                          <span
                            className="size-2 rounded-full"
                            style={{
                              backgroundColor:
                                offer.kanban_columns?.cor ?? "#a1a1aa",
                            }}
                          />
                          {offer.kanban_columns?.nome ?? "Sem etapa"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Progress
                            value={offer.score_completude}
                            className="h-1.5"
                          />
                          <span
                            className={cn(
                              "w-9 text-right text-xs font-semibold",
                              offer.score_completude === 100
                                ? "text-success"
                                : "text-muted-foreground",
                            )}
                          >
                            {offer.score_completude}%
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {offer.profiles ? (
                          <div className="flex items-center gap-2">
                            <Avatar className="size-7">
                              <AvatarFallback className="text-[10px]">
                                {initials}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-sm">{offer.profiles.nome}</span>
                          </div>
                        ) : (
                          <span className="text-sm text-muted-foreground">
                            Não atribuído
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <OfferActions id={offer.id} name={offer.nome} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="flex min-h-80 flex-col items-center justify-center px-6 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
              <PackageOpen className="size-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-semibold">
              {offers.length ? "Nenhuma oferta encontrada" : "Nenhuma oferta ainda"}
            </h2>
            <p className="mt-1 max-w-sm text-sm leading-6 text-muted-foreground">
              {offers.length
                ? "Ajuste a busca ou os filtros para encontrar outra oferta."
                : "Crie a primeira oferta para iniciar o ciclo de concepção MVT."}
            </p>
            {!offers.length ? (
              <Button className="mt-5" asChild>
                <Link href="/ofertas/nova">
                  <Plus className="size-4" aria-hidden="true" />
                  Criar primeira oferta
                </Link>
              </Button>
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}
