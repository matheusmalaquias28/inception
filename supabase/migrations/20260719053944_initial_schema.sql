create schema if not exists private;

create type public.offer_phase as enum ('concepcao', 'esteira');
create type public.element_status as enum ('vazio', 'preenchido', 'validado');
create type public.modeling_axis as enum ('comunicacao', 'formato', 'mecanismo');
create type public.pipeline_task_status as enum ('a_fazer', 'em_andamento', 'concluida', 'bloqueada');
create type public.attachment_type as enum ('arquivo', 'link');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null check (char_length(trim(nome)) > 0),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.kanban_columns (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(trim(nome)) > 0),
  cor text not null default '#71717a',
  posicao integer not null check (posicao >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index kanban_columns_posicao_idx on public.kanban_columns(posicao);

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(trim(nome)) > 0),
  nicho text,
  subnicho text,
  fase public.offer_phase not null default 'concepcao',
  kanban_column_id uuid references public.kanban_columns(id) on delete set null,
  responsavel_id uuid references public.profiles(id) on delete set null,
  score_completude smallint not null default 0 check (score_completude between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.offer_elements (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.offers(id) on delete cascade,
  pilar smallint not null check (pilar between 1 and 3),
  chave text not null,
  conteudo text not null default '',
  status public.element_status not null default 'vazio',
  posicao smallint not null check (posicao >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (offer_id, chave),
  unique (offer_id, pilar, posicao),
  check (status <> 'validado' or char_length(trim(conteudo)) > 0)
);

create table public.modeling_references (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid references public.offers(id) on delete set null,
  nome text not null check (char_length(trim(nome)) > 0),
  nicho text,
  link_pagina_vendas text,
  link_biblioteca_anuncios text,
  preco numeric(12, 2) check (preco is null or preco >= 0),
  notas text,
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.modeling_changes (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.offers(id) on delete cascade,
  eixo public.modeling_axis not null,
  original text not null default '',
  nossa_versao text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (offer_id, eixo)
);

create table public.pipeline_task_templates (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(trim(titulo)) > 0),
  descricao text,
  posicao integer not null check (posicao >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index pipeline_task_templates_posicao_idx
  on public.pipeline_task_templates(posicao);

create table public.pipeline_tasks (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.offers(id) on delete cascade,
  titulo text not null check (char_length(trim(titulo)) > 0),
  descricao text,
  responsavel_id uuid references public.profiles(id) on delete set null,
  status public.pipeline_task_status not null default 'a_fazer',
  data_prevista date,
  data_conclusao timestamptz,
  posicao integer not null check (posicao >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (offer_id, posicao),
  check (
    (status = 'concluida' and data_conclusao is not null)
    or (status <> 'concluida')
  )
);

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid references public.offers(id) on delete cascade,
  element_id uuid references public.offer_elements(id) on delete cascade,
  task_id uuid references public.pipeline_tasks(id) on delete cascade,
  reference_id uuid references public.modeling_references(id) on delete cascade,
  tipo public.attachment_type not null,
  url text,
  storage_path text,
  nome text not null check (char_length(trim(nome)) > 0),
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  check (
    offer_id is not null
    or element_id is not null
    or task_id is not null
    or reference_id is not null
  ),
  check (
    (tipo = 'link' and url is not null and storage_path is null)
    or (tipo = 'arquivo' and storage_path is not null)
  )
);

create table public.activity_log (
  id bigint generated by default as identity primary key,
  offer_id uuid not null references public.offers(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  acao text not null check (char_length(trim(acao)) > 0),
  detalhes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index offers_kanban_column_idx on public.offers(kanban_column_id);
create index offers_responsavel_idx on public.offers(responsavel_id);
create index offer_elements_offer_idx on public.offer_elements(offer_id);
create index modeling_references_offer_idx on public.modeling_references(offer_id);
create index pipeline_tasks_offer_idx on public.pipeline_tasks(offer_id);
create index pipeline_tasks_due_idx on public.pipeline_tasks(data_prevista)
  where status <> 'concluida';
create index attachments_offer_idx on public.attachments(offer_id);
create index activity_log_offer_created_idx on public.activity_log(offer_id, created_at desc);

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles
for each row execute function private.set_updated_at();
create trigger kanban_columns_set_updated_at before update on public.kanban_columns
for each row execute function private.set_updated_at();
create trigger offers_set_updated_at before update on public.offers
for each row execute function private.set_updated_at();
create trigger offer_elements_set_updated_at before update on public.offer_elements
for each row execute function private.set_updated_at();
create trigger modeling_references_set_updated_at before update on public.modeling_references
for each row execute function private.set_updated_at();
create trigger modeling_changes_set_updated_at before update on public.modeling_changes
for each row execute function private.set_updated_at();
create trigger pipeline_task_templates_set_updated_at before update on public.pipeline_task_templates
for each row execute function private.set_updated_at();
create trigger pipeline_tasks_set_updated_at before update on public.pipeline_tasks
for each row execute function private.set_updated_at();

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, nome, avatar_url)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'nome'), ''),
      split_part(new.email, '@', 1),
      'Membro da equipe'
    ),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_user();

create or replace function private.populate_offer_elements()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.offer_elements (offer_id, pilar, chave, posicao)
  values
    (new.id, 1, 'nicho', 1),
    (new.id, 1, 'subnicho', 2),
    (new.id, 1, 'persona', 3),
    (new.id, 1, 'dor', 4),
    (new.id, 1, 'desejo', 5),
    (new.id, 1, 'pensamento_interno', 6),
    (new.id, 1, 'resultado_final', 7),
    (new.id, 1, 'mecanismo_solucao', 8),
    (new.id, 1, 'formato', 9),
    (new.id, 2, 'promessa', 1),
    (new.id, 2, 'nome_produto_principal', 2),
    (new.id, 2, 'composicao_produto_principal', 3),
    (new.id, 2, 'vantagens', 4),
    (new.id, 2, 'bonus', 5),
    (new.id, 2, 'valor_venda', 6),
    (new.id, 2, 'beneficios', 7),
    (new.id, 2, 'copy', 8),
    (new.id, 3, 'conteudo', 1),
    (new.id, 3, 'visual', 2),
    (new.id, 3, 'experiencia_consumo', 3),
    (new.id, 3, 'entrega', 4);
  return new;
end;
$$;

create trigger on_offer_created
after insert on public.offers
for each row execute function private.populate_offer_elements();

create or replace function private.recalculate_offer_score()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_offer_id uuid;
  validated_count integer;
begin
  target_offer_id := coalesce(new.offer_id, old.offer_id);

  select count(*) into validated_count
  from public.offer_elements
  where offer_id = target_offer_id and status = 'validado';

  update public.offers
  set score_completude = round((validated_count::numeric / 21) * 100)::smallint
  where id = target_offer_id;

  return coalesce(new, old);
end;
$$;

create trigger offer_elements_recalculate_score
after insert or update of status or delete on public.offer_elements
for each row execute function private.recalculate_offer_score();

create or replace function private.start_offer_pipeline()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  validated_count integer;
begin
  if old.fase = 'concepcao' and new.fase = 'esteira' then
    select count(*) into validated_count
    from public.offer_elements
    where offer_id = new.id and status = 'validado';

    if validated_count <> 21 then
      raise exception 'Todos os 21 elementos precisam estar validados antes de enviar para a esteira.';
    end if;

    insert into public.pipeline_tasks (
      offer_id, titulo, descricao, posicao
    )
    select new.id, titulo, descricao, posicao
    from public.pipeline_task_templates
    order by posicao
    on conflict (offer_id, posicao) do nothing;
  end if;

  return new;
end;
$$;

create trigger offers_start_pipeline
before update of fase on public.offers
for each row execute function private.start_offer_pipeline();

insert into public.kanban_columns (nome, cor, posicao) values
  ('Ideias', '#71717a', 1),
  ('Em Concepção', '#7c3aed', 2),
  ('Validação', '#d97706', 3),
  ('Esteira', '#2563eb', 4),
  ('Rodando (Ads)', '#16a34a', 5),
  ('Pausada', '#dc2626', 6),
  ('Arquivada', '#52525b', 7);

insert into public.pipeline_task_templates (titulo, posicao) values
  ('Criar e-mail', 1),
  ('Criar Instagram', 2),
  ('Criar Facebook (perfil)', 3),
  ('Criar página do Facebook', 4),
  ('Cadastrar preços na Hotmart', 5),
  ('Integrar pixel', 6),
  ('Integrar webhook', 7),
  ('Criação de MVP', 8),
  ('Criar copy da LP', 9),
  ('Criar copy dos criativos', 10),
  ('Criar imagens para aquecimento da conta', 11),
  ('Programar aquecimento e conteúdo para Instagram e Facebook', 12),
  ('Adicionar visual do produto na Hotmart', 13),
  ('Landing page pronta', 14),
  ('Criativos prontos', 15),
  ('Criar BM', 16),
  ('Criar conta de anúncios', 17),
  ('Programar ads', 18);

alter table public.profiles enable row level security;
alter table public.kanban_columns enable row level security;
alter table public.offers enable row level security;
alter table public.offer_elements enable row level security;
alter table public.modeling_references enable row level security;
alter table public.modeling_changes enable row level security;
alter table public.pipeline_task_templates enable row level security;
alter table public.pipeline_tasks enable row level security;
alter table public.attachments enable row level security;
alter table public.activity_log enable row level security;

create policy "Equipe autenticada gerencia perfis"
on public.profiles for all to authenticated using (true) with check (true);
create policy "Equipe autenticada gerencia colunas"
on public.kanban_columns for all to authenticated using (true) with check (true);
create policy "Equipe autenticada gerencia ofertas"
on public.offers for all to authenticated using (true) with check (true);
create policy "Equipe autenticada gerencia elementos"
on public.offer_elements for all to authenticated using (true) with check (true);
create policy "Equipe autenticada gerencia referencias"
on public.modeling_references for all to authenticated using (true) with check (true);
create policy "Equipe autenticada gerencia modelagens"
on public.modeling_changes for all to authenticated using (true) with check (true);
create policy "Equipe autenticada gerencia templates"
on public.pipeline_task_templates for all to authenticated using (true) with check (true);
create policy "Equipe autenticada gerencia tarefas"
on public.pipeline_tasks for all to authenticated using (true) with check (true);
create policy "Equipe autenticada gerencia anexos"
on public.attachments for all to authenticated using (true) with check (true);
create policy "Equipe autenticada gerencia atividades"
on public.activity_log for all to authenticated using (true) with check (true);

insert into storage.buckets (id, name, public, file_size_limit)
values ('inception-files', 'inception-files', false, 52428800)
on conflict (id) do nothing;

create policy "Equipe autenticada visualiza arquivos"
on storage.objects for select to authenticated
using (bucket_id = 'inception-files');

create policy "Equipe autenticada envia arquivos"
on storage.objects for insert to authenticated
with check (bucket_id = 'inception-files');

create policy "Equipe autenticada atualiza arquivos"
on storage.objects for update to authenticated
using (bucket_id = 'inception-files')
with check (bucket_id = 'inception-files');

create policy "Equipe autenticada remove arquivos"
on storage.objects for delete to authenticated
using (bucket_id = 'inception-files');

alter publication supabase_realtime add table public.offers;
alter publication supabase_realtime add table public.kanban_columns;
