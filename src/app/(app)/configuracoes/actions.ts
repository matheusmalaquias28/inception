"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ActionResult } from "@/app/(app)/ofertas/actions";
import { createClient } from "@/lib/supabase/server";

const columnSchema = z.object({
  nome: z.string().trim().min(2, "Informe um nome para a coluna.").max(50),
  cor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Escolha uma cor válida."),
});

function revalidateKanban() {
  revalidatePath("/kanban");
  revalidatePath("/configuracoes");
  revalidatePath("/ofertas");
}

export async function createColumn(input: {
  nome: string;
  cor: string;
}): Promise<ActionResult> {
  const parsed = columnSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const { data: lastColumn } = await supabase
    .from("kanban_columns")
    .select("posicao")
    .order("posicao", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data, error } = await supabase
    .from("kanban_columns")
    .insert({
      nome: parsed.data.nome,
      cor: parsed.data.cor,
      posicao: (lastColumn?.posicao ?? 0) + 1,
    })
    .select("id")
    .single();

  if (error) {
    return { success: false, error: error.message };
  }

  revalidateKanban();
  return { success: true, id: data.id };
}

export async function updateColumn(
  id: string,
  input: { nome: string; cor: string },
): Promise<ActionResult> {
  const parsed = columnSchema.safeParse(input);
  if (!z.uuid().safeParse(id).success || !parsed.success) {
    return {
      success: false,
      error: parsed.success ? "Coluna inválida." : parsed.error.issues[0].message,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("kanban_columns")
    .update(parsed.data)
    .eq("id", id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidateKanban();
  return { success: true, id };
}

export async function deleteColumn(id: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(id).success) {
    return { success: false, error: "Coluna inválida." };
  }

  const supabase = await createClient();
  const { count } = await supabase
    .from("kanban_columns")
    .select("id", { count: "exact", head: true });

  if ((count ?? 0) <= 1) {
    return { success: false, error: "O kanban precisa ter pelo menos uma coluna." };
  }

  const { error } = await supabase.from("kanban_columns").delete().eq("id", id);
  if (error) {
    return { success: false, error: error.message };
  }

  const { data: remaining } = await supabase
    .from("kanban_columns")
    .select("id")
    .order("posicao");

  if (remaining) {
    await reorderColumns(remaining.map((column) => column.id));
  }

  revalidateKanban();
  return { success: true };
}

export async function reorderColumns(ids: string[]): Promise<ActionResult> {
  const parsed = z.array(z.uuid()).min(1).safeParse(ids);
  if (!parsed.success || new Set(ids).size !== ids.length) {
    return { success: false, error: "Ordem de colunas inválida." };
  }

  const supabase = await createClient();

  for (const [index, id] of ids.entries()) {
    const { error } = await supabase
      .from("kanban_columns")
      .update({ posicao: 10_000 + index })
      .eq("id", id);
    if (error) return { success: false, error: error.message };
  }

  for (const [index, id] of ids.entries()) {
    const { error } = await supabase
      .from("kanban_columns")
      .update({ posicao: index + 1 })
      .eq("id", id);
    if (error) return { success: false, error: error.message };
  }

  revalidateKanban();
  return { success: true };
}
