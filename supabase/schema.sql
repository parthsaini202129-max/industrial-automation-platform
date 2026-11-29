-- Bootstrap schema for a dedicated Supabase project.
-- Generate a timestamped migration from this reviewed SQL with the Supabase CLI before applying it.
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 160),
  industry text,
  owner_id uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.company_members (
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  primary key (company_id, user_id)
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 200),
  company_name text,
  email text,
  phone text,
  source text,
  status text not null default 'new' check (status in ('new', 'contacted', 'qualified', 'won', 'lost')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists company_members_user_idx on public.company_members(user_id);
create index if not exists leads_company_created_idx on public.leads(company_id, created_at desc);
create index if not exists leads_company_status_idx on public.leads(company_id, status);

alter table public.companies enable row level security;
alter table public.company_members enable row level security;
alter table public.leads enable row level security;

-- This initial UI creates companies for the signed-in owner. Member invitation
-- and shared company directory access are intentionally not exposed yet.
drop policy if exists companies_select_member_or_owner on public.companies;
drop policy if exists companies_select_owner on public.companies;
create policy companies_select_owner on public.companies
for select to authenticated
using (owner_id = (select auth.uid()));

drop policy if exists companies_insert_owner on public.companies;
create policy companies_insert_owner on public.companies
for insert to authenticated
with check (owner_id = (select auth.uid()));

drop policy if exists companies_update_owner on public.companies;
create policy companies_update_owner on public.companies
for update to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

drop policy if exists company_members_select_self_or_company_owner on public.company_members;
drop policy if exists company_members_select_self on public.company_members;
create policy company_members_select_self on public.company_members
for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists company_members_insert_company_owner on public.company_members;
create policy company_members_insert_company_owner on public.company_members
for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.companies c
    where c.id = company_members.company_id and c.owner_id = (select auth.uid())
  )
);

drop policy if exists leads_select_member on public.leads;
create policy leads_select_member on public.leads
for select to authenticated
using (
  exists (
    select 1 from public.company_members cm
    where cm.company_id = leads.company_id and cm.user_id = (select auth.uid())
  )
);

drop policy if exists leads_insert_member on public.leads;
create policy leads_insert_member on public.leads
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and exists (
    select 1 from public.company_members cm
    where cm.company_id = leads.company_id and cm.user_id = (select auth.uid())
  )
);

drop policy if exists leads_update_member on public.leads;
create policy leads_update_member on public.leads
for update to authenticated
using (
  exists (
    select 1 from public.company_members cm
    where cm.company_id = leads.company_id and cm.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.company_members cm
    where cm.company_id = leads.company_id and cm.user_id = (select auth.uid())
  )
);

drop policy if exists leads_delete_member on public.leads;
create policy leads_delete_member on public.leads
for delete to authenticated
using (
  exists (
    select 1 from public.company_members cm
    where cm.company_id = leads.company_id and cm.user_id = (select auth.uid())
  )
);

grant select, insert, update on public.companies to authenticated;
grant select, insert on public.company_members to authenticated;
grant select, insert, update, delete on public.leads to authenticated;
