create table public.workspace_documents (
  owner_id uuid not null references auth.users(id) on delete cascade,
  id uuid not null,
  kind text not null check (kind in ('journal','study','topic','category','course')),
  revision uuid not null,
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  primary key (owner_id,id)
);
alter table public.workspace_documents enable row level security;
revoke all on public.workspace_documents from public, anon, authenticated;
grant select, insert on public.workspace_documents to authenticated;
grant update (content,revision) on public.workspace_documents to authenticated;
create policy read_own_documents on public.workspace_documents for select to authenticated
  using (owner_id = (select auth.uid()));
create policy insert_own_documents on public.workspace_documents for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy update_own_documents on public.workspace_documents for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
