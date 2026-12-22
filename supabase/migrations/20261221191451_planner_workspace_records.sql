alter table public.workspace_documents
  drop constraint workspace_documents_kind_check,
  add constraint workspace_documents_kind_check
    check (kind in ('journal','study','topic','category','course','planner'));
