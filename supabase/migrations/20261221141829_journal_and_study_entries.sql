create table public.journal_entries (
  owner_id uuid not null references auth.users(id) on delete cascade,
  id uuid not null,
  kind text not null default 'journal' check (kind in ('journal', 'study')),
  body text not null check (length(btrim(body)) > 0 and length(body) <= 10000),
  created_at timestamptz not null default now(),
  primary key (owner_id, id)
);

alter table public.journal_entries enable row level security;
revoke all on public.journal_entries from public, anon, authenticated;
grant select, insert on public.journal_entries to authenticated;

create policy read_own_entries on public.journal_entries
  for select to authenticated using (owner_id = (select auth.uid()));

create policy insert_own_entries on public.journal_entries
  for insert to authenticated with check (owner_id = (select auth.uid()));
