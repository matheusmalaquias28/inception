import { cache } from "react";

import type {
  PipelineTaskTemplate,
  PipelineTaskWithProfile,
} from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export const getPipelineTemplates = cache(
  async (): Promise<PipelineTaskTemplate[]> => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("pipeline_task_templates")
      .select("*")
      .order("posicao");

    if (error) {
      throw new Error(`Não foi possível carregar o template: ${error.message}`);
    }
    return data;
  },
);

export const getOfferPipelineTasks = cache(
  async (offerId: string): Promise<PipelineTaskWithProfile[]> => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("pipeline_tasks")
      .select(
        "*, profiles!pipeline_tasks_responsavel_id_fkey(id, nome, avatar_url)",
      )
      .eq("offer_id", offerId)
      .order("posicao");

    if (error) {
      throw new Error(`Não foi possível carregar a esteira: ${error.message}`);
    }
    return data as PipelineTaskWithProfile[];
  },
);
