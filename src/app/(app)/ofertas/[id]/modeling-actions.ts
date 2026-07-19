"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ActionResult } from "@/app/(app)/ofertas/actions";
import { createClient } from "@/lib/supabase/server";

const changeSchema = z.object({
  offerId: z.uuid(),
  eixo: z.enum(["comunicacao", "formato", "mecanismo"]),
  original: z.string().trim().max(5000),
  nossaVersao: z.string().trim().max(5000),
});

export async function saveModelingChange(input: {
  offerId: string;
  eixo: "comunicacao" | "formato" | "mecanismo";
  original: string;
  nossaVersao: string;
}): Promise<ActionResult> {
  const parsed = changeSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("modeling_changes").upsert(
    {
      offer_id: parsed.data.offerId,
      eixo: parsed.data.eixo,
      original: parsed.data.original,
      nossa_versao: parsed.data.nossaVersao,
    },
    { onConflict: "offer_id,eixo" },
  );

  if (error) return { success: false, error: error.message };
  revalidatePath(`/ofertas/${parsed.data.offerId}`);
  return { success: true };
}
