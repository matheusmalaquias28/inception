import { cache } from "react";

import type {
  KanbanColumn,
  OfferElement,
  OfferWithRelations,
  Profile,
} from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export const getKanbanColumns = cache(async (): Promise<KanbanColumn[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("kanban_columns")
    .select("*")
    .order("posicao");

  if (error) {
    throw new Error(`Não foi possível carregar as colunas: ${error.message}`);
  }

  return data;
});

export const getProfiles = cache(async (): Promise<Profile[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .order("nome");

  if (error) {
    throw new Error(`Não foi possível carregar a equipe: ${error.message}`);
  }

  return data;
});

export const getOffers = cache(async (): Promise<OfferWithRelations[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("offers")
    .select(
      "*, profiles!offers_responsavel_id_fkey(id, nome, avatar_url), kanban_columns!offers_kanban_column_id_fkey(id, nome, cor)",
    )
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(`Não foi possível carregar as ofertas: ${error.message}`);
  }

  return data as OfferWithRelations[];
});

export const getOffer = cache(
  async (id: string): Promise<OfferWithRelations | null> => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("offers")
      .select(
        "*, profiles!offers_responsavel_id_fkey(id, nome, avatar_url), kanban_columns!offers_kanban_column_id_fkey(id, nome, cor)",
      )
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new Error(`Não foi possível carregar a oferta: ${error.message}`);
    }

    return data as OfferWithRelations | null;
  },
);

export const getOfferElements = cache(
  async (offerId: string): Promise<OfferElement[]> => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("offer_elements")
      .select("*")
      .eq("offer_id", offerId)
      .order("pilar")
      .order("posicao");

    if (error) {
      throw new Error(`Não foi possível carregar os elementos: ${error.message}`);
    }

    return data;
  },
);
