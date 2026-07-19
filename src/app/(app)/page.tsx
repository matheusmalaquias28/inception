import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  ArrowUpRight,
  CalendarCheck2,
  CircleAlert,
  FolderKanban,
  PackageOpen,
  Plus,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { getOffers } from "@/lib/data/offers";
import { hasSupabaseEnv } from "@/lib/supabase/config";

export default async function DashboardPage() {
  const offers = await getOffers();
  const today = format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR });
  const configured = hasSupabaseEnv();
  const metrics = [
    { label: "Total de ofertas", value: offers.length, icon: PackageOpen },
    {
      label: "Em concepção",
      value: offers.filter((offer) => offer.fase === "concepcao").length,
      icon: Sparkles,
    },
    {
      label: "Na esteira",
      value: offers.filter((offer) => offer.fase === "esteira").length,
      icon: FolderKanban,
    },
    { label: "Tarefas atrasadas", value: 0, icon: CircleAlert },
  ];

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1 text-sm font-medium capitalize text-muted-foreground">
            {today}
          </p>
          <h1 className="text-3xl font-bold tracking-[-0.035em]">
            Visão da operação
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Prioridades, gargalos e ritmo das ofertas em um só lugar.
          </p>
        </div>
        <Button asChild>
          <Link href="/ofertas/nova">
            <Plus className="size-4" aria-hidden="true" />
            Criar oferta
          </Link>
        </Button>
      </header>

      {!configured ? (
        <div className="mt-7 flex flex-col gap-3 rounded-xl border border-primary/20 bg-primary/[0.055] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <Sparkles className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold">Fundação pronta para conectar</p>
              <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                Adicione as credenciais do Supabase ao .env.local para ativar
                autenticação e dados reais.
              </p>
            </div>
          </div>
          <Badge variant="secondary" className="w-fit">
            Modo demonstração
          </Badge>
        </div>
      ) : null}

      <section
        aria-label="Métricas principais"
        className="mt-7 grid overflow-hidden rounded-xl border bg-card sm:grid-cols-2 xl:grid-cols-4"
      >
        {metrics.map((metric, index) => {
          const Icon = metric.icon;
          return (
            <div
              key={metric.label}
              className={`p-5 ${index > 0 ? "border-t sm:border-t-0 sm:border-l" : ""} ${index === 2 ? "sm:border-l-0 xl:border-l" : ""}`}
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">{metric.label}</p>
                <Icon
                  className="size-4 text-muted-foreground/70"
                  aria-hidden="true"
                />
              </div>
              <p className="mt-4 text-3xl font-semibold tracking-tight">
                {metric.value}
              </p>
            </div>
          );
        })}
      </section>

      <div className="mt-7 grid gap-7 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.55fr)]">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <CardTitle>Tarefas de hoje</CardTitle>
              <CardDescription className="mt-1">
                Compromissos previstos para a equipe
              </CardDescription>
            </div>
            <Badge variant="outline">0 tarefas</Badge>
          </CardHeader>
          <CardContent>
            <div className="flex min-h-64 flex-col items-center justify-center px-4 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
                <CalendarCheck2 className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-sm font-semibold">
                O dia começa sem pendências
              </h2>
              <p className="mt-1 max-w-sm text-sm leading-6 text-muted-foreground">
                Quando as ofertas entrarem na esteira, as tarefas previstas para
                hoje aparecerão aqui.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Próximos passos</CardTitle>
            <CardDescription>
              Prepare a base para a primeira oferta
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-1">
            {[
              ["Conectar Supabase", configured],
              ["Cadastrar membros", false],
              ["Criar primeira oferta", offers.length > 0],
            ].map(([label, done], index) => (
              <div key={String(label)}>
                {index > 0 ? <Separator /> : null}
                <div className="flex items-center gap-3 py-3">
                  <span
                    className={`grid size-6 place-items-center rounded-full text-xs font-bold ${
                      done
                        ? "bg-success/15 text-success"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {done ? "✓" : index + 1}
                  </span>
                  <span className="flex-1 text-sm font-medium">
                    {String(label)}
                  </span>
                  <ArrowUpRight
                    className="size-4 text-muted-foreground/60"
                    aria-hidden="true"
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-7">
        <CardHeader className="flex flex-row items-start justify-between">
          <div>
            <CardTitle>Ofertas recentes</CardTitle>
            <CardDescription className="mt-1">
              Acompanhe score, fase e próxima ação
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/ofertas">
              Ver todas
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {offers.length ? (
            <div>
              {offers.slice(0, 4).map((offer, index) => (
                <div key={offer.id}>
                  {index > 0 ? <Separator /> : null}
                  <Link
                    href={`/ofertas/${offer.id}`}
                    className="flex items-center gap-4 rounded-lg py-3 transition-colors hover:bg-muted/50"
                  >
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor:
                          offer.kanban_columns?.cor ?? "#a1a1aa",
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">
                        {offer.nome}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {offer.kanban_columns?.nome ?? "Sem etapa"} ·{" "}
                        {offer.profiles?.nome ?? "Não atribuído"}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-muted-foreground">
                      {offer.score_completude}%
                    </span>
                    <ArrowUpRight
                      className="size-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex min-h-40 flex-col items-center justify-center rounded-lg border border-dashed px-4 text-center">
              <PackageOpen
                className="size-5 text-muted-foreground"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm font-semibold">Nenhuma oferta ainda</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Crie a primeira oferta para iniciar o ciclo MVT.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
