create table if not exists public.industrial_assets (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  branch_id uuid,
  asset_code text not null,
  name text not null check (char_length(trim(name)) between 1 and 180),
  category text not null default 'machine',
  manufacturer text,
  model text,
  serial_number text,
  location text,
  status text not null default 'running' check (status in ('running','stopped','maintenance','offline')),
  commissioned_on date,
  notes text,
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint industrial_assets_company_code_unique unique(company_id, asset_code),
  constraint industrial_assets_id_company_unique unique(id, company_id),
  constraint industrial_assets_branch_company_fkey foreign key(branch_id, company_id)
    references public.branches(id, company_id) on delete set null
);

create table if not exists public.maintenance_work_orders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  asset_id uuid not null,
  title text not null check (char_length(trim(title)) between 1 and 180),
  description text,
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status text not null default 'planned' check (status in ('planned','in_progress','blocked','completed','cancelled')),
  scheduled_for timestamptz,
  completed_at timestamptz,
  assigned_to uuid references auth.users(id) on delete set null,
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint work_orders_asset_company_fkey foreign key(asset_id, company_id)
    references public.industrial_assets(id, company_id) on delete cascade
);

create index if not exists industrial_assets_company_status_idx on public.industrial_assets(company_id, status);
create index if not exists maintenance_orders_company_status_idx on public.maintenance_work_orders(company_id, status);
create index if not exists maintenance_orders_asset_schedule_idx on public.maintenance_work_orders(asset_id, scheduled_for);

alter table public.industrial_assets enable row level security;
alter table public.maintenance_work_orders enable row level security;

drop policy if exists industrial_assets_select_member on public.industrial_assets;
create policy industrial_assets_select_member on public.industrial_assets
for select to authenticated using (private.is_company_member(company_id));

drop policy if exists industrial_assets_insert_member on public.industrial_assets;
create policy industrial_assets_insert_member on public.industrial_assets
for insert to authenticated with check (
  created_by = (select auth.uid()) and private.is_company_member(company_id)
);

drop policy if exists industrial_assets_update_member on public.industrial_assets;
create policy industrial_assets_update_member on public.industrial_assets
for update to authenticated
using (private.is_company_member(company_id))
with check (private.is_company_member(company_id));

drop policy if exists industrial_assets_delete_manager on public.industrial_assets;
create policy industrial_assets_delete_manager on public.industrial_assets
for delete to authenticated
using (private.has_company_role(company_id, array['owner','admin','manager']));

drop policy if exists work_orders_select_member on public.maintenance_work_orders;
create policy work_orders_select_member on public.maintenance_work_orders
for select to authenticated using (private.is_company_member(company_id));

drop policy if exists work_orders_insert_member on public.maintenance_work_orders;
create policy work_orders_insert_member on public.maintenance_work_orders
for insert to authenticated with check (
  created_by = (select auth.uid()) and private.is_company_member(company_id)
);

drop policy if exists work_orders_update_member on public.maintenance_work_orders;
create policy work_orders_update_member on public.maintenance_work_orders
for update to authenticated
using (private.is_company_member(company_id))
with check (private.is_company_member(company_id));

drop policy if exists work_orders_delete_manager on public.maintenance_work_orders;
create policy work_orders_delete_manager on public.maintenance_work_orders
for delete to authenticated
using (private.has_company_role(company_id, array['owner','admin','manager']));

grant select, insert, update, delete on public.industrial_assets to authenticated;
grant select, insert, update, delete on public.maintenance_work_orders to authenticated;
