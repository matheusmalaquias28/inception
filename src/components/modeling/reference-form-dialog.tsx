"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, Pencil, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import {
  createReference,
  updateReference,
} from "@/app/(app)/swipe-file/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ModelingReference } from "@/lib/supabase/database.types";

const formSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome da referência."),
  nicho: z.string(),
  linkPaginaVendas: z.string(),
  linkBibliotecaAnuncios: z.string(),
  preco: z.string(),
  notas: z.string(),
  tags: z.string(),
});

type FormValues = z.infer<typeof formSchema>;

export function ReferenceFormDialog({
  reference,
  offerId = null,
  compact = false,
}: {
  reference?: ModelingReference;
  offerId?: string | null;
  compact?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    reset,
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      nome: reference?.nome ?? "",
      nicho: reference?.nicho ?? "",
      linkPaginaVendas: reference?.link_pagina_vendas ?? "",
      linkBibliotecaAnuncios: reference?.link_biblioteca_anuncios ?? "",
      preco: reference?.preco?.toString() ?? "",
      notas: reference?.notas ?? "",
      tags: reference?.tags.join(", ") ?? "",
    },
  });

  async function onSubmit(values: FormValues) {
    const price = values.preco.trim()
      ? Number(values.preco.replace(",", "."))
      : null;
    if (price !== null && (!Number.isFinite(price) || price < 0)) {
      toast.error("Informe um preço válido.");
      return;
    }

    const input = {
      nome: values.nome,
      nicho: values.nicho,
      linkPaginaVendas: values.linkPaginaVendas,
      linkBibliotecaAnuncios: values.linkBibliotecaAnuncios,
      preco: price,
      notas: values.notas,
      tags: values.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    };
    const result = reference
      ? await updateReference(reference.id, input)
      : await createReference(input, offerId);

    if (!result.success) {
      toast.error("Não foi possível salvar", { description: result.error });
      return;
    }

    toast.success(reference ? "Referência atualizada" : "Referência adicionada");
    setOpen(false);
    if (!reference) reset();
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant={reference ? "ghost" : "default"}
          size={compact ? "icon-sm" : "default"}
          aria-label={reference ? `Editar ${reference.nome}` : undefined}
        >
          {reference ? (
            <Pencil className="size-4" aria-hidden="true" />
          ) : (
            <Plus className="size-4" aria-hidden="true" />
          )}
          {!compact
            ? reference
              ? "Editar referência"
              : offerId
                ? "Nova referência"
                : "Adicionar referência"
            : null}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {reference ? "Editar referência" : "Nova referência de mercado"}
          </DialogTitle>
          <DialogDescription>
            Registre os links, preço e aprendizados relevantes desta oferta.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 pt-2">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="ref-nome">Nome da oferta</Label>
              <Input id="ref-nome" {...register("nome")} />
              {errors.nome ? (
                <p className="text-xs text-destructive">{errors.nome.message}</p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="ref-nicho">Nicho</Label>
              <Input id="ref-nicho" {...register("nicho")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ref-preco">Preço</Label>
              <Input
                id="ref-preco"
                inputMode="decimal"
                placeholder="97,00"
                {...register("preco")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ref-pagina">Página de vendas</Label>
              <Input
                id="ref-pagina"
                type="url"
                placeholder="https://"
                {...register("linkPaginaVendas")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ref-anuncios">Biblioteca de anúncios</Label>
              <Input
                id="ref-anuncios"
                type="url"
                placeholder="https://"
                {...register("linkBibliotecaAnuncios")}
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="ref-tags">Tags</Label>
              <Input
                id="ref-tags"
                placeholder="joelho, mulheres 40+, desafio"
                {...register("tags")}
              />
              <p className="text-xs text-muted-foreground">
                Separe as tags por vírgulas.
              </p>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="ref-notas">Notas</Label>
              <Textarea
                id="ref-notas"
                rows={5}
                placeholder="O que torna esta oferta relevante?"
                {...register("notas")}
              />
            </div>
          </div>
          <div className="flex justify-end border-t pt-4">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              Salvar referência
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
