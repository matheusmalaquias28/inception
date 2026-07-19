"use client";

import {
  ArrowRight,
  Check,
  GitCompareArrows,
  Link2,
  LoaderCircle,
  MessageSquareText,
  PackageCheck,
  WandSparkles,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import { saveModelingChange } from "@/app/(app)/ofertas/[id]/modeling-actions";
import { linkReferenceToOffer } from "@/app/(app)/swipe-file/actions";
import { ReferenceCard } from "@/components/modeling/reference-card";
import { ReferenceFormDialog } from "@/components/modeling/reference-form-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type {
  ModelingChange,
  ModelingReference,
} from "@/lib/supabase/database.types";

const axes = [
  {
    key: "comunicacao" as const,
    title: "Comunicação",
    description: "Como a promessa, o público e a transformação são apresentados.",
    icon: MessageSquareText,
  },
  {
    key: "formato" as const,
    title: "Formato de entrega",
    description: "Como o cliente recebe, consome e avança pela solução.",
    icon: PackageCheck,
  },
  {
    key: "mecanismo" as const,
    title: "Mecanismo da solução",
    description: "O método ou lógica que torna a transformação possível.",
    icon: WandSparkles,
  },
];

function AxisCard({
  offerId,
  axis,
  change,
}: {
  offerId: string;
  axis: (typeof axes)[number];
  change?: ModelingChange;
}) {
  const router = useRouter();
  const [original, setOriginal] = useState(change?.original ?? "");
  const [ourVersion, setOurVersion] = useState(change?.nossa_versao ?? "");
  const [pending, startTransition] = useTransition();
  const changed =
    original !== (change?.original ?? "") ||
    ourVersion !== (change?.nossa_versao ?? "");

  function save() {
    startTransition(async () => {
      const result = await saveModelingChange({
        offerId,
        eixo: axis.key,
        original,
        nossaVersao: ourVersion,
      });
      if (!result.success) {
        toast.error("Não foi possível salvar o eixo", {
          description: result.error,
        });
        return;
      }
      toast.success(`${axis.title} atualizada`);
      router.refresh();
    });
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <axis.icon className="size-4" aria-hidden="true" />
          </span>
          <div>
            <CardTitle>{axis.title}</CardTitle>
            <p className="mt-1 text-sm leading-5 text-muted-foreground">
              {axis.description}
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 lg:grid-cols-[1fr_auto_1fr] lg:items-center">
          <div className="space-y-2">
            <Label htmlFor={`${axis.key}-original`}>Oferta original</Label>
            <Textarea
              id={`${axis.key}-original`}
              value={original}
              onChange={(event) => setOriginal(event.target.value)}
              rows={4}
              placeholder="Como a referência faz hoje?"
            />
          </div>
          <span className="hidden size-8 place-items-center rounded-full bg-muted text-muted-foreground lg:grid">
            <ArrowRight className="size-4" aria-hidden="true" />
          </span>
          <div className="space-y-2">
            <Label htmlFor={`${axis.key}-nossa`}>Nossa versão</Label>
            <Textarea
              id={`${axis.key}-nossa`}
              value={ourVersion}
              onChange={(event) => setOurVersion(event.target.value)}
              rows={4}
              placeholder="O que vamos modificar?"
            />
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <Button
            variant={changed ? "default" : "outline"}
            size="sm"
            disabled={!changed || pending}
            onClick={save}
          >
            {pending ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="size-4" aria-hidden="true" />
            )}
            Salvar eixo
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function LinkReferenceDialog({
  offerId,
  availableReferences,
}: {
  offerId: string;
  availableReferences: ModelingReference[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [pending, startTransition] = useTransition();

  function linkReference() {
    if (!selectedId) return;
    startTransition(async () => {
      const result = await linkReferenceToOffer(selectedId, offerId);
      if (!result.success) {
        toast.error("Não foi possível vincular", { description: result.error });
        return;
      }
      toast.success("Referência vinculada à oferta");
      setOpen(false);
      setSelectedId("");
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Link2 className="size-4" aria-hidden="true" />
          Vincular do Swipe File
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Vincular referência</DialogTitle>
          <DialogDescription>
            Copie uma referência global para a modelagem desta oferta.
          </DialogDescription>
        </DialogHeader>
        {availableReferences.length ? (
          <div className="space-y-4 pt-2">
            <Select value={selectedId} onValueChange={setSelectedId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Selecione uma referência" />
              </SelectTrigger>
              <SelectContent>
                {availableReferences.map((reference) => (
                  <SelectItem key={reference.id} value={reference.id}>
                    {reference.nome}
                    {reference.nicho ? ` · ${reference.nicho}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              className="w-full"
              disabled={!selectedId || pending}
              onClick={linkReference}
            >
              {pending ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Link2 className="size-4" aria-hidden="true" />
              )}
              Vincular referência
            </Button>
          </div>
        ) : (
          <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">
            Nenhuma referência global cadastrada no Swipe File.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function ModelingWorkspace({
  offerId,
  references,
  changes,
  swipeReferences,
}: {
  offerId: string;
  references: ModelingReference[];
  changes: ModelingChange[];
  swipeReferences: ModelingReference[];
}) {
  const changesByAxis = useMemo(
    () => new Map(changes.map((change) => [change.eixo, change])),
    [changes],
  );

  return (
    <div className="space-y-8">
      <section>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-primary">
              <GitCompareArrows className="size-4" aria-hidden="true" />
              Oferta de referência
            </div>
            <h2 className="mt-2 text-xl font-bold">Base da modelagem</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Registre de onde partimos antes de definir as modificações.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <LinkReferenceDialog
              offerId={offerId}
              availableReferences={swipeReferences}
            />
            <ReferenceFormDialog offerId={offerId} />
          </div>
        </div>

        {references.length ? (
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            {references.map((reference) => (
              <ReferenceCard key={reference.id} reference={reference} />
            ))}
          </div>
        ) : (
          <div className="mt-5 rounded-xl border border-dashed bg-card/50 px-6 py-12 text-center">
            <p className="font-semibold">Nenhuma referência vinculada</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Crie uma referência ou reutilize uma oferta salva no Swipe File.
            </p>
          </div>
        )}
      </section>

      <section>
        <div>
          <h2 className="text-xl font-bold">Eixos de modificação</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Compare explicitamente o original com a versão que será construída.
          </p>
        </div>
        <div className="mt-5 space-y-5">
          {axes.map((axis) => (
            <AxisCard
              key={axis.key}
              offerId={offerId}
              axis={axis}
              change={changesByAxis.get(axis.key)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
