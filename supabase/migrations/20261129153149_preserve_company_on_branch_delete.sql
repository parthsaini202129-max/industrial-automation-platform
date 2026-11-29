-- Keep the tenant/company_id component intact when a branch is deleted.
alter table public.industrial_assets
  drop constraint if exists industrial_assets_branch_company_fkey;
alter table public.industrial_assets
  add constraint industrial_assets_branch_company_fkey
  foreign key(branch_id, company_id)
  references public.branches(id, company_id)
  on delete restrict;
