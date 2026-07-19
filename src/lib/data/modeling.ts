import { cache } from "react";

import type {
  Attachment,
  ModelingChange,
  ModelingReference,
} from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export const getSwipeReferences = cache(
  async (): Promise<ModelingReference[]> => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("modeling_references")
      .select("*")
      .is("offer_id", null)
      .order("updated_at", { ascending: false });

    if (error) {
      throw new Error(`Não foi possível carregar o Swipe File: ${error.message}`);
    }
    return data;
  },
);

export const getOfferModeling = cache(async (offerId: string) => {
  const supabase = await createClient();
  const [referencesResult, changesResult] = await Promise.all([
    supabase
      .from("modeling_references")
      .select("*")
      .eq("offer_id", offerId)
      .order("created_at"),
    supabase
      .from("modeling_changes")
      .select("*")
      .eq("offer_id", offerId)
      .order("eixo"),
  ]);

  if (referencesResult.error) {
    throw new Error(
      `Não foi possível carregar as referências: ${referencesResult.error.message}`,
    );
  }
  if (changesResult.error) {
    throw new Error(
      `Não foi possível carregar os eixos: ${changesResult.error.message}`,
    );
  }

  return {
    references: referencesResult.data as ModelingReference[],
    changes: changesResult.data as ModelingChange[],
  };
});

export const getOfferAttachments = cache(
  async (offerId: string): Promise<Attachment[]> => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("attachments")
      .select("*")
      .eq("offer_id", offerId)
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(`Não foi possível carregar os arquivos: ${error.message}`);
    }
    return data;
  },
);
