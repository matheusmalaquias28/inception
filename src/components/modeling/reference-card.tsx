"use client";

import {
  ExternalLink,
  Megaphone,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { deleteReference } from "@/app/(app)/swipe-file/actions";
import { AttachmentManager } from "@/components/files/attachment-manager";
import { ReferenceFormDialog } from "@/components/modeling/reference-form-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ModelingReference } from "@/lib/supabase/database.types";

const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function ReferenceCard({
  reference,
}: {
  reference: ModelingReference;
}) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function remove() {
    startTransition(async () => {
      const result = await deleteReference(reference.id);
      if (!result.success) {
        toast.error("Não foi possível excluir", { description: result.error });
        return;
      }
      setConfirmOpen(false);
      toast.success("Referência excluída");
      router.refresh();
    });
  }

  return (
    <>
      <Card className="h-full">
        <CardHeader className="flex flex-row items-start justify-between">
          <div className="min-w-0">
            <CardTitle className="truncate">{reference.nome}</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              {reference.nicho ?? "Nicho não informado"}
              {reference.preco !== null
                ? ` · ${currency.format(reference.preco)}`
                : ""}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <ReferenceFormDialog reference={reference} compact />
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground hover:text-destructive"
              onClick={() => setConfirmOpen(true)}
              aria-label={`Excluir ${reference.nome}`}
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col">
          {reference.notas ? (
            <p className="line-clamp-3 text-sm leading-6 text-muted-foreground">
              {reference.notas}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">Sem notas adicionais.</p>
          )}

          {reference.tags.length ? (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {reference.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="font-normal">
                  {tag}
                </Badge>
              ))}
            </div>
          ) : null}

          <div className="mt-5 flex flex-wrap gap-2 border-t pt-4">
            {reference.link_pagina_vendas ? (
              <Button variant="outline" size="sm" asChild>
                <a
                  href={reference.link_pagina_vendas}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ShoppingCart className="size-4" aria-hidden="true" />
                  Página
                  <ExternalLink className="size-3" aria-hidden="true" />
                </a>
              </Button>
            ) : null}
            {reference.link_biblioteca_anuncios ? (
              <Button variant="outline" size="sm" asChild>
                <a
                  href={reference.link_biblioteca_anuncios}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Megaphone className="size-4" aria-hidden="true" />
                  Anúncios
                  <ExternalLink className="size-3" aria-hidden="true" />
                </a>
              </Button>
            ) : null}
          </div>

          <div className="mt-4 border-t pt-4">
            <AttachmentManager
              offerId={reference.offer_id}
              referenceId={reference.id}
              compact
            />
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir “{reference.nome}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Os arquivos vinculados a esta referência também serão removidos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pending}
              onClick={remove}
            >
              Excluir referência
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
