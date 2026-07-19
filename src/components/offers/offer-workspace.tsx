"use client";

import {
  CheckCircle2,
  CircleAlert,
  FileArchive,
  GitCompareArrows,
  History,
  Rocket,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { startOfferPipeline } from "@/app/(app)/ofertas/[id]/pipeline-actions";
import { AttachmentManager } from "@/components/files/attachment-manager";
import { ModelingWorkspace } from "@/components/modeling/modeling-workspace";
import { OfferForm } from "@/components/offers/offer-form";
import { PillarEditor } from "@/components/offers/pillar-editor";
import { PipelineWorkspace } from "@/components/pipeline/pipeline-workspace";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import type {
  KanbanColumn,
  Attachment,
  ModelingChange,
  ModelingReference,
  OfferElement,
  OfferWithRelations,
  Profile,
  PipelineTaskWithProfile,
} from "@/lib/supabase/database.types";
import {
  elementLabels,
  getCompletionScore,
  getMissingElements,
  pillarInfo,
} from "@/lib/mvt";

function FutureModule({
  icon: Icon,
  title,
  description,
  phase,
}: {
  icon: typeof GitCompareArrows;
  title: string;
  description: string;
  phase: string;
}) {
  return (
    <div className="flex min-h-96 flex-col items-center justify-center rounded-xl border border-dashed bg-card/50 px-6 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <Badge variant="secondary" className="mt-4">
        {phase}
      </Badge>
      <h2 className="mt-3 font-semibold">{title}</h2>
      <p className="mt-1 max-w-md text-sm leading-6 text-muted-foreground">
        {description}
      </p>
    </div>
  );
}

export function OfferWorkspace({
  offer,
  columns,
  profiles,
  initialElements,
  modelingReferences,
  modelingChanges,
  swipeReferences,
  attachments,
  pipelineTasks,
}: {
  offer: OfferWithRelations;
  columns: KanbanColumn[];
  profiles: Profile[];
  initialElements: OfferElement[];
  modelingReferences: ModelingReference[];
  modelingChanges: ModelingChange[];
  swipeReferences: ModelingReference[];
  attachments: Attachment[];
  pipelineTasks: PipelineTaskWithProfile[];
}) {
  const router = useRouter();
  const [elements, setElements] = useState(initialElements);
  const [startingPipeline, startPipelineTransition] = useTransition();
  const score = getCompletionScore(elements);
  const missing = getMissingElements(elements);

  function updateElement(updated: OfferElement) {
    setElements((items) =>
      items.map((element) => (element.id === updated.id ? updated : element)),
    );
  }

  function startPipeline() {
    startPipelineTransition(async () => {
      const result = await startOfferPipeline(offer.id);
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

  return (
    <Tabs defaultValue="visao-geral" className="mt-7">
      <div className="-mx-4 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <TabsList className="h-auto min-w-max justify-start p-1">
          <TabsTrigger value="visao-geral">Visão geral</TabsTrigger>
          <TabsTrigger value="modelagem">Modelagem</TabsTrigger>
          <TabsTrigger value="pilar-1">Pilar 1</TabsTrigger>
          <TabsTrigger value="pilar-2">Pilar 2</TabsTrigger>
          <TabsTrigger value="pilar-3">Pilar 3</TabsTrigger>
          <TabsTrigger value="esteira">Esteira</TabsTrigger>
          <TabsTrigger value="arquivos">Arquivos & Links</TabsTrigger>
          <TabsTrigger value="atividade">Atividade</TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="visao-geral" className="mt-6 space-y-6">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.7fr)]">
          <Card>
            <CardHeader>
              <CardTitle>Completude MVT</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-end justify-between">
                <div>
                  <strong className="text-4xl tracking-tight">{score}%</strong>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {21 - missing.length} dos 21 elementos validados
                  </p>
                </div>
                <Badge
                  variant={score === 100 ? "default" : "secondary"}
                  className="gap-1.5"
                >
                  {score === 100 ? (
                    <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  ) : (
                    <CircleAlert className="size-3.5" aria-hidden="true" />
                  )}
                  {score === 100 ? "Concepção concluída" : "Em construção"}
                </Badge>
              </div>
              <Progress value={score} className="mt-5 h-2.5" />

              <div className="mt-7 grid gap-3 sm:grid-cols-3">
                {([1, 2, 3] as const).map((pillar) => {
                  const pillarElements = elements.filter(
                    (element) => element.pilar === pillar,
                  );
                  const validated = pillarElements.filter(
                    (element) => element.status === "validado",
                  ).length;
                  return (
                    <div key={pillar} className="rounded-xl bg-muted/55 p-3">
                      <p className="text-xs text-muted-foreground">
                        {pillarInfo[pillar].shortTitle}
                      </p>
                      <p className="mt-1 font-semibold">
                        {validated}/{pillarElements.length}
                      </p>
                    </div>
                  );
                })}
              </div>

              <Button
                className="mt-6 w-full"
                disabled={
                  score !== 100 ||
                  offer.fase === "esteira" ||
                  startingPipeline
                }
                onClick={startPipeline}
              >
                {startingPipeline ? (
                  <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
                ) : (
                  <Rocket className="size-4" aria-hidden="true" />
                )}
                {offer.fase === "esteira"
                  ? "Oferta na esteira"
                  : "Enviar para a esteira"}
              </Button>
              {score !== 100 && offer.fase === "concepcao" ? (
                <p className="mt-2 text-center text-xs text-muted-foreground">
                  Valide todos os elementos para liberar esta ação.
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>O que falta melhorar</CardTitle>
              <p className="text-sm text-muted-foreground">
                Pendências em ordem de pilar
              </p>
            </CardHeader>
            <CardContent>
              {missing.length ? (
                <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                  {missing.map((element) => (
                    <div
                      key={element.id}
                      className="flex items-center gap-3 rounded-lg bg-muted/45 px-3 py-2.5"
                    >
                      <span className="grid size-6 place-items-center rounded-full bg-background text-[10px] font-bold text-muted-foreground">
                        {element.pilar}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">
                        {elementLabels[element.chave] ?? element.chave}
                      </span>
                      <Badge variant="outline" className="text-[10px]">
                        {element.status === "vazio" ? "Vazio" : "Revisar"}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex min-h-48 flex-col items-center justify-center text-center">
                  <CheckCircle2
                    className="size-7 text-success"
                    aria-hidden="true"
                  />
                  <p className="mt-3 font-semibold">Tudo validado</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    A oferta está pronta para entrar na esteira.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Informações da oferta</CardTitle>
          </CardHeader>
          <CardContent>
            <OfferForm offer={offer} columns={columns} profiles={profiles} />
          </CardContent>
        </Card>
      </TabsContent>

      {([1, 2, 3] as const).map((pillar) => (
        <TabsContent key={pillar} value={`pilar-${pillar}`} className="mt-6">
          <PillarEditor
            pillar={pillar}
            elements={elements}
            onElementChange={updateElement}
          />
        </TabsContent>
      ))}

      <TabsContent value="modelagem" className="mt-6">
        <ModelingWorkspace
          offerId={offer.id}
          references={modelingReferences}
          changes={modelingChanges}
          swipeReferences={swipeReferences}
        />
      </TabsContent>
      <TabsContent value="esteira" className="mt-6">
        <PipelineWorkspace
          offerId={offer.id}
          phase={offer.fase}
          score={score}
          tasks={pipelineTasks}
          profiles={profiles}
        />
      </TabsContent>
      <TabsContent value="arquivos" className="mt-6">
        <Card>
          <CardHeader>
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                <FileArchive className="size-4" aria-hidden="true" />
              </span>
              <div>
                <CardTitle>Arquivos & Links</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  Biblioteca central de todos os ativos vinculados à oferta.
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <AttachmentManager
              offerId={offer.id}
              initialAttachments={attachments}
            />
          </CardContent>
        </Card>
      </TabsContent>
      <TabsContent value="atividade" className="mt-6">
        <FutureModule
          icon={History}
          title="Histórico de atividade"
          description="Mudanças de etapa, validações e conclusões serão registradas automaticamente."
          phase="Fase 7"
        />
      </TabsContent>
    </Tabs>
  );
}
