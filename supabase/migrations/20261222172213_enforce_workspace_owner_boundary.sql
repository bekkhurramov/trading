-- Keep ownership mandatory even if additional permissive policies are added.
-- The application's guest workspace is local only.
alter table public.journal_entries enable row level security;
revoke all on public.journal_entries from public, anon;
create policy require_private_account on public.journal_entries
  as restrictive for all to authenticated
  using (
    owner_id = (select auth.uid())
    and (select auth.jwt() ->> 'is_anonymous') is distinct from 'true'
  )
  with check (
    owner_id = (select auth.uid())
    and (select auth.jwt() ->> 'is_anonymous') is distinct from 'true'
  );

alter table public.workspace_documents enable row level security;
revoke all on public.workspace_documents from public, anon;
create policy require_private_account on public.workspace_documents
  as restrictive for all to authenticated
  using (
    owner_id = (select auth.uid())
    and (select auth.jwt() ->> 'is_anonymous') is distinct from 'true'
  )
  with check (
    owner_id = (select auth.uid())
    and (select auth.jwt() ->> 'is_anonymous') is distinct from 'true'
  );
