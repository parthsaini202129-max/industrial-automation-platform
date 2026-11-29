# Supabase database reference

Dedicated project: `industrial-automation-platform`
Region: `ap-south-1`
Project ref: `rbpaafqzcuvrrkngjkft`

The project was inspected on 2026-11-29. Its public schema contains the following eleven application tables, all with Row Level Security enabled:

- profiles
- companies
- company_members
- branches
- leads
- lead_contacts
- enquiries
- followups
- activities\n- industrial_assets\n- maintenance_work_orders

The database reports these migration versions:

- `20261129140650_initial_multitenant_crm_foundation`
- `20261129140723_tenant_integrity_security_hardening`
- `20261129140741_composite_foreign_key_indexes`\n- `20261129153100_allow_company_creator_select` — lets the creator read the just-created company before the owner membership insert completes.\n- `20261129153144_industrial_asset_registry_and_maintenance`\n- `20261129153149_preserve_company_on_branch_delete`\n- `20261129153306_index_industrial_asset_foreign_keys`

The security and health advisors returned no findings at inspection time. The performance advisor returned informational unused-index notices. No index was removed.

Important: the earlier hand-written `schema.sql` bootstrap was removed because it did not match the provisioned industrial CRM schema. Do not apply an old schema snapshot to this project. Future schema changes must be created with `supabase migration new <descriptive_name>`, reviewed, committed here, and applied only to this dedicated project.

The app's `.env.example` contains only the public Supabase URL and publishable key. Never add service-role or secret keys to this repository.
