"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ActionResult } from "@/app/(app)/ofertas/actions";
import { createClient } from "@/lib/supabase/server";

const optionalUrl = z
  .string()
  .trim()
  .transform((value) => value || null)
  .pipe(z.url("Informe uma URL válida.").nullable());

const referenceSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome da referência.").max(150),
  nicho: z.string().trim().max(120).transform((value) => value || null),
  linkPaginaVendas: optionalUrl,
  linkBibliotecaAnuncios: optionalUrl,
  preco: z.number().nonnegative().nullable(),
  notas: z.string().trim().max(4000).transform((value) => value || null),
  tags: z.array(z.string().trim().min(1).max(40)).max(20),
});

export type ReferenceInput = z.input<typeof referenceSchema>;

function revalidateReferences() {
  revalidatePath("/swipe-file");
  revalidatePath("/ofertas");
}

export async function createReference(
  input: ReferenceInput,
  offerId: string | null = null,
): Promise<ActionResult> {
  const parsed = referenceSchema.safeParse(input);
  if (!parsed.success || (offerId && !z.uuid().safeParse(offerId).success)) {
    return {
      success: false,
      error: parsed.success ? "Oferta inválida." : parsed.error.issues[0].message,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("modeling_references")
    .insert({
      offer_id: offerId,
      nome: parsed.data.nome,
      nicho: parsed.data.nicho,
      link_pagina_vendas: parsed.data.linkPaginaVendas,
      link_biblioteca_anuncios: parsed.data.linkBibliotecaAnuncios,
      preco: parsed.data.preco,
      notas: parsed.data.notas,
      tags: parsed.data.tags,
    })
    .select("id")
    .single();

  if (error) return { success: false, error: error.message };
  revalidateReferences();
  if (offerId) revalidatePath(`/ofertas/${offerId}`);
  return { success: true, id: data.id };
}

export async function updateReference(
  id: string,
  input: ReferenceInput,
): Promise<ActionResult> {
  const parsed = referenceSchema.safeParse(input);
  if (!z.uuid().safeParse(id).success || !parsed.success) {
    return {
      success: false,
      error: parsed.success ? "Referência inválida." : parsed.error.issues[0].message,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("modeling_references")
    .update({
      nome: parsed.data.nome,
      nicho: parsed.data.nicho,
      link_pagina_vendas: parsed.data.linkPaginaVendas,
      link_biblioteca_anuncios: parsed.data.linkBibliotecaAnuncios,
      preco: parsed.data.preco,
      notas: parsed.data.notas,
      tags: parsed.data.tags,
    })
    .eq("id", id)
    .select("offer_id")
    .single();

  if (error) return { success: false, error: error.message };
  revalidateReferences();
  if (data.offer_id) revalidatePath(`/ofertas/${data.offer_id}`);
  return { success: true, id };
}

export async function deleteReference(id: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(id).success) {
    return { success: false, error: "Referência inválida." };
  }

  const supabase = await createClient();
  const { data: attachments } = await supabase
    .from("attachments")
    .select("storage_path")
    .eq("reference_id", id)
    .not("storage_path", "is", null);
  const { error } = await supabase
    .from("modeling_references")
    .delete()
    .eq("id", id);

  if (error) return { success: false, error: error.message };
  const paths = attachments
    ?.map((attachment) => attachment.storage_path)
    .filter((path): path is string => Boolean(path));
  if (paths?.length) {
    await supabase.storage.from("inception-files").remove(paths);
  }
  revalidateReferences();
  return { success: true };
}

export async function linkReferenceToOffer(
  referenceId: string,
  offerId: string,
): Promise<ActionResult> {
  if (
    !z.uuid().safeParse(referenceId).success ||
    !z.uuid().safeParse(offerId).success
  ) {
    return { success: false, error: "Vínculo inválido." };
  }

  const supabase = await createClient();
  const { data: reference, error: loadError } = await supabase
    .from("modeling_references")
    .select("*")
    .eq("id", referenceId)
    .single();

  if (loadError) return { success: false, error: loadError.message };

  const { data, error } = await supabase
    .from("modeling_references")
    .insert({
      offer_id: offerId,
      nome: reference.nome,
      nicho: reference.nicho,
      link_pagina_vendas: reference.link_pagina_vendas,
      link_biblioteca_anuncios: reference.link_biblioteca_anuncios,
      preco: reference.preco,
      notas: reference.notas,
      tags: reference.tags,
    })
    .select("id")
    .single();

  if (error) return { success: false, error: error.message };
  revalidatePath(`/ofertas/${offerId}`);
  return { success: true, id: data.id };
}
