# Architecture

## Current foundation

- **Web:** React + TypeScript + Vite. Browser bundle contains only the Supabase project URL and publishable key.
- **Identity:** Supabase Auth email/password. Account creation may require email confirmation depending on project Auth settings.
- **Tenancy:** A company is a workspace. The creating user is recorded as owner and added to company_members. All lead queries are scoped by company_id and enforced again by PostgreSQL RLS.
- **CRM:** Leads support create, list, search, and status updates.
- **Deployment shape:** Vite output is compatible with static hosting such as Vercel. No project has been provisioned or deployed by this repository commit.

## Data model

- companies: tenant/workspace records and owner identity.
- company_members: user membership and role within a tenant.
- leads: tenant-owned sales enquiries and pipeline status.

## Security boundaries

- RLS is required on every exposed application table.
- Policies check authenticated user identity and company membership; authenticated role alone is not authorization.
- Never put service-role or secret keys in VITE_ environment variables.
- Factory device credentials, PLC/SCADA connectivity and automation execution belong in a separately authenticated server-side service, not the browser.

## Next architecture stages

1. Add CLI-generated Supabase migration and run it against a dedicated project after credentials and approval are supplied.
2. Add automated unit, integration, and RLS isolation tests.
3. Add server-side integration gateway for approved industrial protocols and vendor APIs.
4. Add audited workflow engine, alerting and operational reporting only alongside real implementations and tests.