-- Bill Easierzz: Optional Site Proof Photo + GPS Location support for A4 PDF bills
-- Run this once in: Supabase Dashboard -> SQL Editor -> New query -> Run
-- Safe & additive: does NOT modify or delete any existing data or policies.

-- 1. Add optional site_proofs JSONB column to public.bills
alter table public.bills
  add column if not exists site_proofs jsonb not null default '[]'::jsonb;

-- 2. Create private Storage bucket for compressed site proof photos
insert into storage.buckets (id, name, public)
values ('site-proofs', 'site-proofs', false)
on conflict (id) do nothing;

-- 3. Strict owner-only Storage policies (users can only read/write inside their own {user_id}/ folder)
drop policy if exists "site_proofs_select_own" on storage.objects;
create policy "site_proofs_select_own" on storage.objects
  for select to authenticated
  using (bucket_id = 'site-proofs' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "site_proofs_insert_own" on storage.objects;
create policy "site_proofs_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'site-proofs' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "site_proofs_update_own" on storage.objects;
create policy "site_proofs_update_own" on storage.objects
  for update to authenticated
  using (bucket_id = 'site-proofs' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'site-proofs' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "site_proofs_delete_own" on storage.objects;
create policy "site_proofs_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'site-proofs' and (storage.foldername(name))[1] = auth.uid()::text);

-- Refresh PostgREST schema cache so site_proofs is recognized immediately
notify pgrst, 'reload schema';
