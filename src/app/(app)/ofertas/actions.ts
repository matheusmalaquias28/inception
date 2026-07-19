"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

const optionalText = z
  .string()
  .trim()
  .max(120)
  .transform((value) => value || null);

const offerSchema = z.object({
  nome: z.string().trim().min(2, "Informe um nome com pelo menos 2 caracteres.").max(120),
  nicho: optionalText,
  subnicho: optionalText,
  kanbanColumnId: z.uuid().nullable(),
  responsavelId: z.uuid().nullable(),
});

export type OfferInput = z.input<typeof offerSchema>;
export type ActionResult = {
  success: boolean;
  error?: string;
  id?: string;
};

export async function createOffer(input: OfferInput): Promise<ActionResult> {
  const parsed = offerSchema.safeParse(input);

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  let columnId = parsed.data.kanbanColumnId;

  if (!columnId) {
    const { data: firstColumn } = await supabase
      .from("kanban_columns")
      .select("id")
      .order("posicao")
      .limit(1)
      .maybeSingle();

    columnId = firstColumn?.id ?? null;
  }

  const { data, error } = await supabase
    .from("offers")
    .insert({
      nome: parsed.data.nome,
      nicho: parsed.data.nicho,
      subnicho: parsed.data.subnicho,
      kanban_column_id: columnId,
      responsavel_id: parsed.data.responsavelId,
    })
    .select("id")
    .single();

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/ofertas");
  revalidatePath("/kanban");
  return { success: true, id: data.id };
}

export async function updateOffer(
  id: string,
  input: OfferInput,
): Promise<ActionResult> {
  const parsedId = z.uuid().safeParse(id);
  const parsed = offerSchema.safeParse(input);

  if (!parsedId.success || !parsed.success) {
    return {
      success: false,
      error: parsed.success ? "Oferta inválida." : parsed.error.issues[0].message,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("offers")
    .update({
      nome: parsed.data.nome,
      nicho: parsed.data.nicho,
      subnicho: parsed.data.subnicho,
      kanban_column_id: parsed.data.kanbanColumnId,
      responsavel_id: parsed.data.responsavelId,
    })
    .eq("id", id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/ofertas");
  revalidatePath(`/ofertas/${id}`);
  revalidatePath("/kanban");
  return { success: true, id };
}

export async function deleteOffer(id: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(id).success) {
    return { success: false, error: "Oferta inválida." };
  }

  const supabase = await createClient();
  const { data: attachments } = await supabase
    .from("attachments")
    .select("storage_path")
    .eq("offer_id", id)
    .not("storage_path", "is", null);
  const { error } = await supabase.from("offers").delete().eq("id", id);

  if (error) {
    return { success: false, error: error.message };
  }
  const paths = attachments
    ?.map((attachment) => attachment.storage_path)
    .filter((path): path is string => Boolean(path));
  if (paths?.length) {
    await supabase.storage.from("inception-files").remove(paths);
  }

  revalidatePath("/");
  revalidatePath("/ofertas");
  revalidatePath("/kanban");
  return { success: true };
}

export async function moveOffer(
  id: string,
  kanbanColumnId: string,
): Promise<ActionResult> {
  if (!z.uuid().safeParse(id).success || !z.uuid().safeParse(kanbanColumnId).success) {
    return { success: false, error: "Movimentação inválida." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("offers")
    .update({ kanban_column_id: kanbanColumnId })
    .eq("id", id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/ofertas");
  revalidatePath("/kanban");
  return { success: true, id };
}
