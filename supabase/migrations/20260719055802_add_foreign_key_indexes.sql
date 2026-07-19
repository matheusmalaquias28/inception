create index activity_log_user_idx on public.activity_log(user_id);
create index attachments_created_by_idx on public.attachments(created_by);
create index attachments_element_idx on public.attachments(element_id);
create index attachments_reference_idx on public.attachments(reference_id);
create index attachments_task_idx on public.attachments(task_id);
create index pipeline_tasks_responsavel_idx on public.pipeline_tasks(responsavel_id);
