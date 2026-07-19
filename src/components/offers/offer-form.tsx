"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, LoaderCircle, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import {
  createOffer,
  type OfferInput,
  updateOffer,
} from "@/app/(app)/ofertas/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  KanbanColumn,
  Offer,
  Profile,
} from "@/lib/supabase/database.types";

const formSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome da oferta.").max(120),
  nicho: z.string().max(120),
  subnicho: z.string().max(120),
  kanbanColumnId: z.string().nullable(),
  responsavelId: z.string().nullable(),
});

type OfferFormProps = {
  offer?: Offer;
  columns: KanbanColumn[];
  profiles: Profile[];
};

export function OfferForm({ offer, columns, profiles }: OfferFormProps) {
  const router = useRouter();
  const editing = Boolean(offer);
  const {
    control,
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
  } = useForm<OfferInput>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      nome: offer?.nome ?? "",
      nicho: offer?.nicho ?? "",
      subnicho: offer?.subnicho ?? "",
      kanbanColumnId: offer?.kanban_column_id ?? columns[0]?.id ?? null,
      responsavelId: offer?.responsavel_id ?? null,
    },
  });

  async function onSubmit(values: OfferInput) {
    const result =
      editing && offer
        ? await updateOffer(offer.id, values)
        : await createOffer(values);

    if (!result.success) {
      toast.error("Não foi possível salvar", { description: result.error });
      return;
    }

    toast.success(editing ? "Oferta atualizada" : "Oferta criada");
    router.push(`/ofertas/${result.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-7">
      <div className="space-y-2">
        <Label htmlFor="nome">Nome da oferta</Label>
        <Input
          id="nome"
          placeholder="Ex.: Desafio Joelho Livre 40+"
          autoFocus
          {...register("nome")}
        />
        {errors.nome ? (
          <p className="text-xs text-destructive">{errors.nome.message}</p>
        ) : null}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="nicho">Nicho</Label>
          <Input
            id="nicho"
            placeholder="Ex.: Saúde"
            {...register("nicho")}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="subnicho">Subnicho</Label>
          <Input
            id="subnicho"
            placeholder="Ex.: Dores articulares"
            {...register("subnicho")}
          />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Controller
          control={control}
          name="kanbanColumnId"
          render={({ field }) => (
            <div className="space-y-2">
              <Label>Etapa do kanban</Label>
              <Select
                value={field.value ?? undefined}
                onValueChange={field.onChange}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecione uma etapa" />
                </SelectTrigger>
                <SelectContent>
                  {columns.map((column) => (
                    <SelectItem key={column.id} value={column.id}>
                      <span className="flex items-center gap-2">
                        <span
                          className="size-2 rounded-full"
                          style={{ backgroundColor: column.cor }}
                        />
                        {column.nome}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        />

        <Controller
          control={control}
          name="responsavelId"
          render={({ field }) => (
            <div className="space-y-2">
              <Label>Responsável</Label>
              <Select
                value={field.value ?? "sem-responsavel"}
                onValueChange={(value) =>
                  field.onChange(value === "sem-responsavel" ? null : value)
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecione um responsável" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sem-responsavel">
                    Sem responsável
                  </SelectItem>
                  {profiles.map((profile) => (
                    <SelectItem key={profile.id} value={profile.id}>
                      {profile.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        />
      </div>

      <div className="flex justify-end border-t pt-5">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : editing ? (
            <Save className="size-4" aria-hidden="true" />
          ) : (
            <ArrowRight className="size-4" aria-hidden="true" />
          )}
          {editing ? "Salvar alterações" : "Criar e continuar"}
        </Button>
      </div>
    </form>
  );
}
