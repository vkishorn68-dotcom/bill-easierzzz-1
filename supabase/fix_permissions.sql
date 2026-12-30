-- Bill Easierzz: Fix "permission denied for table ..." errors in Supabase
-- Run this script once in: Supabase Dashboard -> SQL Editor -> New query -> Run

grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on table
  public.profiles,
  public.customers,
  public.projects,
  public.vehicles,
  public.operators,
  public.work_records,
  public.bills
to authenticated;

grant all on table
  public.profiles,
  public.customers,
  public.projects,
  public.vehicles,
  public.operators,
  public.work_records,
  public.bills
to service_role;

alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.projects enable row level security;
alter table public.vehicles enable row level security;
alter table public.operators enable row level security;
alter table public.work_records enable row level security;
alter table public.bills enable row level security;

drop policy if exists "profiles_owner_all" on public.profiles;
create policy "profiles_owner_all" on public.profiles
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "customers_owner_all" on public.customers;
create policy "customers_owner_all" on public.customers
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "projects_owner_all" on public.projects;
create policy "projects_owner_all" on public.projects
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "vehicles_owner_all" on public.vehicles;
create policy "vehicles_owner_all" on public.vehicles
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "operators_owner_all" on public.operators;
create policy "operators_owner_all" on public.operators
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "work_records_owner_all" on public.work_records;
create policy "work_records_owner_all" on public.work_records
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "bills_owner_all" on public.bills;
create policy "bills_owner_all" on public.bills
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

notify pgrst, 'reload schema';
