create index if not exists industrial_assets_branch_company_fk_idx on public.industrial_assets(branch_id, company_id);
create index if not exists industrial_assets_created_by_idx on public.industrial_assets(created_by);
create index if not exists maintenance_work_orders_assigned_to_idx on public.maintenance_work_orders(assigned_to);
create index if not exists maintenance_work_orders_created_by_idx on public.maintenance_work_orders(created_by);
create index if not exists maintenance_work_orders_asset_company_fk_idx on public.maintenance_work_orders(asset_id, company_id);
create index if not exists maintenance_work_orders_company_schedule_idx on public.maintenance_work_orders(company_id, scheduled_for);
