"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ActionResult } from "@/app/(app)/ofertas/actions";
import { createClient } from "@/lib/supabase/server";

const taskSchema = z.object({
  titulo: z.string().trim().min(2).max(150),
  descricao: z.string().trim().max(2000).transform((value) => value || null),
  responsavelId: z.uuid().nullable(),
  status: z.enum(["a_fazer", "em_andamento", "concluida", "bloqueada"]),
  dataPrevista: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
});

export async function startOfferPipeline(
  offerId: string,
): Promise<ActionResult> {
  if (!z.uuid().safeParse(offerId).success) {
    return { success: false, error: "Oferta inválida." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("offers")
    .update({ fase: "esteira" })
    .eq("id", offerId);

  if (error) {
    return {
      success: false,
      error: error.message.includes("21 elementos")
        ? "Valide os 21 elementos antes de enviar para a esteira."
        : error.message,
    };
  }

  revalidatePath("/");
  revalidatePath("/kanban");
  revalidatePath("/ofertas");
  revalidatePath(`/ofertas/${offerId}`);
  return { success: true, id: offerId };
}

export async function updatePipelineTask(
  id: string,
  offerId: string,
  input: {
    titulo: string;
    descricao: string;
    responsavelId: string | null;
    status: "a_fazer" | "em_andamento" | "concluida" | "bloqueada";
    dataPrevista: string | null;
  },
): Promise<ActionResult> {
  const parsed = taskSchema.safeParse(input);
  if (
    !z.uuid().safeParse(id).success ||
    !z.uuid().safeParse(offerId).success ||
    !parsed.success
  ) {
    return {
      success: false,
      error: parsed.success ? "Tarefa inválida." : parsed.error.issues[0].message,
    };
  }

  const supabase = await createClient();
  const { data: currentTask } = await supabase
    .from("pipeline_tasks")
    .select("status, data_conclusao")
    .eq("id", id)
    .eq("offer_id", offerId)
    .maybeSingle();
  const { error } = await supabase
    .from("pipeline_tasks")
    .update({
      titulo: parsed.data.titulo,
      descricao: parsed.data.descricao,
      responsavel_id: parsed.data.responsavelId,
      status: parsed.data.status,
      data_prevista: parsed.data.dataPrevista,
      data_conclusao:
        parsed.data.status === "concluida"
          ? currentTask?.status === "concluida" && currentTask.data_conclusao
            ? currentTask.data_conclusao
            : new Date().toISOString()
          : null,
    })
    .eq("id", id)
    .eq("offer_id", offerId);

  if (error) return { success: false, error: error.message };
  revalidatePath("/");
  revalidatePath(`/ofertas/${offerId}`);
  return { success: true, id };
}
