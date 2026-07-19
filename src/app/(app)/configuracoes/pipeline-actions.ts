"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ActionResult } from "@/app/(app)/ofertas/actions";
import { createClient } from "@/lib/supabase/server";

const templateSchema = z.object({
  titulo: z.string().trim().min(2, "Informe o título da tarefa.").max(150),
  descricao: z.string().trim().max(2000).transform((value) => value || null),
});

function revalidateTemplate() {
  revalidatePath("/configuracoes");
}

export async function createTaskTemplate(input: {
  titulo: string;
  descricao: string;
}): Promise<ActionResult> {
  const parsed = templateSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const { data: last } = await supabase
    .from("pipeline_task_templates")
    .select("posicao")
    .order("posicao", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { data, error } = await supabase
    .from("pipeline_task_templates")
    .insert({
      titulo: parsed.data.titulo,
      descricao: parsed.data.descricao,
      posicao: (last?.posicao ?? 0) + 1,
    })
    .select("id")
    .single();

  if (error) return { success: false, error: error.message };
  revalidateTemplate();
  return { success: true, id: data.id };
}

export async function updateTaskTemplate(
  id: string,
  input: { titulo: string; descricao: string },
): Promise<ActionResult> {
  const parsed = templateSchema.safeParse(input);
  if (!z.uuid().safeParse(id).success || !parsed.success) {
    return {
      success: false,
      error: parsed.success ? "Tarefa inválida." : parsed.error.issues[0].message,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("pipeline_task_templates")
    .update(parsed.data)
    .eq("id", id);

  if (error) return { success: false, error: error.message };
  revalidateTemplate();
  return { success: true, id };
}

export async function deleteTaskTemplate(id: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(id).success) {
    return { success: false, error: "Tarefa inválida." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("pipeline_task_templates")
    .delete()
    .eq("id", id);
  if (error) return { success: false, error: error.message };

  const { data: remaining } = await supabase
    .from("pipeline_task_templates")
    .select("id")
    .order("posicao");
  if (remaining?.length) {
    await reorderTaskTemplates(remaining.map((task) => task.id));
  }
  revalidateTemplate();
  return { success: true };
}

export async function reorderTaskTemplates(
  ids: string[],
): Promise<ActionResult> {
  const parsed = z.array(z.uuid()).safeParse(ids);
  if (!parsed.success || new Set(ids).size !== ids.length) {
    return { success: false, error: "Ordem de tarefas inválida." };
  }

  const supabase = await createClient();
  for (const [index, id] of ids.entries()) {
    const { error } = await supabase
      .from("pipeline_task_templates")
      .update({ posicao: 10_000 + index })
      .eq("id", id);
    if (error) return { success: false, error: error.message };
  }
  for (const [index, id] of ids.entries()) {
    const { error } = await supabase
      .from("pipeline_task_templates")
      .update({ posicao: index + 1 })
      .eq("id", id);
    if (error) return { success: false, error: error.message };
  }

  revalidateTemplate();
  return { success: true };
}
