-- The creator must be able to read the company row returned by INSERT
-- before the initial company_members owner row has been inserted.
drop policy if exists companies_select_member on public.companies;
create policy companies_select_member on public.companies
for select to authenticated
using (
  private.is_company_member(id)
  or private.is_company_creator(id)
);
