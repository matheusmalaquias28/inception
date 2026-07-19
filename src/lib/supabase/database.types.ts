export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type ProfileRow = {
  id: string;
  nome: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
};

type ColumnRow = {
  id: string;
  nome: string;
  cor: string;
  posicao: number;
  created_at: string;
  updated_at: string;
};

type OfferRow = {
  id: string;
  nome: string;
  nicho: string | null;
  subnicho: string | null;
  fase: "concepcao" | "esteira";
  kanban_column_id: string | null;
  responsavel_id: string | null;
  score_completude: number;
  created_at: string;
  updated_at: string;
};

type OfferElementRow = {
  id: string;
  offer_id: string;
  pilar: number;
  chave: string;
  conteudo: string;
  status: "vazio" | "preenchido" | "validado";
  posicao: number;
  created_at: string;
  updated_at: string;
};

type ModelingReferenceRow = {
  id: string;
  offer_id: string | null;
  nome: string;
  nicho: string | null;
  link_pagina_vendas: string | null;
  link_biblioteca_anuncios: string | null;
  preco: number | null;
  notas: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
};

type ModelingChangeRow = {
  id: string;
  offer_id: string;
  eixo: "comunicacao" | "formato" | "mecanismo";
  original: string;
  nossa_versao: string;
  created_at: string;
  updated_at: string;
};

type AttachmentRow = {
  id: string;
  offer_id: string | null;
  element_id: string | null;
  task_id: string | null;
  reference_id: string | null;
  tipo: "arquivo" | "link";
  url: string | null;
  storage_path: string | null;
  nome: string;
  created_by: string;
  created_at: string;
};

type PipelineTaskTemplateRow = {
  id: string;
  titulo: string;
  descricao: string | null;
  posicao: number;
  created_at: string;
  updated_at: string;
};

type PipelineTaskRow = {
  id: string;
  offer_id: string;
  titulo: string;
  descricao: string | null;
  responsavel_id: string | null;
  status: "a_fazer" | "em_andamento" | "concluida" | "bloqueada";
  data_prevista: string | null;
  data_conclusao: string | null;
  posicao: number;
  created_at: string;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: {
          id: string;
          nome: string;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<ProfileRow, "id">>;
        Relationships: [];
      };
      kanban_columns: {
        Row: ColumnRow;
        Insert: {
          id?: string;
          nome: string;
          cor?: string;
          posicao: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<ColumnRow, "id">>;
        Relationships: [];
      };
      offers: {
        Row: OfferRow;
        Insert: {
          id?: string;
          nome: string;
          nicho?: string | null;
          subnicho?: string | null;
          fase?: "concepcao" | "esteira";
          kanban_column_id?: string | null;
          responsavel_id?: string | null;
          score_completude?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<OfferRow, "id">>;
        Relationships: [
          {
            foreignKeyName: "offers_kanban_column_id_fkey";
            columns: ["kanban_column_id"];
            isOneToOne: false;
            referencedRelation: "kanban_columns";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "offers_responsavel_id_fkey";
            columns: ["responsavel_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      offer_elements: {
        Row: OfferElementRow;
        Insert: {
          id?: string;
          offer_id: string;
          pilar: number;
          chave: string;
          conteudo?: string;
          status?: "vazio" | "preenchido" | "validado";
          posicao: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<OfferElementRow, "id">>;
        Relationships: [
          {
            foreignKeyName: "offer_elements_offer_id_fkey";
            columns: ["offer_id"];
            isOneToOne: false;
            referencedRelation: "offers";
            referencedColumns: ["id"];
          },
        ];
      };
      modeling_references: {
        Row: ModelingReferenceRow;
        Insert: {
          id?: string;
          offer_id?: string | null;
          nome: string;
          nicho?: string | null;
          link_pagina_vendas?: string | null;
          link_biblioteca_anuncios?: string | null;
          preco?: number | null;
          notas?: string | null;
          tags?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<ModelingReferenceRow, "id">>;
        Relationships: [
          {
            foreignKeyName: "modeling_references_offer_id_fkey";
            columns: ["offer_id"];
            isOneToOne: false;
            referencedRelation: "offers";
            referencedColumns: ["id"];
          },
        ];
      };
      modeling_changes: {
        Row: ModelingChangeRow;
        Insert: {
          id?: string;
          offer_id: string;
          eixo: "comunicacao" | "formato" | "mecanismo";
          original?: string;
          nossa_versao?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<ModelingChangeRow, "id">>;
        Relationships: [
          {
            foreignKeyName: "modeling_changes_offer_id_fkey";
            columns: ["offer_id"];
            isOneToOne: false;
            referencedRelation: "offers";
            referencedColumns: ["id"];
          },
        ];
      };
      attachments: {
        Row: AttachmentRow;
        Insert: {
          id?: string;
          offer_id?: string | null;
          element_id?: string | null;
          task_id?: string | null;
          reference_id?: string | null;
          tipo: "arquivo" | "link";
          url?: string | null;
          storage_path?: string | null;
          nome: string;
          created_by: string;
          created_at?: string;
        };
        Update: Partial<Omit<AttachmentRow, "id">>;
        Relationships: [];
      };
      pipeline_task_templates: {
        Row: PipelineTaskTemplateRow;
        Insert: {
          id?: string;
          titulo: string;
          descricao?: string | null;
          posicao: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<PipelineTaskTemplateRow, "id">>;
        Relationships: [];
      };
      pipeline_tasks: {
        Row: PipelineTaskRow;
        Insert: {
          id?: string;
          offer_id: string;
          titulo: string;
          descricao?: string | null;
          responsavel_id?: string | null;
          status?: "a_fazer" | "em_andamento" | "concluida" | "bloqueada";
          data_prevista?: string | null;
          data_conclusao?: string | null;
          posicao: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<PipelineTaskRow, "id">>;
        Relationships: [
          {
            foreignKeyName: "pipeline_tasks_offer_id_fkey";
            columns: ["offer_id"];
            isOneToOne: false;
            referencedRelation: "offers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pipeline_tasks_responsavel_id_fkey";
            columns: ["responsavel_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      offer_phase: "concepcao" | "esteira";
      element_status: "vazio" | "preenchido" | "validado";
      modeling_axis: "comunicacao" | "formato" | "mecanismo";
      attachment_type: "arquivo" | "link";
      pipeline_task_status:
        | "a_fazer"
        | "em_andamento"
        | "concluida"
        | "bloqueada";
    };
    CompositeTypes: Record<string, never>;
  };
};

export type Profile = ProfileRow;
export type KanbanColumn = ColumnRow;
export type Offer = OfferRow;
export type OfferElement = OfferElementRow;
export type ModelingReference = ModelingReferenceRow;
export type ModelingChange = ModelingChangeRow;
export type Attachment = AttachmentRow;
export type PipelineTaskTemplate = PipelineTaskTemplateRow;
export type PipelineTask = PipelineTaskRow;
export type PipelineTaskWithProfile = PipelineTaskRow & {
  profiles: Pick<ProfileRow, "id" | "nome" | "avatar_url"> | null;
};
export type OfferWithRelations = OfferRow & {
  profiles: Pick<ProfileRow, "id" | "nome" | "avatar_url"> | null;
  kanban_columns: Pick<ColumnRow, "id" | "nome" | "cor"> | null;
};
