-- Bill Easierzz: Supabase PostgreSQL Schema with Row Level Security (RLS)
-- Paste this script into your Supabase Dashboard -> SQL Editor and run it once.

create extension if not exists "pgcrypto";

-- 1. Business Profiles (1 per authenticated user)
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  business_name text not null default '',
  tagline text not null default '',
  phone text not null default '',
  language_pref text not null default 'en' check (language_pref in ('en', 'ta', 'both')),
  hour_rounding text not null default 'exact' check (hour_rounding in ('exact', '15m', '30m')),
  whatsapp_number text not null default '',
  whatsapp_linked boolean not null default false,
  logo_text text not null default 'B',
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Customers
create table if not exists public.customers (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  phone text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_customers_user_id on public.customers(user_id);

-- 3. Projects / Sites
create table if not exists public.projects (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  customer_id text not null default '',
  customer_name text not null default '',
  name text not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_projects_user_id on public.projects(user_id);

-- 4. Vehicles & Rates
create table if not exists public.vehicles (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  rate numeric not null default 0,
  unit text not null default 'Per hour' check (unit in ('Per hour', 'Per day', 'Per trip', 'Fixed')),
  created_at timestamptz not null default now()
);
create index if not exists idx_vehicles_user_id on public.vehicles(user_id);

-- 5. Operators
create table if not exists public.operators (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  vehicle_label text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_operators_user_id on public.operators(user_id);

-- 6. Work Records
create table if not exists public.work_records (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  customer text not null default '',
  project text not null default '',
  vehicle text not null default '',
  operator text not null default '',
  work_date text not null default '',
  time_range text not null default '',
  start_time text not null default '',
  end_time text not null default '',
  break_hours numeric not null default 0,
  net_hours numeric not null default 0,
  rate numeric not null default 0,
  amount numeric not null default 0,
  status text not null default 'Confirmed' check (status in ('Needs review', 'Confirmed', 'Billed')),
  source text not null default 'manual' check (source in ('manual', 'photo')),
  note text,
  created_at timestamptz not null default now()
);
create index if not exists idx_work_records_user_id on public.work_records(user_id);

-- 7. Bills
create table if not exists public.bills (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  bill_number text not null,
  bill_date text not null,
  customer text not null default '',
  project text not null default '',
  vehicle text not null default '',
  operator text not null default '',
  rate_label text not null default '',
  status text not null default 'Draft' check (status in ('Draft', 'Issued', 'Part paid', 'Paid', 'Cancelled')),
  total numeric not null default 0,
  advance numeric not null default 0,
  summary_note text,
  items jsonb not null default '[]'::jsonb,
  payments jsonb not null default '[]'::jsonb,
  site_proofs jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_bills_user_id on public.bills(user_id);

-- Updated_at helper trigger
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_bills_updated_at on public.bills;
create trigger trg_bills_updated_at
  before update on public.bills
  for each row execute function public.set_updated_at();

-- Grant schema & table permissions (required so authenticated users don't get "permission denied for table ...")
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

-- Enable Row Level Security (RLS) on every table
alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.projects enable row level security;
alter table public.vehicles enable row level security;
alter table public.operators enable row level security;
alter table public.work_records enable row level security;
alter table public.bills enable row level security;

-- Strict owner-only policies for authenticated users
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

-- Refresh PostgREST schema cache
notify pgrst, 'reload schema';
